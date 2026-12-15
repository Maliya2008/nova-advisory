import fs from "node:fs";
import path from "node:path";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { R2MediaBinding, detectImageMime } from "./server/r2Storage.ts";
import { SiteMediaStore, isValidSlotId } from "./server/mediaStore.ts";
import {
  ContactRequestStore,
  isValidRequestStatus,
  validateContactSubmission,
  type RequestStatus,
} from "./server/contactStore.ts";
import {
  claimInitialAdmin,
  getAuthStatus,
  issueSessionToken,
  requireAdmin,
  verifyAdminCredentials,
  verifySessionToken,
} from "./server/adminAuth.ts";

const PORT = 3000;
const HOST = "0.0.0.0";
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const storage = new R2MediaBinding();
const mediaStore = new SiteMediaStore();
const contactStore = new ContactRequestStore();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

async function startServer(): Promise<void> {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));

  // Public: resolved site image slots
  app.get("/api/site-images", async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const slots = await mediaStore.getResolvedSlots(storage);
      res.setHeader("Cache-Control", "no-store");
      res.json({ slots });
    } catch (err) {
      next(err);
    }
  });

  // Public: submit a contact / consultation enquiry for admins
  app.post("/api/contact", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = validateContactSubmission(req.body);
      if (!validated.ok) {
        res.status(400).json({ error: validated.error });
        return;
      }
      const created = await contactStore.createRequest(storage, validated.data);
      res.status(201).json({
        ok: true,
        id: created.id,
        createdAt: created.createdAt,
      });
    } catch (err) {
      next(err);
    }
  });

  // Public: serve stored R2 image objects safely
  app.get("/api/media/*key", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rawParam = (req.params as { key?: string | string[] }).key;
      const key = Array.isArray(rawParam) ? rawParam.join("/") : rawParam || "";
      if (!key || key.startsWith("_meta/")) {
        res.status(404).json({ error: "Media not found" });
        return;
      }
      const obj = await storage.getObject(key);
      if (!obj) {
        res.status(404).json({ error: "Media not found" });
        return;
      }
      res.setHeader("Content-Type", obj.contentType);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.send(obj.body);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "Invalid storage key") {
        res.status(400).json({ error: "Invalid media key" });
        return;
      }
      next(err);
    }
  });

  // Admin auth status
  app.get("/api/admin/status", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = await getAuthStatus();
      const authHeader = req.headers.authorization;
      const authenticated =
        Boolean(authHeader && authHeader.startsWith("Bearer ")) &&
        verifySessionToken(authHeader!.slice(7).trim());

      res.setHeader("Cache-Control", "no-store");
      res.json({
        ...status,
        authenticated,
        storage: storage.getStorageInfo(),
      });
    } catch (err) {
      next(err);
    }
  });

  // One-time initial admin password setup (locked once claimed or when ADMIN_PASSCODE is set)
  app.post("/api/admin/setup", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      const token = await claimInitialAdmin(password);
      res.status(201).json({ token, storage: storage.getStorageInfo() });
    } catch (err: unknown) {
      if (err instanceof Error) {
        if (err.message === "INVALID_PASSWORD_LENGTH") {
          res.status(400).json({ error: "Password must be between 8 and 128 characters." });
          return;
        }
        if (err.message === "ADMIN_ALREADY_CONFIGURED" || err.message === "ADMIN_ALREADY_CLAIMED") {
          res.status(409).json({ error: "Admin access is already configured." });
          return;
        }
      }
      next(err);
    }
  });

  // Admin sign-in
  app.post("/api/admin/login", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = await getAuthStatus();
      if (status.needsSetup) {
        res.status(409).json({ error: "Admin password setup is required first." });
        return;
      }
      const password = typeof req.body?.password === "string" ? req.body.password : "";
      const valid = await verifyAdminCredentials(password);
      if (!valid) {
        res.status(401).json({ error: "Invalid admin passcode or password." });
        return;
      }
      const token = issueSessionToken();
      res.json({ token, storage: storage.getStorageInfo() });
    } catch (err) {
      next(err);
    }
  });

  // Protected: full admin dashboard snapshot
  app.get(
    "/api/admin/dashboard",
    requireAdmin,
    async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const [slots, media, requests] = await Promise.all([
          mediaStore.getResolvedSlots(storage),
          mediaStore.listMedia(storage),
          contactStore.listRequests(storage),
        ]);
        res.setHeader("Cache-Control", "no-store");
        res.json({
          slots,
          media,
          requests,
          storage: storage.getStorageInfo(),
        });
      } catch (err) {
        next(err);
      }
    }
  );

  // Protected: upload a new image to R2 (and optionally bind to a site slot)
  app.post(
    "/api/admin/media",
    requireAdmin,
    upload.single("file"),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file;
        if (!file) {
          res.status(400).json({ error: "Please attach an image file." });
          return;
        }

        const detected = detectImageMime(file.buffer);
        if (!detected) {
          res
            .status(400)
            .json({ error: "Unsupported file format. Please upload JPG, PNG, WebP, AVIF, or GIF." });
          return;
        }

        const rawSlotId = typeof req.body?.slotId === "string" ? req.body.slotId.trim() : "";
        let slotId: "hero" | "sustainability" | "about" | "philosophy" | undefined;
        if (rawSlotId) {
          if (!isValidSlotId(rawSlotId)) {
            res.status(400).json({ error: "Invalid site image slot." });
            return;
          }
          slotId = rawSlotId;
        }

        const asset = await mediaStore.uploadMedia(storage, {
          buffer: file.buffer,
          originalName: file.originalname || `image.${detected.ext}`,
          mimeType: detected.mime,
          ext: detected.ext,
          title: typeof req.body?.title === "string" ? req.body.title : undefined,
          alt: typeof req.body?.alt === "string" ? req.body.alt : undefined,
          slotId,
        });

        const slots = await mediaStore.getResolvedSlots(storage);
        res.status(201).json({ asset, slots });
      } catch (err) {
        next(err);
      }
    }
  );

  // Protected: edit media metadata and/or replace its R2 image file
  app.patch(
    "/api/admin/media/:id",
    requireAdmin,
    upload.single("file"),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id || "");
        if (!UUID_RE.test(id)) {
          res.status(400).json({ error: "Invalid media ID." });
          return;
        }

        let replacementFile:
          | {
              buffer: Buffer;
              originalName: string;
              mimeType: string;
              ext: string;
            }
          | undefined;

        if (req.file) {
          const detected = detectImageMime(req.file.buffer);
          if (!detected) {
            res.status(400).json({
              error: "Unsupported file format. Please upload JPG, PNG, WebP, AVIF, or GIF.",
            });
            return;
          }
          replacementFile = {
            buffer: req.file.buffer,
            originalName: req.file.originalname || `image.${detected.ext}`,
            mimeType: detected.mime,
            ext: detected.ext,
          };
        }

        const updated = await mediaStore.updateMedia(storage, id, {
          title: typeof req.body?.title === "string" ? req.body.title : undefined,
          alt: typeof req.body?.alt === "string" ? req.body.alt : undefined,
          replacementFile,
        });

        if (!updated) {
          res.status(404).json({ error: "Media asset not found." });
          return;
        }

        const slots = await mediaStore.getResolvedSlots(storage);
        res.json({ asset: updated, slots });
      } catch (err) {
        next(err);
      }
    }
  );

  // Protected: delete a media asset from R2 and revert bound slots
  app.delete(
    "/api/admin/media/:id",
    requireAdmin,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id || "");
        if (!UUID_RE.test(id)) {
          res.status(400).json({ error: "Invalid media ID." });
          return;
        }

        const deleted = await mediaStore.deleteMedia(storage, id);
        if (!deleted) {
          res.status(404).json({ error: "Media asset not found." });
          return;
        }

        const [slots, media] = await Promise.all([
          mediaStore.getResolvedSlots(storage),
          mediaStore.listMedia(storage),
        ]);
        res.json({ slots, media });
      } catch (err) {
        next(err);
      }
    }
  );

  // Protected: bind an R2 asset or edit alt/focal point for a site slot
  app.patch(
    "/api/admin/slots/:slotId",
    requireAdmin,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const slotId = String(req.params.slotId || "");
        if (!isValidSlotId(slotId)) {
          res.status(400).json({ error: "Invalid site slot." });
          return;
        }

        const mediaId = req.body?.mediaId;
        if (mediaId !== undefined && mediaId !== null && mediaId !== "" && !UUID_RE.test(String(mediaId))) {
          res.status(400).json({ error: "Invalid media ID." });
          return;
        }

        const slot = await mediaStore.updateSlot(storage, slotId, {
          mediaId: mediaId === undefined ? undefined : mediaId === "" ? null : String(mediaId),
          alt: typeof req.body?.alt === "string" ? req.body.alt : undefined,
          objectPosition:
            typeof req.body?.objectPosition === "string" ? req.body.objectPosition : undefined,
        });

        const [slots, media] = await Promise.all([
          mediaStore.getResolvedSlots(storage),
          mediaStore.listMedia(storage),
        ]);
        res.json({ slot, slots, media });
      } catch (err: unknown) {
        if (err instanceof Error && err.message === "Referenced media asset not found") {
          res.status(404).json({ error: err.message });
          return;
        }
        next(err);
      }
    }
  );

  // Protected: reset a site slot back to its default asset
  app.post(
    "/api/admin/slots/:slotId/reset",
    requireAdmin,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const slotId = String(req.params.slotId || "");
        if (!isValidSlotId(slotId)) {
          res.status(400).json({ error: "Invalid site slot." });
          return;
        }
        const slot = await mediaStore.resetSlot(storage, slotId);
        const [slots, media] = await Promise.all([
          mediaStore.getResolvedSlots(storage),
          mediaStore.listMedia(storage),
        ]);
        res.json({ slot, slots, media });
      } catch (err) {
        next(err);
      }
    }
  );

  // Protected: list submitted contact requests
  app.get(
    "/api/admin/requests",
    requireAdmin,
    async (_req: Request, res: Response, next: NextFunction) => {
      try {
        const requests = await contactStore.listRequests(storage);
        res.setHeader("Cache-Control", "no-store");
        res.json({ requests });
      } catch (err) {
        next(err);
      }
    }
  );

  // Protected: update a contact request status or admin note
  app.patch(
    "/api/admin/requests/:id",
    requireAdmin,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id || "");
        if (!UUID_RE.test(id)) {
          res.status(400).json({ error: "Invalid enquiry ID." });
          return;
        }

        let nextStatus: RequestStatus | undefined;
        if (req.body?.status !== undefined) {
          if (!isValidRequestStatus(req.body.status)) {
            res.status(400).json({ error: "Invalid enquiry status." });
            return;
          }
          nextStatus = req.body.status;
        }

        const nextAdminNote =
          typeof req.body?.adminNote === "string" ? req.body.adminNote : undefined;

        if (nextStatus === undefined && nextAdminNote === undefined) {
          res.status(400).json({ error: "No updates provided." });
          return;
        }

        const updated = await contactStore.updateRequest(storage, id, {
          status: nextStatus,
          adminNote: nextAdminNote,
        });

        if (!updated) {
          res.status(404).json({ error: "Enquiry not found." });
          return;
        }

        const requests = await contactStore.listRequests(storage);
        res.json({ request: updated, requests });
      } catch (err) {
        next(err);
      }
    }
  );

  // Protected: delete a contact request
  app.delete(
    "/api/admin/requests/:id",
    requireAdmin,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id || "");
        if (!UUID_RE.test(id)) {
          res.status(400).json({ error: "Invalid enquiry ID." });
          return;
        }

        const deleted = await contactStore.deleteRequest(storage, id);
        if (!deleted) {
          res.status(404).json({ error: "Enquiry not found." });
          return;
        }

        const requests = await contactStore.listRequests(storage);
        res.json({ requests });
      } catch (err) {
        next(err);
      }
    }
  );

  // Express API error handler
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith("/api/")) {
      next(err);
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({ error: "Image must be 10 MB or smaller." });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    console.error("[API Error]", err);
    res.status(500).json({ error: "An unexpected server error occurred." });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*path", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Not found");
      }
    });
  }

  app.listen(PORT, HOST, () => {
    const info = storage.getStorageInfo();
    console.log(
      `Nova Advisory server listening on http://${HOST}:${PORT} (storage: ${info.driver})`
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
