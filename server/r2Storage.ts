import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export interface CloudflareR2ObjectBody {
  arrayBuffer(): Promise<ArrayBuffer>;
  httpMetadata?: {
    contentType?: string;
  };
  size?: number;
}

export interface CloudflareR2BucketBinding {
  put(
    key: string,
    value: Uint8Array | ArrayBuffer | string,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
    }
  ): Promise<unknown>;
  get(key: string): Promise<CloudflareR2ObjectBody | null>;
  delete(key: string): Promise<void>;
}

export interface StoredObject {
  body: Buffer;
  contentType: string;
}

export type StorageDriver = "r2-binding" | "r2-s3" | "local-r2-emulator";

const LOCAL_BUCKET_DIR = path.resolve(process.cwd(), "data", "r2-local-bucket");
const SAFE_KEY_RE = /^[a-zA-Z0-9._/-]{1,240}$/;

function assertSafeKey(key: string): string {
  const normalized = key.replace(/^\/+/, "");
  if (
    !normalized ||
    normalized.includes("..") ||
    normalized.includes("\\") ||
    !SAFE_KEY_RE.test(normalized)
  ) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

function sanitizePublicUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function detectImageMime(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }

  // GIF: GIF87a or GIF89a
  const gifSig = buffer.subarray(0, 6).toString("ascii");
  if (gifSig === "GIF87a" || gifSig === "GIF89a") {
    return { mime: "image/gif", ext: "gif" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  // AVIF: ....ftypavif or ....ftypavis
  if (buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis") {
      return { mime: "image/avif", ext: "avif" };
    }
  }

  return null;
}

export function buildSafeMediaKey(originalName: string, ext: string): string {
  const baseName = path
    .basename(originalName, path.extname(originalName))
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const slug = baseName || "image";
  const unique = crypto.randomBytes(6).toString("hex");
  return `media/${Date.now()}-${unique}-${slug}.${ext}`;
}

export class R2MediaBinding {
  private readonly driver: StorageDriver;
  private readonly workerBucket: CloudflareR2BucketBinding | null;
  private readonly s3Client: S3Client | null;
  private readonly bucketName: string;
  private readonly publicBaseUrl: string | null;

  constructor(injectedBucket?: CloudflareR2BucketBinding) {
    const globalRef = globalThis as Record<string, unknown>;
    const binding =
      injectedBucket ??
      (globalRef.novaadvisory as CloudflareR2BucketBinding | undefined) ??
      (globalRef.NOVA_MEDIA_BUCKET as CloudflareR2BucketBinding | undefined) ??
      (globalRef.__R2_BUCKET__ as CloudflareR2BucketBinding | undefined) ??
      null;

    this.publicBaseUrl = sanitizePublicUrl(process.env.R2_PUBLIC_URL);

    if (binding && typeof binding.put === "function" && typeof binding.get === "function") {
      this.driver = "r2-binding";
      this.workerBucket = binding;
      this.s3Client = null;
      this.bucketName = process.env.R2_BUCKET_NAME?.trim() || "novaadvisory";
      return;
    }

    const accountId = process.env.R2_ACCOUNT_ID?.trim();
    const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
    const bucketName = process.env.R2_BUCKET_NAME?.trim();

    if (accountId && accessKeyId && secretAccessKey && bucketName) {
      this.driver = "r2-s3";
      this.workerBucket = null;
      this.bucketName = bucketName;
      this.s3Client = new S3Client({
        region: "auto",
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
      return;
    }

    this.driver = "local-r2-emulator";
    this.workerBucket = null;
    this.s3Client = null;
    this.bucketName = "local-r2-emulator";
    fs.mkdirSync(LOCAL_BUCKET_DIR, { recursive: true });
  }

  getStorageInfo(): {
    driver: StorageDriver;
    bucketName: string;
    r2Configured: boolean;
    bindingName: string;
  } {
    return {
      driver: this.driver,
      bucketName: this.bucketName,
      r2Configured: this.driver !== "local-r2-emulator",
      bindingName: "NOVA_MEDIA_BUCKET",
    };
  }

  resolvePublicUrl(key: string): string {
    const safeKey = assertSafeKey(key);
    if (this.publicBaseUrl && this.driver !== "local-r2-emulator") {
      return `${this.publicBaseUrl}/${safeKey}`;
    }
    return `/api/media/${safeKey}`;
  }

  private resolveLocalFilePath(safeKey: string): string {
    const resolved = path.resolve(LOCAL_BUCKET_DIR, safeKey);
    if (!resolved.startsWith(LOCAL_BUCKET_DIR + path.sep)) {
      throw new Error("Path traversal blocked");
    }
    return resolved;
  }

  async putObject(key: string, body: Buffer, contentType: string): Promise<void> {
    const safeKey = assertSafeKey(key);

    if (this.driver === "r2-binding" && this.workerBucket) {
      await this.workerBucket.put(safeKey, body, {
        httpMetadata: {
          contentType,
          cacheControl: "public, max-age=31536000, immutable",
        },
      });
      return;
    }

    if (this.driver === "r2-s3" && this.s3Client) {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: safeKey,
          Body: body,
          ContentType: contentType,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
      return;
    }

    const filePath = this.resolveLocalFilePath(safeKey);
    const metaPath = `${filePath}.meta.json`;
    await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
    await fs.promises.writeFile(filePath, body);
    await fs.promises.writeFile(
      metaPath,
      JSON.stringify({ contentType, size: body.length }),
      "utf-8"
    );
  }

  async getObject(key: string): Promise<StoredObject | null> {
    const safeKey = assertSafeKey(key);

    if (this.driver === "r2-binding" && this.workerBucket) {
      const obj = await this.workerBucket.get(safeKey);
      if (!obj) return null;
      const buf = Buffer.from(await obj.arrayBuffer());
      return {
        body: buf,
        contentType: obj.httpMetadata?.contentType || "application/octet-stream",
      };
    }

    if (this.driver === "r2-s3" && this.s3Client) {
      try {
        const res = await this.s3Client.send(
          new GetObjectCommand({
            Bucket: this.bucketName,
            Key: safeKey,
          })
        );
        if (!res.Body) return null;
        const bytes = await res.Body.transformToByteArray();
        return {
          body: Buffer.from(bytes),
          contentType: res.ContentType || "application/octet-stream",
        };
      } catch (err: unknown) {
        const code = (err as { name?: string; $metadata?: { httpStatusCode?: number } })?.name;
        const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata
          ?.httpStatusCode;
        if (code === "NoSuchKey" || status === 404) {
          return null;
        }
        throw err;
      }
    }

    const filePath = this.resolveLocalFilePath(safeKey);
    const metaPath = `${filePath}.meta.json`;
    try {
      const body = await fs.promises.readFile(filePath);
      let contentType = "application/octet-stream";
      try {
        const rawMeta = await fs.promises.readFile(metaPath, "utf-8");
        const parsed = JSON.parse(rawMeta) as { contentType?: string };
        if (parsed.contentType) contentType = parsed.contentType;
      } catch {
        const detected = detectImageMime(body);
        if (detected) contentType = detected.mime;
      }
      return { body, contentType };
    } catch (err: unknown) {
      if ((err as { code?: string })?.code === "ENOENT") {
        return null;
      }
      throw err;
    }
  }

  async deleteObject(key: string): Promise<void> {
    const safeKey = assertSafeKey(key);

    if (this.driver === "r2-binding" && this.workerBucket) {
      await this.workerBucket.delete(safeKey);
      return;
    }

    if (this.driver === "r2-s3" && this.s3Client) {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: safeKey,
        })
      );
      return;
    }

    const filePath = this.resolveLocalFilePath(safeKey);
    const metaPath = `${filePath}.meta.json`;
    await fs.promises.rm(filePath, { force: true });
    await fs.promises.rm(metaPath, { force: true });
  }
}
