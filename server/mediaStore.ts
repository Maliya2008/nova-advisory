import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { buildSafeMediaKey } from "./r2Storage.ts";
import type { R2MediaBinding } from "./r2Storage.ts";

export type SiteSlotId = "hero" | "sustainability" | "about" | "philosophy";

export interface SlotDefinition {
  id: SiteSlotId;
  label: string;
  section: string;
  description: string;
  recommendedAspect: string;
  defaultUrl: string;
  defaultAlt: string;
  defaultObjectPosition: string;
}

export interface MediaAsset {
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

export interface SlotOverride {
  mediaId: string | null;
  alt?: string;
  objectPosition?: string;
  updatedAt?: string;
}

export interface MediaManifest {
  version: number;
  media: MediaAsset[];
  slots: Record<SiteSlotId, SlotOverride>;
}

export interface ResolvedSiteSlot {
  id: SiteSlotId;
  label: string;
  section: string;
  description: string;
  recommendedAspect: string;
  url: string;
  alt: string;
  objectPosition: string;
  mediaId: string | null;
  isCustom: boolean;
  defaultUrl: string;
  defaultAlt: string;
  defaultObjectPosition: string;
  updatedAt: string | null;
}

export interface PublicMediaAsset extends MediaAsset {
  url: string;
  usedBySlots: SiteSlotId[];
}

export const SITE_SLOT_DEFINITIONS: readonly SlotDefinition[] = [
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
] as const;

const SLOT_DEFINITION_MAP = new Map<SiteSlotId, SlotDefinition>(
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

const MANIFEST_R2_KEY = "_meta/site-media-manifest.json";
const LOCAL_MANIFEST_PATH = path.resolve(process.cwd(), "data", "site-media-manifest.json");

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

export function isValidSlotId(value: string): value is SiteSlotId {
  return SLOT_DEFINITION_MAP.has(value as SiteSlotId);
}

export function sanitizeObjectPosition(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return ALLOWED_OBJECT_POSITIONS.has(trimmed) ? trimmed : fallback;
}

export class SiteMediaStore {
  private manifest: MediaManifest | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  private async loadManifest(storage: R2MediaBinding): Promise<MediaManifest> {
    if (this.manifest) return this.manifest;

    const info = storage.getStorageInfo();
    if (info.r2Configured) {
      try {
        const remote = await storage.getObject(MANIFEST_R2_KEY);
        if (remote) {
          const parsed = JSON.parse(remote.body.toString("utf-8")) as MediaManifest;
          this.manifest = this.normalizeManifest(parsed);
          return this.manifest;
        }
      } catch {
        // Fall through to local manifest or defaults
      }
    }

    try {
      const raw = await fs.promises.readFile(LOCAL_MANIFEST_PATH, "utf-8");
      const parsed = JSON.parse(raw) as MediaManifest;
      this.manifest = this.normalizeManifest(parsed);
      return this.manifest;
    } catch {
      this.manifest = createDefaultManifest();
      return this.manifest;
    }
  }

  private normalizeManifest(input: Partial<MediaManifest> | null | undefined): MediaManifest {
    const base = createDefaultManifest();
    if (!input || typeof input !== "object") return base;

    const media = Array.isArray(input.media) ? input.media : [];
    const slots = { ...base.slots };
    for (const def of SITE_SLOT_DEFINITIONS) {
      const candidate = input.slots?.[def.id];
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

    return {
      version: 1,
      media,
      slots,
    };
  }

  private async saveManifest(storage: R2MediaBinding, manifest: MediaManifest): Promise<void> {
    this.manifest = manifest;
    const serialized = JSON.stringify(manifest, null, 2);

    this.writeQueue = this.writeQueue.then(async () => {
      await fs.promises.mkdir(path.dirname(LOCAL_MANIFEST_PATH), { recursive: true });
      const tmpPath = `${LOCAL_MANIFEST_PATH}.tmp`;
      await fs.promises.writeFile(tmpPath, serialized, "utf-8");
      await fs.promises.rename(tmpPath, LOCAL_MANIFEST_PATH);

      const info = storage.getStorageInfo();
      if (info.r2Configured) {
        await storage.putObject(
          MANIFEST_R2_KEY,
          Buffer.from(serialized, "utf-8"),
          "application/json"
        );
      }
    });

    await this.writeQueue;
  }

  async getResolvedSlots(storage: R2MediaBinding): Promise<Record<SiteSlotId, ResolvedSiteSlot>> {
    const manifest = await this.loadManifest(storage);
    const mediaMap = new Map(manifest.media.map((item) => [item.id, item]));
    const result = {} as Record<SiteSlotId, ResolvedSiteSlot>;

    for (const def of SITE_SLOT_DEFINITIONS) {
      const override = manifest.slots[def.id];
      const assignedMedia = override?.mediaId ? mediaMap.get(override.mediaId) : undefined;
      const url = assignedMedia ? storage.resolvePublicUrl(assignedMedia.key) : def.defaultUrl;
      const alt =
        (override?.alt && override.alt.trim()) ||
        (assignedMedia?.alt && assignedMedia.alt.trim()) ||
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
        mediaId: assignedMedia ? assignedMedia.id : null,
        isCustom: Boolean(
          assignedMedia ||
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

  async listMedia(storage: R2MediaBinding): Promise<PublicMediaAsset[]> {
    const manifest = await this.loadManifest(storage);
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
          url: storage.resolvePublicUrl(item.key),
          usedBySlots,
        };
      });
  }

  async uploadMedia(
    storage: R2MediaBinding,
    params: {
      buffer: Buffer;
      originalName: string;
      mimeType: string;
      ext: string;
      title?: string;
      alt?: string;
      slotId?: SiteSlotId;
    }
  ): Promise<PublicMediaAsset> {
    const manifest = await this.loadManifest(storage);
    const key = buildSafeMediaKey(params.originalName, params.ext);
    await storage.putObject(key, params.buffer, params.mimeType);

    const now = new Date().toISOString();
    const fallbackTitle = path
      .basename(params.originalName, path.extname(params.originalName))
      .replace(/[-_]+/g, " ")
      .trim();

    const asset: MediaAsset = {
      id: crypto.randomUUID(),
      key,
      title: (params.title ?? "").trim().slice(0, 120) || fallbackTitle || "Uploaded Image",
      alt: (params.alt ?? "").trim().slice(0, 280),
      originalName: path.basename(params.originalName).slice(0, 140),
      mimeType: params.mimeType,
      size: params.buffer.length,
      createdAt: now,
      updatedAt: now,
    };

    manifest.media.unshift(asset);

    if (params.slotId && isValidSlotId(params.slotId)) {
      const existing = manifest.slots[params.slotId];
      manifest.slots[params.slotId] = {
        ...existing,
        mediaId: asset.id,
        alt: asset.alt || existing?.alt,
        updatedAt: now,
      };
    }

    await this.saveManifest(storage, manifest);

    return {
      ...asset,
      url: storage.resolvePublicUrl(asset.key),
      usedBySlots: params.slotId ? [params.slotId] : [],
    };
  }

  async updateMedia(
    storage: R2MediaBinding,
    mediaId: string,
    updates: {
      title?: string;
      alt?: string;
      replacementFile?: {
        buffer: Buffer;
        originalName: string;
        mimeType: string;
        ext: string;
      };
    }
  ): Promise<PublicMediaAsset | null> {
    const manifest = await this.loadManifest(storage);
    const idx = manifest.media.findIndex((m) => m.id === mediaId);
    if (idx === -1) return null;

    const current = manifest.media[idx];
    const now = new Date().toISOString();
    let nextKey = current.key;
    let nextOriginalName = current.originalName;
    let nextMime = current.mimeType;
    let nextSize = current.size;

    if (updates.replacementFile) {
      nextKey = buildSafeMediaKey(
        updates.replacementFile.originalName,
        updates.replacementFile.ext
      );
      await storage.putObject(
        nextKey,
        updates.replacementFile.buffer,
        updates.replacementFile.mimeType
      );
      nextOriginalName = path.basename(updates.replacementFile.originalName).slice(0, 140);
      nextMime = updates.replacementFile.mimeType;
      nextSize = updates.replacementFile.buffer.length;
    }

    const updated: MediaAsset = {
      ...current,
      key: nextKey,
      originalName: nextOriginalName,
      mimeType: nextMime,
      size: nextSize,
      title:
        typeof updates.title === "string"
          ? updates.title.trim().slice(0, 120) || current.title
          : current.title,
      alt: typeof updates.alt === "string" ? updates.alt.trim().slice(0, 280) : current.alt,
      updatedAt: now,
    };

    manifest.media[idx] = updated;
    await this.saveManifest(storage, manifest);

    if (updates.replacementFile && current.key !== nextKey) {
      try {
        await storage.deleteObject(current.key);
      } catch {
        // Ignore stale cleanup failure after manifest update
      }
    }

    const usedBySlots: SiteSlotId[] = [];
    for (const def of SITE_SLOT_DEFINITIONS) {
      if (manifest.slots[def.id]?.mediaId === updated.id) {
        usedBySlots.push(def.id);
      }
    }

    return {
      ...updated,
      url: storage.resolvePublicUrl(updated.key),
      usedBySlots,
    };
  }

  async deleteMedia(storage: R2MediaBinding, mediaId: string): Promise<boolean> {
    const manifest = await this.loadManifest(storage);
    const idx = manifest.media.findIndex((m) => m.id === mediaId);
    if (idx === -1) return false;

    const target = manifest.media[idx];
    manifest.media.splice(idx, 1);

    const now = new Date().toISOString();
    for (const def of SITE_SLOT_DEFINITIONS) {
      if (manifest.slots[def.id]?.mediaId === mediaId) {
        manifest.slots[def.id] = {
          mediaId: null,
          updatedAt: now,
        };
      }
    }

    await this.saveManifest(storage, manifest);
    await storage.deleteObject(target.key);
    return true;
  }

  async updateSlot(
    storage: R2MediaBinding,
    slotId: SiteSlotId,
    updates: {
      mediaId?: string | null;
      alt?: string;
      objectPosition?: string;
    }
  ): Promise<ResolvedSiteSlot> {
    const manifest = await this.loadManifest(storage);
    const def = SLOT_DEFINITION_MAP.get(slotId);
    if (!def) throw new Error("Invalid slot id");

    const current = manifest.slots[slotId] ?? { mediaId: null };
    let nextMediaId = current.mediaId;

    if (updates.mediaId !== undefined) {
      if (updates.mediaId === null || updates.mediaId === "") {
        nextMediaId = null;
      } else {
        const exists = manifest.media.some((m) => m.id === updates.mediaId);
        if (!exists) throw new Error("Referenced media asset not found");
        nextMediaId = updates.mediaId;
      }
    }

    const nextAlt =
      typeof updates.alt === "string" ? updates.alt.trim().slice(0, 280) : current.alt;
    const nextObjectPosition =
      updates.objectPosition !== undefined
        ? sanitizeObjectPosition(updates.objectPosition, def.defaultObjectPosition)
        : current.objectPosition;

    manifest.slots[slotId] = {
      mediaId: nextMediaId,
      alt: nextAlt || undefined,
      objectPosition: nextObjectPosition,
      updatedAt: new Date().toISOString(),
    };

    await this.saveManifest(storage, manifest);
    const all = await this.getResolvedSlots(storage);
    return all[slotId];
  }

  async resetSlot(storage: R2MediaBinding, slotId: SiteSlotId): Promise<ResolvedSiteSlot> {
    const manifest = await this.loadManifest(storage);
    manifest.slots[slotId] = { mediaId: null };
    await this.saveManifest(storage, manifest);
    const all = await this.getResolvedSlots(storage);
    return all[slotId];
  }
}
