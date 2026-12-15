interface R2ObjectBody {
  arrayBuffer(): Promise<ArrayBuffer>;
  text(): Promise<string>;
  body: ReadableStream<Uint8Array>;
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
  };
}

interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ArrayBuffer | ArrayBufferView | string | ReadableStream<Uint8Array>,
    options?: {
      httpMetadata?: {
        contentType?: string;
        cacheControl?: string;
      };
      onlyIf?: {
        etagDoesNotMatch?: string;
      };
    }
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  novaadvisory?: R2Bucket;
  NOVA_MEDIA_BUCKET?: R2Bucket;
  ASSETS: AssetsFetcher;
  ADMIN_PASSCODE?: string;
  SESSION_SECRET?: string;
  R2_PUBLIC_URL?: string;
}

function getBucket(env: Env): R2Bucket {
  const bucket = env.novaadvisory ?? env.NOVA_MEDIA_BUCKET;
  if (!bucket) {
    throw new Error("R2 bucket binding is not configured");
  }
  return bucket;
}

type SiteSlotId = "hero" | "sustainability" | "about" | "philosophy";

interface SlotDefinition {
  id: SiteSlotId;
  label: string;
  section: string;
  description: string;
  recommendedAspect: string;
  defaultUrl: string;
  defaultAlt: string;
  defaultObjectPosition: string;
}

interface MediaAsset {
  id: string;
  key: string;
  title: string;
  alt: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  updatedAt: string;
}

interface SlotOverride {
  mediaId: string | null;
  alt?: string;
  objectPosition?: string;
  updatedAt?: string;
}

interface MediaManifest {
  version: number;
  media: MediaAsset[];
  slots: Record<SiteSlotId, SlotOverride>;
}

interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

type RequestStatus = "new" | "reviewed" | "archived";

interface ContactRequestItem {
  id: string;
  name: string;
  email: string;
  interest: string;
  message: string;
  sourcePage: string;
  status: RequestStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

interface ContactManifest {
  version: number;
  requests: ContactRequestItem[];
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const MANIFEST_KEY = "_meta/site-media-manifest.json";
const CONTACT_R2_KEY = "_meta/contact-requests.json";
const AUTH_KEY = "_meta/admin-auth.json";
const SESSION_SECRET_KEY = "_meta/session-secret.txt";
const MAX_REQUESTS = 500;
const SAFE_KEY_RE = /^[a-zA-Z0-9._/-]{1,240}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_REQUEST_STATUSES = new Set<RequestStatus>(["new", "reviewed", "archived"]);

const SITE_SLOT_DEFINITIONS: readonly SlotDefinition[] = [
  {
    id: "hero",
    label: "Hero Section Photo",
    section: "Hero",
    description: "Primary right-column visual displayed above the fold.",
    recommendedAspect: "4:3 or 16:10 landscape",
    defaultUrl: "/assets/hero-meeting.jpg",
    defaultAlt:
      "Professionals meeting in a contemporary glass-walled office in warm natural light",
    defaultObjectPosition: "center",
  },
  {
    id: "sustainability",
    label: "Sustainability & ESG Banner",
    section: "Our Commitment",
    description: "Full-width banner background behind the ESG commitment message.",
    recommendedAspect: "16:6 wide landscape",
    defaultUrl: "/assets/sustainability-tea-estate.jpg",
    defaultAlt: "Mist rolling over green tea plantations in the Sri Lankan highlands",
    defaultObjectPosition: "center 62%",
  },
  {
    id: "about",
    label: "About Nova Team Photo",
    section: "About Nova",
    description: "Left-column photography alongside the About Nova narrative.",
    recommendedAspect: "4:3 landscape",
    defaultUrl: "/assets/about-team.jpg",
    defaultAlt: "A diverse team collaborating around a laptop in a bright office",
    defaultObjectPosition: "center",
  },
  {
    id: "philosophy",
    label: "Philosophy Leaf Detail",
    section: "Our Philosophy",
    description: "Left panel botanical image in the Philosophy banner.",
    recommendedAspect: "3:4 or 1:1",
    defaultUrl: "/assets/leaf-detail.jpg",
    defaultAlt: "Morning dew glistening on a vibrant green leaf",
    defaultObjectPosition: "center",
  },
];

const SLOT_DEF_MAP = new Map<SiteSlotId, SlotDefinition>(
  SITE_SLOT_DEFINITIONS.map((def) => [def.id, def])
);

const ALLOWED_OBJECT_POSITIONS = new Set([
  "center",
  "top",
  "bottom",
  "left",
  "right",
  "center 35%",
  "center 62%",
]);

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function isValidSlotId(value: string): value is SiteSlotId {
  return SLOT_DEF_MAP.has(value as SiteSlotId);
}

function sanitizeObjectPosition(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return ALLOWED_OBJECT_POSITIONS.has(trimmed) ? trimmed : fallback;
}

function sanitizePublicUrl(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function resolveMediaUrl(env: Env, key: string): string {
  const base = sanitizePublicUrl(env.R2_PUBLIC_URL);
  return base ? `${base}/${key}` : `/api/media/${key}`;
}

function assertSafeKey(key: string): string | null {
  const normalized = key.replace(/^\/+/, "");
  if (
    !normalized ||
    normalized.includes("..") ||
    normalized.includes("\\") ||
    !SAFE_KEY_RE.test(normalized)
  ) {
    return null;
  }
  return normalized;
}

function detectImageMime(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }
  const dec = new TextDecoder("ascii");
  const gifSig = dec.decode(bytes.subarray(0, 6));
  if (gifSig === "GIF87a" || gifSig === "GIF89a") {
    return { mime: "image/gif", ext: "gif" };
  }
  if (
    dec.decode(bytes.subarray(0, 4)) === "RIFF" &&
    dec.decode(bytes.subarray(8, 12)) === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }
  if (dec.decode(bytes.subarray(4, 8)) === "ftyp") {
    const brand = dec.decode(bytes.subarray(8, 12));
    if (brand === "avif" || brand === "avis") {
      return { mime: "image/avif", ext: "avif" };
    }
  }
  return null;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function constantTimeStringMatch(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  return timingSafeEqualBytes(new Uint8Array(da), new Uint8Array(db));
}

async function derivePbkdf2(password: string, saltHex: string): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: fromHex(saltHex),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

async function getSigningSecret(env: Env): Promise<string> {
  const fromEnv = env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;

  const existing = await getBucket(env).get(SESSION_SECRET_KEY);
  if (existing) {
    const stored = (await existing.text()).trim();
    if (stored.length >= 32) return stored;
  }

  const randomBytes = crypto.getRandomValues(new Uint8Array(32));
  const generated = toHex(randomBytes);
  await getBucket(env).put(SESSION_SECRET_KEY, generated, {
    httpMetadata: { contentType: "text/plain" },
  });
  return generated;
}

async function issueSessionToken(env: Env): Promise<string> {
  const now = Date.now();
  const payload = { sub: "admin", iat: now, exp: now + TOKEN_TTL_MS };
  const enc = new TextEncoder();
  const encodedPayload = base64UrlEncode(enc.encode(JSON.stringify(payload)));
  const secret = await getSigningSecret(env);
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(encodedPayload));
  return `${encodedPayload}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifySessionToken(env: Env, token: string): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, sigStr] = parts;
  if (!encodedPayload || !sigStr) return false;

  const providedSig = base64UrlDecode(sigStr);
  if (!providedSig) return false;

  const enc = new TextEncoder();
  const secret = await getSigningSecret(env);
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, enc.encode(encodedPayload))
  );
  if (!timingSafeEqualBytes(providedSig, expectedSig)) return false;

  const payloadBytes = base64UrlDecode(encodedPayload);
  if (!payloadBytes) return false;
  try {
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      sub?: string;
      exp?: number;
    };
    return payload.sub === "admin" && typeof payload.exp === "number" && Date.now() < payload.exp;
  } catch {
    return false;
  }
}

async function requireAdmin(env: Env, request: Request): Promise<Response | null> {
  const auth = request.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) {
    return jsonResponse({ error: "Authentication required" }, 401);
  }
  const ok = await verifySessionToken(env, auth.slice(7).trim());
  if (!ok) {
    return jsonResponse({ error: "Session expired or invalid" }, 401);
  }
  return null;
}

function createDefaultManifest(): MediaManifest {
  return {
    version: 1,
    media: [],
    slots: {
      hero: { mediaId: null },
      sustainability: { mediaId: null },
      about: { mediaId: null },
      philosophy: { mediaId: null },
    },
  };
}

async function loadManifest(env: Env): Promise<MediaManifest> {
  const obj = await getBucket(env).get(MANIFEST_KEY);
  if (!obj) return createDefaultManifest();
  try {
    const parsed = JSON.parse(await obj.text()) as Partial<MediaManifest>;
    const base = createDefaultManifest();
    const media = Array.isArray(parsed.media) ? parsed.media : [];
    const slots = { ...base.slots };
    for (const def of SITE_SLOT_DEFINITIONS) {
      const candidate = parsed.slots?.[def.id];
      if (candidate && typeof candidate === "object") {
        slots[def.id] = {
          mediaId: typeof candidate.mediaId === "string" ? candidate.mediaId : null,
          alt: typeof candidate.alt === "string" ? candidate.alt : undefined,
          objectPosition:
            typeof candidate.objectPosition === "string" ? candidate.objectPosition : undefined,
          updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : undefined,
        };
      }
    }
    return { version: 1, media, slots };
  } catch {
    return createDefaultManifest();
  }
}

async function saveManifest(env: Env, manifest: MediaManifest): Promise<void> {
  await getBucket(env).put(MANIFEST_KEY, JSON.stringify(manifest, null, 2), {
    httpMetadata: { contentType: "application/json" },
  });
}

function isValidRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === "string" && VALID_REQUEST_STATUSES.has(value as RequestStatus);
}

function validateContactSubmission(input: unknown):
  | {
      ok: true;
      data: {
        name: string;
        email: string;
        interest: string;
        message: string;
        sourcePage: string;
      };
    }
  | {
      ok: false;
      error: string;
    } {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const body = input as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const interest = typeof body.interest === "string" ? body.interest.trim().slice(0, 80) : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const rawSource = typeof body.sourcePage === "string" ? body.sourcePage.trim() : "/";
  const sourcePage =
    rawSource.startsWith("/") && !rawSource.startsWith("//") ? rawSource.slice(0, 120) : "/";

  if (!name || name.length > 120) {
    return { ok: false, error: "Please provide your name (up to 120 characters)." };
  }
  if (!email || email.length > 180 || !EMAIL_RE.test(email)) {
    return { ok: false, error: "Please provide a valid email address." };
  }
  if (!message || message.length > 4000) {
    return { ok: false, error: "Please include a message (up to 4,000 characters)." };
  }

  return {
    ok: true,
    data: { name, email, interest, message, sourcePage },
  };
}

async function loadContactRequests(env: Env): Promise<ContactRequestItem[]> {
  const obj = await getBucket(env).get(CONTACT_R2_KEY);
  if (!obj) return [];
  try {
    const parsed = JSON.parse(await obj.text()) as Partial<ContactManifest>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.requests)) {
      return [];
    }
    return parsed.requests
      .filter((item): item is ContactRequestItem => Boolean(item && typeof item.id === "string"))
      .map((item) => ({
        id: item.id,
        name: typeof item.name === "string" ? item.name.slice(0, 120) : "",
        email: typeof item.email === "string" ? item.email.slice(0, 180) : "",
        interest: typeof item.interest === "string" ? item.interest.slice(0, 80) : "",
        message: typeof item.message === "string" ? item.message.slice(0, 4000) : "",
        sourcePage: typeof item.sourcePage === "string" ? item.sourcePage.slice(0, 120) : "/",
        status: isValidRequestStatus(item.status) ? item.status : "new",
        adminNote: typeof item.adminNote === "string" ? item.adminNote.slice(0, 1000) : "",
        createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString(),
      }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  } catch {
    return [];
  }
}

async function saveContactRequests(env: Env, requests: ContactRequestItem[]): Promise<void> {
  const manifest: ContactManifest = {
    version: 1,
    requests: requests.slice(0, MAX_REQUESTS),
  };
  await getBucket(env).put(CONTACT_R2_KEY, JSON.stringify(manifest, null, 2), {
    httpMetadata: { contentType: "application/json" },
  });
}

function buildResolvedSlots(env: Env, manifest: MediaManifest) {
  const mediaMap = new Map(manifest.media.map((m) => [m.id, m]));
  const result: Record<string, unknown> = {};

  for (const def of SITE_SLOT_DEFINITIONS) {
    const override = manifest.slots[def.id];
    const assigned = override?.mediaId ? mediaMap.get(override.mediaId) : undefined;
    const url = assigned ? resolveMediaUrl(env, assigned.key) : def.defaultUrl;
    const alt =
      (override?.alt && override.alt.trim()) ||
      (assigned?.alt && assigned.alt.trim()) ||
      def.defaultAlt;
    const objectPosition = sanitizeObjectPosition(
      override?.objectPosition,
      def.defaultObjectPosition
    );

    result[def.id] = {
      id: def.id,
      label: def.label,
      section: def.section,
      description: def.description,
      recommendedAspect: def.recommendedAspect,
      url,
      alt,
      objectPosition,
      mediaId: assigned ? assigned.id : null,
      isCustom: Boolean(
        assigned ||
          (override?.alt && override.alt !== def.defaultAlt) ||
          (override?.objectPosition && override.objectPosition !== def.defaultObjectPosition)
      ),
      defaultUrl: def.defaultUrl,
      defaultAlt: def.defaultAlt,
      defaultObjectPosition: def.defaultObjectPosition,
      updatedAt: override?.updatedAt ?? null,
    };
  }
  return result;
}

function buildMediaList(env: Env, manifest: MediaManifest) {
  return manifest.media
    .slice()
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((item) => {
      const usedBySlots: SiteSlotId[] = [];
      for (const def of SITE_SLOT_DEFINITIONS) {
        if (manifest.slots[def.id]?.mediaId === item.id) {
          usedBySlots.push(def.id);
        }
      }
      return {
        ...item,
        url: resolveMediaUrl(env, item.key),
        usedBySlots,
      };
    });
}

function buildSafeMediaKey(originalName: string, ext: string): string {
  const dotIdx = originalName.lastIndexOf(".");
  const rawBase = dotIdx > 0 ? originalName.slice(0, dotIdx) : originalName;
  const slug =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "image";
  const unique = toHex(crypto.getRandomValues(new Uint8Array(6)));
  return `media/${Date.now()}-${unique}-${slug}.${ext}`;
}

function getStorageInfo(env: Env) {
  const bindingName = env.novaadvisory ? "novaadvisory" : "NOVA_MEDIA_BUCKET";
  return {
    driver: "r2-binding",
    bucketName: bindingName,
    r2Configured: true,
    bindingName,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (!pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    try {
      // GET /api/site-images
      if (pathname === "/api/site-images" && request.method === "GET") {
        const manifest = await loadManifest(env);
        return jsonResponse(
          { slots: buildResolvedSlots(env, manifest) },
          200,
          { "Cache-Control": "no-store" }
        );
      }

      // POST /api/contact
      if (pathname === "/api/contact" && request.method === "POST") {
        const body = await request.json().catch(() => null);
        const validated = validateContactSubmission(body);
        if (!validated.ok) {
          return jsonResponse({ error: validated.error }, 400);
        }
        const existing = await loadContactRequests(env);
        const now = new Date().toISOString();
        const record: ContactRequestItem = {
          id: crypto.randomUUID(),
          name: validated.data.name,
          email: validated.data.email,
          interest: validated.data.interest,
          message: validated.data.message,
          sourcePage: validated.data.sourcePage,
          status: "new",
          adminNote: "",
          createdAt: now,
          updatedAt: now,
        };
        await saveContactRequests(env, [record, ...existing]);
        return jsonResponse(
          { ok: true, id: record.id, createdAt: record.createdAt },
          201
        );
      }

      // GET /api/media/*
      if (pathname.startsWith("/api/media/") && request.method === "GET") {
        const rawKey = decodeURIComponent(pathname.slice("/api/media/".length));
        const safeKey = assertSafeKey(rawKey);
        if (!safeKey || safeKey.startsWith("_meta/")) {
          return jsonResponse({ error: "Media not found" }, 404);
        }
        const obj = await getBucket(env).get(safeKey);
        if (!obj) {
          return jsonResponse({ error: "Media not found" }, 404);
        }
        return new Response(obj.body, {
          status: 200,
          headers: {
            "Content-Type": obj.httpMetadata?.contentType || "application/octet-stream",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }

      // GET /api/admin/status
      if (pathname === "/api/admin/status" && request.method === "GET") {
        const envPass = env.ADMIN_PASSCODE?.trim();
        const storedAuth = envPass ? null : await getBucket(env).get(AUTH_KEY);
        const authHeader = request.headers.get("Authorization");
        const authenticated =
          Boolean(authHeader && authHeader.startsWith("Bearer ")) &&
          (await verifySessionToken(env, authHeader!.slice(7).trim()));

        return jsonResponse(
          {
            configuredViaEnv: Boolean(envPass),
            needsSetup: !envPass && !storedAuth,
            authenticated,
            storage: getStorageInfo(env),
          },
          200,
          { "Cache-Control": "no-store" }
        );
      }

      // POST /api/admin/setup
      if (pathname === "/api/admin/setup" && request.method === "POST") {
        if (env.ADMIN_PASSCODE?.trim()) {
          return jsonResponse({ error: "Admin access is already configured." }, 409);
        }
        const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
        const password = typeof body?.password === "string" ? body.password : "";
        if (password.length < 8 || password.length > 128) {
          return jsonResponse(
            { error: "Password must be between 8 and 128 characters." },
            400
          );
        }
        const existing = await getBucket(env).get(AUTH_KEY);
        if (existing) {
          return jsonResponse({ error: "Admin access is already configured." }, 409);
        }

        const saltHex = toHex(crypto.getRandomValues(new Uint8Array(16)));
        const derived = await derivePbkdf2(password, saltHex);
        const record: StoredAdminCredential = {
          salt: saltHex,
          hash: toHex(derived),
          createdAt: new Date().toISOString(),
        };
        await getBucket(env).put(AUTH_KEY, JSON.stringify(record), {
          httpMetadata: { contentType: "application/json" },
          onlyIf: { etagDoesNotMatch: "*" },
        });
        const token = await issueSessionToken(env);
        return jsonResponse({ token, storage: getStorageInfo(env) }, 201);
      }

      // POST /api/admin/login
      if (pathname === "/api/admin/login" && request.method === "POST") {
        const envPass = env.ADMIN_PASSCODE?.trim();
        const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
        const password = typeof body?.password === "string" ? body.password : "";

        if (envPass) {
          const valid = await constantTimeStringMatch(password, envPass);
          if (!valid) {
            return jsonResponse({ error: "Invalid admin passcode or password." }, 401);
          }
          const token = await issueSessionToken(env);
          return jsonResponse({ token, storage: getStorageInfo(env) });
        }

        const storedObj = await getBucket(env).get(AUTH_KEY);
        if (!storedObj) {
          return jsonResponse({ error: "Admin password setup is required first." }, 409);
        }
        const stored = JSON.parse(await storedObj.text()) as StoredAdminCredential;
        const expected = fromHex(stored.hash);
        const actual = await derivePbkdf2(password, stored.salt);
        if (!timingSafeEqualBytes(expected, actual)) {
          return jsonResponse({ error: "Invalid admin passcode or password." }, 401);
        }
        const token = await issueSessionToken(env);
        return jsonResponse({ token, storage: getStorageInfo(env) });
      }

      // Protected admin routes below
      const authError = await requireAdmin(env, request);
      if (authError) return authError;

      // GET /api/admin/dashboard
      if (pathname === "/api/admin/dashboard" && request.method === "GET") {
        const [manifest, requests] = await Promise.all([
          loadManifest(env),
          loadContactRequests(env),
        ]);
        return jsonResponse(
          {
            slots: buildResolvedSlots(env, manifest),
            media: buildMediaList(env, manifest),
            requests,
            storage: getStorageInfo(env),
          },
          200,
          { "Cache-Control": "no-store" }
        );
      }

      // POST /api/admin/media
      if (pathname === "/api/admin/media" && request.method === "POST") {
        const formData = await request.formData();
        const fileEntry = formData.get("file");
        if (!(fileEntry instanceof File)) {
          return jsonResponse({ error: "Please attach an image file." }, 400);
        }
        if (fileEntry.size > MAX_UPLOAD_BYTES) {
          return jsonResponse({ error: "Image must be 10 MB or smaller." }, 413);
        }

        const bytes = new Uint8Array(await fileEntry.arrayBuffer());
        const detected = detectImageMime(bytes);
        if (!detected) {
          return jsonResponse(
            { error: "Unsupported file format. Please upload JPG, PNG, WebP, AVIF, or GIF." },
            400
          );
        }

        const rawSlotId = formData.get("slotId");
        let slotId: SiteSlotId | undefined;
        if (typeof rawSlotId === "string" && rawSlotId.trim()) {
          if (!isValidSlotId(rawSlotId.trim())) {
            return jsonResponse({ error: "Invalid site image slot." }, 400);
          }
          slotId = rawSlotId.trim() as SiteSlotId;
        }

        const key = buildSafeMediaKey(fileEntry.name || `image.${detected.ext}`, detected.ext);
        await getBucket(env).put(key, bytes, {
          httpMetadata: {
            contentType: detected.mime,
            cacheControl: "public, max-age=31536000, immutable",
          },
        });

        const manifest = await loadManifest(env);
        const now = new Date().toISOString();
        const rawTitle = formData.get("title");
        const rawAlt = formData.get("alt");
        const fallbackTitle = (fileEntry.name || "Uploaded Image")
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .trim();

        const asset: MediaAsset = {
          id: crypto.randomUUID(),
          key,
          title:
            (typeof rawTitle === "string" ? rawTitle.trim().slice(0, 120) : "") ||
            fallbackTitle ||
            "Uploaded Image",
          alt: typeof rawAlt === "string" ? rawAlt.trim().slice(0, 280) : "",
          originalName: (fileEntry.name || `image.${detected.ext}`).slice(0, 140),
          mimeType: detected.mime,
          size: bytes.length,
          createdAt: now,
          updatedAt: now,
        };

        manifest.media.unshift(asset);
        if (slotId) {
          const existing = manifest.slots[slotId];
          manifest.slots[slotId] = {
            ...existing,
            mediaId: asset.id,
            alt: asset.alt || existing?.alt,
            updatedAt: now,
          };
        }

        await saveManifest(env, manifest);
        return jsonResponse(
          {
            asset: {
              ...asset,
              url: resolveMediaUrl(env, asset.key),
              usedBySlots: slotId ? [slotId] : [],
            },
            slots: buildResolvedSlots(env, manifest),
          },
          201
        );
      }

      // PATCH or DELETE /api/admin/media/:id
      if (pathname.startsWith("/api/admin/media/")) {
        const id = pathname.slice("/api/admin/media/".length);
        if (!UUID_RE.test(id)) {
          return jsonResponse({ error: "Invalid media ID." }, 400);
        }

        if (request.method === "PATCH") {
          const formData = await request.formData();
          const manifest = await loadManifest(env);
          const idx = manifest.media.findIndex((m) => m.id === id);
          if (idx === -1) {
            return jsonResponse({ error: "Media asset not found." }, 404);
          }

          const current = manifest.media[idx];
          let nextKey = current.key;
          let nextOriginalName = current.originalName;
          let nextMime = current.mimeType;
          let nextSize = current.size;

          const fileEntry = formData.get("file");
          if (fileEntry instanceof File && fileEntry.size > 0) {
            if (fileEntry.size > MAX_UPLOAD_BYTES) {
              return jsonResponse({ error: "Image must be 10 MB or smaller." }, 413);
            }
            const bytes = new Uint8Array(await fileEntry.arrayBuffer());
            const detected = detectImageMime(bytes);
            if (!detected) {
              return jsonResponse(
                { error: "Unsupported file format. Please upload JPG, PNG, WebP, AVIF, or GIF." },
                400
              );
            }
            nextKey = buildSafeMediaKey(fileEntry.name || `image.${detected.ext}`, detected.ext);
            await getBucket(env).put(nextKey, bytes, {
              httpMetadata: {
                contentType: detected.mime,
                cacheControl: "public, max-age=31536000, immutable",
              },
            });
            nextOriginalName = (fileEntry.name || `image.${detected.ext}`).slice(0, 140);
            nextMime = detected.mime;
            nextSize = bytes.length;
          }

          const rawTitle = formData.get("title");
          const rawAlt = formData.get("alt");
          const now = new Date().toISOString();

          const updated: MediaAsset = {
            ...current,
            key: nextKey,
            originalName: nextOriginalName,
            mimeType: nextMime,
            size: nextSize,
            title:
              typeof rawTitle === "string"
                ? rawTitle.trim().slice(0, 120) || current.title
                : current.title,
            alt: typeof rawAlt === "string" ? rawAlt.trim().slice(0, 280) : current.alt,
            updatedAt: now,
          };

          manifest.media[idx] = updated;
          await saveManifest(env, manifest);

          if (nextKey !== current.key) {
            await getBucket(env).delete(current.key).catch(() => {});
          }

          const mediaList = buildMediaList(env, manifest);
          return jsonResponse({
            asset: mediaList.find((m) => m.id === updated.id),
            slots: buildResolvedSlots(env, manifest),
          });
        }

        if (request.method === "DELETE") {
          const manifest = await loadManifest(env);
          const idx = manifest.media.findIndex((m) => m.id === id);
          if (idx === -1) {
            return jsonResponse({ error: "Media asset not found." }, 404);
          }

          const target = manifest.media[idx];
          manifest.media.splice(idx, 1);
          const now = new Date().toISOString();
          for (const def of SITE_SLOT_DEFINITIONS) {
            if (manifest.slots[def.id]?.mediaId === id) {
              manifest.slots[def.id] = { mediaId: null, updatedAt: now };
            }
          }

          await saveManifest(env, manifest);
          await getBucket(env).delete(target.key);
          return jsonResponse({
            slots: buildResolvedSlots(env, manifest),
            media: buildMediaList(env, manifest),
          });
        }
      }

      // POST /api/admin/slots/:slotId/reset
      if (
        pathname.startsWith("/api/admin/slots/") &&
        pathname.endsWith("/reset") &&
        request.method === "POST"
      ) {
        const slotId = pathname.slice("/api/admin/slots/".length, -"/reset".length);
        if (!isValidSlotId(slotId)) {
          return jsonResponse({ error: "Invalid site slot." }, 400);
        }
        const manifest = await loadManifest(env);
        manifest.slots[slotId] = { mediaId: null };
        await saveManifest(env, manifest);
        const slots = buildResolvedSlots(env, manifest);
        return jsonResponse({
          slot: slots[slotId],
          slots,
          media: buildMediaList(env, manifest),
        });
      }

      // PATCH /api/admin/slots/:slotId
      if (pathname.startsWith("/api/admin/slots/") && request.method === "PATCH") {
        const slotId = pathname.slice("/api/admin/slots/".length);
        if (!isValidSlotId(slotId)) {
          return jsonResponse({ error: "Invalid site slot." }, 400);
        }

        const body = (await request.json().catch(() => null)) as {
          mediaId?: unknown;
          alt?: unknown;
          objectPosition?: unknown;
        } | null;
        const manifest = await loadManifest(env);
        const def = SLOT_DEF_MAP.get(slotId)!;
        const current = manifest.slots[slotId] ?? { mediaId: null };

        let nextMediaId = current.mediaId;
        if (body?.mediaId !== undefined) {
          if (body.mediaId === null || body.mediaId === "") {
            nextMediaId = null;
          } else {
            const candidateId = String(body.mediaId);
            if (!UUID_RE.test(candidateId)) {
              return jsonResponse({ error: "Invalid media ID." }, 400);
            }
            if (!manifest.media.some((m) => m.id === candidateId)) {
              return jsonResponse({ error: "Referenced media asset not found" }, 404);
            }
            nextMediaId = candidateId;
          }
        }

        const nextAlt =
          typeof body?.alt === "string" ? body.alt.trim().slice(0, 280) : current.alt;
        const nextPos =
          body?.objectPosition !== undefined
            ? sanitizeObjectPosition(body.objectPosition, def.defaultObjectPosition)
            : current.objectPosition;

        manifest.slots[slotId] = {
          mediaId: nextMediaId,
          alt: nextAlt || undefined,
          objectPosition: nextPos,
          updatedAt: new Date().toISOString(),
        };

        await saveManifest(env, manifest);
        const slots = buildResolvedSlots(env, manifest);
        return jsonResponse({
          slot: slots[slotId],
          slots,
          media: buildMediaList(env, manifest),
        });
      }

      // GET /api/admin/requests
      if (pathname === "/api/admin/requests" && request.method === "GET") {
        const requests = await loadContactRequests(env);
        return jsonResponse({ requests }, 200, { "Cache-Control": "no-store" });
      }

      // PATCH or DELETE /api/admin/requests/:id
      if (pathname.startsWith("/api/admin/requests/")) {
        const id = pathname.slice("/api/admin/requests/".length);
        if (!UUID_RE.test(id)) {
          return jsonResponse({ error: "Invalid enquiry ID." }, 400);
        }

        if (request.method === "PATCH") {
          const body = (await request.json().catch(() => null)) as {
            status?: unknown;
            adminNote?: unknown;
          } | null;

          let nextStatus: RequestStatus | undefined;
          if (body?.status !== undefined) {
            if (!isValidRequestStatus(body.status)) {
              return jsonResponse({ error: "Invalid enquiry status." }, 400);
            }
            nextStatus = body.status;
          }
          const nextAdminNote =
            typeof body?.adminNote === "string" ? body.adminNote.trim().slice(0, 1000) : undefined;

          if (nextStatus === undefined && nextAdminNote === undefined) {
            return jsonResponse({ error: "No updates provided." }, 400);
          }

          const requests = await loadContactRequests(env);
          const idx = requests.findIndex((item) => item.id === id);
          if (idx === -1) {
            return jsonResponse({ error: "Enquiry not found." }, 404);
          }

          const updated: ContactRequestItem = {
            ...requests[idx],
            status: nextStatus !== undefined ? nextStatus : requests[idx].status,
            adminNote: nextAdminNote !== undefined ? nextAdminNote : requests[idx].adminNote,
            updatedAt: new Date().toISOString(),
          };
          requests[idx] = updated;
          await saveContactRequests(env, requests);
          return jsonResponse({ request: updated, requests });
        }

        if (request.method === "DELETE") {
          const requests = await loadContactRequests(env);
          const idx = requests.findIndex((item) => item.id === id);
          if (idx === -1) {
            return jsonResponse({ error: "Enquiry not found." }, 404);
          }
          requests.splice(idx, 1);
          await saveContactRequests(env, requests);
          return jsonResponse({ requests });
        }
      }

      return jsonResponse({ error: "Not found" }, 404);
    } catch (err) {
      console.error("[Worker API Error]", err);
      return jsonResponse({ error: "An unexpected server error occurred." }, 500);
    }
  },
};
