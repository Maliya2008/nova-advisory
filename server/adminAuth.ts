import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const AUTH_FILE_PATH = path.resolve(process.cwd(), "data", "admin-auth.json");
const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

interface TokenPayload {
  sub: "admin";
  iat: number;
  exp: number;
}

function getSigningSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  return fromEnv && fromEnv.length >= 16 ? fromEnv : EPHEMERAL_SIGNING_KEY;
}

function getEnvPasscode(): string | null {
  const val = process.env.ADMIN_PASSCODE?.trim();
  return val && val.length > 0 ? val : null;
}

function hashScrypt(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

function constantTimeStringMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

async function readStoredCredential(): Promise<StoredAdminCredential | null> {
  try {
    const raw = await fs.promises.readFile(AUTH_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (typeof parsed.salt === "string" && typeof parsed.hash === "string") {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : "",
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getAuthStatus(): Promise<{
  configuredViaEnv: boolean;
  needsSetup: boolean;
}> {
  const envPass = getEnvPasscode();
  if (envPass) {
    return { configuredViaEnv: true, needsSetup: false };
  }
  const stored = await readStoredCredential();
  return {
    configuredViaEnv: false,
    needsSetup: stored === null,
  };
}

export function issueSessionToken(): string {
  const now = Date.now();
  const payload: TokenPayload = {
    sub: "admin",
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return false;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest();

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }

  if (providedSig.length !== expectedSig.length) return false;
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as Partial<TokenPayload>;
    if (payload.sub !== "admin" || typeof payload.exp !== "number") {
      return false;
    }
    return Date.now() < payload.exp;
  } catch {
    return false;
  }
}

export async function claimInitialAdmin(password: string): Promise<string> {
  if (getEnvPasscode()) {
    throw new Error("ADMIN_ALREADY_CONFIGURED");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new Error("INVALID_PASSWORD_LENGTH");
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await hashScrypt(password, salt);
  const record: StoredAdminCredential = {
    salt,
    hash: derived.toString("hex"),
    createdAt: new Date().toISOString(),
  };

  await fs.promises.mkdir(path.dirname(AUTH_FILE_PATH), { recursive: true });
  try {
    await fs.promises.writeFile(AUTH_FILE_PATH, JSON.stringify(record, null, 2), {
      encoding: "utf-8",
      flag: "wx",
    });
  } catch (err: unknown) {
    if ((err as { code?: string })?.code === "EEXIST") {
      throw new Error("ADMIN_ALREADY_CLAIMED");
    }
    throw err;
  }

  return issueSessionToken();
}

export async function verifyAdminCredentials(password: string): Promise<boolean> {
  if (typeof password !== "string" || password.length === 0 || password.length > 128) {
    return false;
  }

  const envPass = getEnvPasscode();
  if (envPass) {
    return constantTimeStringMatch(password, envPass);
  }

  const stored = await readStoredCredential();
  if (!stored) return false;

  const expectedHash = Buffer.from(stored.hash, "hex");
  const actualHash = await hashScrypt(password, stored.salt);
  if (expectedHash.length !== actualHash.length) return false;
  return crypto.timingSafeEqual(expectedHash, actualHash);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: "Session expired or invalid" });
    return;
  }
  next();
}
