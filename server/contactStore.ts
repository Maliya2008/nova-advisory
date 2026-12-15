import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { R2MediaBinding } from "./r2Storage.ts";

export type RequestStatus = "new" | "reviewed" | "archived";

export interface ContactRequestItem {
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

const CONTACT_R2_KEY = "_meta/contact-requests.json";
const LOCAL_CONTACT_PATH = path.resolve(process.cwd(), "data", "contact-requests.json");
const MAX_REQUESTS = 500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_STATUSES = new Set<RequestStatus>(["new", "reviewed", "archived"]);

export function isValidRequestStatus(value: unknown): value is RequestStatus {
  return typeof value === "string" && VALID_STATUSES.has(value as RequestStatus);
}

export function validateContactSubmission(input: unknown): {
  ok: true;
  data: {
    name: string;
    email: string;
    interest: string;
    message: string;
    sourcePage: string;
  };
} | {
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
    rawSource.startsWith("/") && !rawSource.startsWith("//")
      ? rawSource.slice(0, 120)
      : "/";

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

export class ContactRequestStore {
  private manifest: ContactManifest | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  private normalizeManifest(input: Partial<ContactManifest> | null | undefined): ContactManifest {
    if (!input || typeof input !== "object" || !Array.isArray(input.requests)) {
      return { version: 1, requests: [] };
    }
    const requests: ContactRequestItem[] = input.requests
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
        createdAt:
          typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
        updatedAt:
          typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString(),
      }));

    return { version: 1, requests };
  }

  private async loadManifest(storage: R2MediaBinding): Promise<ContactManifest> {
    if (this.manifest) return this.manifest;

    const info = storage.getStorageInfo();
    if (info.r2Configured) {
      try {
        const remote = await storage.getObject(CONTACT_R2_KEY);
        if (remote) {
          const parsed = JSON.parse(remote.body.toString("utf-8")) as ContactManifest;
          this.manifest = this.normalizeManifest(parsed);
          return this.manifest;
        }
      } catch {
        // Fall through to local file
      }
    }

    try {
      const raw = await fs.promises.readFile(LOCAL_CONTACT_PATH, "utf-8");
      const parsed = JSON.parse(raw) as ContactManifest;
      this.manifest = this.normalizeManifest(parsed);
      return this.manifest;
    } catch {
      this.manifest = { version: 1, requests: [] };
      return this.manifest;
    }
  }

  private async saveManifest(storage: R2MediaBinding, manifest: ContactManifest): Promise<void> {
    this.manifest = manifest;
    const serialized = JSON.stringify(manifest, null, 2);

    this.writeQueue = this.writeQueue.then(async () => {
      await fs.promises.mkdir(path.dirname(LOCAL_CONTACT_PATH), { recursive: true });
      const tmpPath = `${LOCAL_CONTACT_PATH}.tmp`;
      await fs.promises.writeFile(tmpPath, serialized, "utf-8");
      await fs.promises.rename(tmpPath, LOCAL_CONTACT_PATH);

      const info = storage.getStorageInfo();
      if (info.r2Configured) {
        await storage.putObject(
          CONTACT_R2_KEY,
          Buffer.from(serialized, "utf-8"),
          "application/json"
        );
      }
    });

    await this.writeQueue;
  }

  async createRequest(
    storage: R2MediaBinding,
    input: {
      name: string;
      email: string;
      interest: string;
      message: string;
      sourcePage: string;
    }
  ): Promise<ContactRequestItem> {
    const manifest = await this.loadManifest(storage);
    const now = new Date().toISOString();
    const record: ContactRequestItem = {
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      interest: input.interest,
      message: input.message,
      sourcePage: input.sourcePage,
      status: "new",
      adminNote: "",
      createdAt: now,
      updatedAt: now,
    };

    const nextRequests = [record, ...manifest.requests].slice(0, MAX_REQUESTS);
    await this.saveManifest(storage, { version: 1, requests: nextRequests });
    return record;
  }

  async listRequests(storage: R2MediaBinding): Promise<ContactRequestItem[]> {
    const manifest = await this.loadManifest(storage);
    return manifest.requests
      .slice()
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }

  async updateRequest(
    storage: R2MediaBinding,
    id: string,
    updates: {
      status?: RequestStatus;
      adminNote?: string;
    }
  ): Promise<ContactRequestItem | null> {
    const manifest = await this.loadManifest(storage);
    const idx = manifest.requests.findIndex((item) => item.id === id);
    if (idx === -1) return null;

    const current = manifest.requests[idx];
    const updated: ContactRequestItem = {
      ...current,
      status: updates.status !== undefined ? updates.status : current.status,
      adminNote:
        updates.adminNote !== undefined
          ? updates.adminNote.trim().slice(0, 1000)
          : current.adminNote,
      updatedAt: new Date().toISOString(),
    };

    const nextRequests = manifest.requests.slice();
    nextRequests[idx] = updated;
    await this.saveManifest(storage, { version: 1, requests: nextRequests });
    return updated;
  }

  async deleteRequest(storage: R2MediaBinding, id: string): Promise<boolean> {
    const manifest = await this.loadManifest(storage);
    const idx = manifest.requests.findIndex((item) => item.id === id);
    if (idx === -1) return false;

    const nextRequests = manifest.requests.slice();
    nextRequests.splice(idx, 1);
    await this.saveManifest(storage, { version: 1, requests: nextRequests });
    return true;
  }
}
