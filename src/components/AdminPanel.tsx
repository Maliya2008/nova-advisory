import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type SiteSlotId = "hero" | "sustainability" | "about" | "philosophy";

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

export interface MediaAssetItem {
  id: string;
  key: string;
  title: string;
  alt: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  updatedAt: string;
  url: string;
  usedBySlots: SiteSlotId[];
}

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

interface StorageInfo {
  driver: "r2-binding" | "r2-s3" | "local-r2-emulator";
  bucketName: string;
  r2Configured: boolean;
  bindingName: string;
}

interface AdminPanelProps {
  initialSlots: Record<SiteSlotId, ResolvedSiteSlot>;
  onSlotsUpdated: (slots: Record<SiteSlotId, ResolvedSiteSlot>) => void;
  onExitAdmin: () => void;
}

const OBJECT_POSITION_OPTIONS = [
  { value: "center", label: "Center (Default)" },
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
  { value: "center 35%", label: "Upper Third" },
  { value: "center 62%", label: "Lower Focus (62%)" },
];

function safeImageSrc(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  if (url.startsWith("/assets/") || url.startsWith("/api/media/")) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Ignore malformed URLs
  }
  return fallback;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function AdminPanel({
  initialSlots,
  onSlotsUpdated,
  onExitAdmin,
}: AdminPanelProps) {
  const [token, setToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [configuredViaEnv, setConfiguredViaEnv] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [confirmInput, setConfirmInput] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<"requests" | "slots" | "library">("requests");
  const [slots, setSlots] = useState<Record<SiteSlotId, ResolvedSiteSlot>>(initialSlots);
  const [media, setMedia] = useState<MediaAssetItem[]>([]);
  const [requests, setRequests] = useState<ContactRequestItem[]>([]);
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [busySlotId, setBusySlotId] = useState<SiteSlotId | null>(null);
  const [uploadingLibrary, setUploadingLibrary] = useState(false);
  const [dragTarget, setDragTarget] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [usageFilter, setUsageFilter] = useState<"all" | "used" | "unused">("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [requestSearch, setRequestSearch] = useState("");
  const [requestStatusFilter, setRequestStatusFilter] = useState<"all" | RequestStatus>("all");
  const [refreshingRequests, setRefreshingRequests] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [confirmDeleteRequestId, setConfirmDeleteRequestId] = useState<string | null>(null);
  const [editingRequest, setEditingRequest] = useState<ContactRequestItem | null>(null);
  const [requestStatusDraft, setRequestStatusDraft] = useState<RequestStatus>("new");
  const [requestNoteDraft, setRequestNoteDraft] = useState("");
  const [requestSaving, setRequestSaving] = useState(false);

  const [editingSlot, setEditingSlot] = useState<ResolvedSiteSlot | null>(null);
  const [slotEditAlt, setSlotEditAlt] = useState("");
  const [slotEditPosition, setSlotEditPosition] = useState("center");
  const [slotSaving, setSlotSaving] = useState(false);

  const [pickerSlot, setPickerSlot] = useState<ResolvedSiteSlot | null>(null);

  const [editingMedia, setEditingMedia] = useState<MediaAssetItem | null>(null);
  const [mediaEditTitle, setMediaEditTitle] = useState("");
  const [mediaEditAlt, setMediaEditAlt] = useState("");
  const [mediaEditFile, setMediaEditFile] = useState<File | null>(null);
  const [mediaSaving, setMediaSaving] = useState(false);

  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const slotFileInputsRef = useRef<Partial<Record<SiteSlotId, HTMLInputElement | null>>>({});
  const libraryFileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = useCallback((kind: "ok" | "err", text: string) => {
    setNotice({ kind, text });
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const authFetch = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        setToken(null);
        setAuthError("Your admin session expired. Please sign in again.");
      }
      return res;
    },
    [token]
  );

  const checkAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/status");
      const data = await res.json();
      setNeedsSetup(Boolean(data.needsSetup));
      setConfiguredViaEnv(Boolean(data.configuredViaEnv));
      if (data.storage) setStorageInfo(data.storage);
    } catch {
      setAuthError("Unable to reach the admin server.");
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const res = await authFetch("/api/admin/dashboard");
      if (!res.ok) return;
      const data = await res.json();
      if (data.slots) {
        setSlots(data.slots);
        onSlotsUpdated(data.slots);
      }
      if (Array.isArray(data.media)) {
        setMedia(data.media);
      }
      if (Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
      if (data.storage) {
        setStorageInfo(data.storage);
      }
    } catch {
      showNotice("err", "Failed to load admin dashboard.");
    }
  }, [authFetch, onSlotsUpdated, showNotice, token]);

  useEffect(() => {
    if (token) {
      loadDashboard();
    }
  }, [loadDashboard, token]);

  async function handleSetupSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 8) {
      setAuthError("Choose a password with at least 8 characters.");
      return;
    }
    if (passwordInput !== confirmInput) {
      setAuthError("Passwords do not match.");
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Unable to complete setup.");
        if (res.status === 409) {
          await checkAuthStatus();
        }
        return;
      }
      setToken(data.token);
      if (data.storage) setStorageInfo(data.storage);
      setNeedsSetup(false);
      setPasswordInput("");
      setConfirmInput("");
    } catch {
      setAuthError("Network error while saving admin password.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (!passwordInput) {
      setAuthError("Enter your admin password.");
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Sign in failed.");
        return;
      }
      setToken(data.token);
      if (data.storage) setStorageInfo(data.storage);
      setPasswordInput("");
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function uploadFilesToR2(files: FileList | File[], targetSlotId?: SiteSlotId) {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    if (targetSlotId) {
      setBusySlotId(targetSlotId);
    } else {
      setUploadingLibrary(true);
    }

    try {
      let latestSlots = slots;
      let uploadedCount = 0;

      for (const file of fileArray) {
        const fd = new FormData();
        fd.append("file", file);
        if (targetSlotId && uploadedCount === 0) {
          fd.append("slotId", targetSlotId);
        }
        const res = await authFetch("/api/admin/media", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          showNotice("err", data.error || `Could not upload ${file.name}.`);
          continue;
        }
        uploadedCount += 1;
        if (data.slots) latestSlots = data.slots;
      }

      if (uploadedCount > 0) {
        await loadDashboard();
        onSlotsUpdated(latestSlots);
        showNotice(
          "ok",
          targetSlotId
            ? `Updated ${slots[targetSlotId].label} and saved to R2.`
            : `Uploaded ${uploadedCount} ${uploadedCount === 1 ? "image" : "images"} to R2.`
        );
      }
    } catch {
      showNotice("err", "Upload failed due to a network error.");
    } finally {
      setBusySlotId(null);
      setUploadingLibrary(false);
    }
  }

  async function handleAssignMediaToSlot(slotId: SiteSlotId, mediaId: string) {
    setBusySlotId(slotId);
    try {
      const res = await authFetch(`/api/admin/slots/${slotId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not update image slot.");
        return;
      }
      if (data.slots) {
        setSlots(data.slots);
        onSlotsUpdated(data.slots);
      }
      if (data.media) setMedia(data.media);
      setPickerSlot(null);
      showNotice("ok", `Bound image to ${slots[slotId].label}.`);
    } catch {
      showNotice("err", "Failed to bind image.");
    } finally {
      setBusySlotId(null);
    }
  }

  async function handleResetSlot(slotId: SiteSlotId) {
    setBusySlotId(slotId);
    try {
      const res = await authFetch(`/api/admin/slots/${slotId}/reset`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not reset slot.");
        return;
      }
      if (data.slots) {
        setSlots(data.slots);
        onSlotsUpdated(data.slots);
      }
      if (data.media) setMedia(data.media);
      showNotice("ok", `Restored default image for ${slots[slotId].label}.`);
    } catch {
      showNotice("err", "Failed to reset slot.");
    } finally {
      setBusySlotId(null);
    }
  }

  function openSlotEditor(slot: ResolvedSiteSlot) {
    setEditingSlot(slot);
    setSlotEditAlt(slot.alt);
    setSlotEditPosition(slot.objectPosition || "center");
  }

  async function handleSaveSlotEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSlot) return;
    setSlotSaving(true);
    try {
      const res = await authFetch(`/api/admin/slots/${editingSlot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alt: slotEditAlt,
          objectPosition: slotEditPosition,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not save slot changes.");
        return;
      }
      if (data.slots) {
        setSlots(data.slots);
        onSlotsUpdated(data.slots);
      }
      if (data.media) setMedia(data.media);
      setEditingSlot(null);
      showNotice("ok", `Saved settings for ${editingSlot.label}.`);
    } catch {
      showNotice("err", "Failed to save slot details.");
    } finally {
      setSlotSaving(false);
    }
  }

  function openMediaEditor(asset: MediaAssetItem) {
    setEditingMedia(asset);
    setMediaEditTitle(asset.title);
    setMediaEditAlt(asset.alt);
    setMediaEditFile(null);
  }

  async function handleSaveMediaEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMedia) return;
    setMediaSaving(true);
    try {
      const fd = new FormData();
      fd.append("title", mediaEditTitle);
      fd.append("alt", mediaEditAlt);
      if (mediaEditFile) {
        fd.append("file", mediaEditFile);
      }
      const res = await authFetch(`/api/admin/media/${editingMedia.id}`, {
        method: "PATCH",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not update media asset.");
        return;
      }
      await loadDashboard();
      if (data.slots) {
        setSlots(data.slots);
        onSlotsUpdated(data.slots);
      }
      setEditingMedia(null);
      showNotice("ok", "Updated media asset in R2.");
    } catch {
      showNotice("err", "Failed to update media asset.");
    } finally {
      setMediaSaving(false);
    }
  }

  async function handleDeleteMedia(mediaId: string) {
    try {
      const res = await authFetch(`/api/admin/media/${mediaId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not delete media asset.");
        return;
      }
      setConfirmDeleteId(null);
      if (data.slots) {
        setSlots(data.slots);
        onSlotsUpdated(data.slots);
      }
      if (Array.isArray(data.media)) {
        setMedia(data.media);
      }
      showNotice("ok", "Deleted image from R2 storage.");
    } catch {
      showNotice("err", "Failed to delete media asset.");
    }
  }

  async function refreshRequests() {
    setRefreshingRequests(true);
    try {
      const res = await authFetch("/api/admin/requests");
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not refresh enquiries.");
        return;
      }
      if (Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
    } catch {
      showNotice("err", "Failed to load enquiries.");
    } finally {
      setRefreshingRequests(false);
    }
  }

  async function handleUpdateRequestStatus(requestId: string, status: RequestStatus) {
    setBusyRequestId(requestId);
    try {
      const res = await authFetch(`/api/admin/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not update enquiry status.");
        return;
      }
      if (Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
      showNotice("ok", `Marked enquiry as ${status}.`);
    } catch {
      showNotice("err", "Failed to update enquiry status.");
    } finally {
      setBusyRequestId(null);
    }
  }

  function openRequestEditor(item: ContactRequestItem) {
    setEditingRequest(item);
    setRequestStatusDraft(item.status);
    setRequestNoteDraft(item.adminNote);
  }

  async function handleSaveRequestEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRequest) return;
    setRequestSaving(true);
    try {
      const res = await authFetch(`/api/admin/requests/${editingRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: requestStatusDraft,
          adminNote: requestNoteDraft,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not save enquiry note.");
        return;
      }
      if (Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
      setEditingRequest(null);
      showNotice("ok", "Saved enquiry details.");
    } catch {
      showNotice("err", "Failed to save enquiry details.");
    } finally {
      setRequestSaving(false);
    }
  }

  async function handleDeleteRequest(requestId: string) {
    setBusyRequestId(requestId);
    try {
      const res = await authFetch(`/api/admin/requests/${requestId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not delete enquiry.");
        return;
      }
      setConfirmDeleteRequestId(null);
      if (Array.isArray(data.requests)) {
        setRequests(data.requests);
      }
      showNotice("ok", "Deleted enquiry.");
    } catch {
      showNotice("err", "Failed to delete enquiry.");
    } finally {
      setBusyRequestId(null);
    }
  }

  const slotList = useMemo(() => Object.values(slots), [slots]);

  const filteredMedia = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return media.filter((item) => {
      if (usageFilter === "used" && item.usedBySlots.length === 0) return false;
      if (usageFilter === "unused" && item.usedBySlots.length > 0) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.originalName.toLowerCase().includes(q) ||
        item.alt.toLowerCase().includes(q)
      );
    });
  }, [media, searchQuery, usageFilter]);

  const newRequestCount = useMemo(
    () => requests.filter((item) => item.status === "new").length,
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const q = requestSearch.trim().toLowerCase();
    return requests.filter((item) => {
      if (requestStatusFilter !== "all" && item.status !== requestStatusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.interest.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.adminNote.toLowerCase().includes(q)
      );
    });
  }, [requests, requestSearch, requestStatusFilter]);

  const storageLabel = storageInfo?.r2Configured
    ? `Cloudflare R2 · ${storageInfo.bucketName}`
    : `R2 Binding (${storageInfo?.bindingName || "NOVA_MEDIA_BUCKET"} · Local Mode)`;

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-wrap admin-topbar-inner">
          <div className="admin-brand">
            <a
              className="logo"
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onExitAdmin();
              }}
            >
              <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path
                  d="M33.5 6.5C20 7 9.5 13 7 26.5c-.7 3.8.2 6.5.2 6.5s2.7.9 6.5.2C27 30.7 33 20.2 33.5 6.5Z"
                  fill="#7FB93E"
                />
                <path
                  d="M8.5 31.5C13 22 20.5 14.5 30 9.5"
                  stroke="#164D39"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <span>
                <span className="word">nova</span>
                <span className="sub">admin panel</span>
              </span>
            </a>
            <span className="admin-r2-badge" title={storageLabel}>
              {storageLabel}
            </span>
          </div>

          <div className="admin-topbar-actions">
            {token && activeTab !== "requests" && (
              <button
                type="button"
                className="btn lime admin-btn-sm"
                onClick={() => setActiveTab("requests")}
              >
                Inquiries ({newRequestCount > 0 ? `${newRequestCount} new` : requests.length})
              </button>
            )}
            <button type="button" className="btn ghost admin-btn-sm" onClick={onExitAdmin}>
              ← View Live Site
            </button>
            {token && (
              <button
                type="button"
                className="btn admin-btn-sm"
                onClick={() => {
                  setToken(null);
                  setAuthError(null);
                }}
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="admin-main admin-wrap">
        {authLoading ? (
          <div className="admin-auth-card">
            <p className="eyebrow">Admin Access</p>
            <h1>Checking session…</h1>
          </div>
        ) : !token ? (
          <div className="admin-auth-card">
            <p className="eyebrow">{needsSetup ? "First-Run Setup" : "Admin Sign In"}</p>
            <h1>
              {needsSetup ? "Claim your admin password" : "Inquiries & site control"}
            </h1>
            <p className="admin-auth-sub">
              {needsSetup
                ? "Create an admin password to access client inquiries and protect uploads, edits, and deletions in Cloudflare R2. You can also override this anytime via ADMIN_PASSCODE in Secrets."
                : configuredViaEnv
                  ? "Enter the configured ADMIN_PASSCODE to review client inquiries and manage website imagery."
                  : "Enter your admin password to review client inquiries and manage website imagery."}
            </p>

            <form
              onSubmit={needsSetup ? handleSetupSubmit : handleLoginSubmit}
              className="admin-auth-form"
            >
              <div className="admin-field">
                <label htmlFor="adminPass">
                  {needsSetup ? "New Admin Password (min 8 characters)" : "Admin Password"}
                </label>
                <input
                  id="adminPass"
                  type="password"
                  autoComplete={needsSetup ? "new-password" : "current-password"}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter password"
                  required
                />
              </div>

              {needsSetup && (
                <div className="admin-field">
                  <label htmlFor="adminPassConfirm">Confirm Password</label>
                  <input
                    id="adminPassConfirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmInput}
                    onChange={(e) => setConfirmInput(e.target.value)}
                    placeholder="Repeat password"
                    required
                  />
                </div>
              )}

              {authError && (
                <p className="admin-error-box" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="btn admin-full-btn"
                disabled={authSubmitting}
              >
                {authSubmitting
                  ? "Verifying…"
                  : needsSetup
                    ? "Save Password & Open Admin Panel"
                    : "Sign In to Admin Panel"}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="admin-hero-bar">
              <div>
                <p className="eyebrow">Admin Workspace</p>
                <h1>
                  {activeTab === "requests" ? "Client Inquiries" : "Site Images & R2 Library"}
                </h1>
                <p className="admin-lead">
                  {activeTab === "requests"
                    ? "Review incoming consultation requests from the website, update follow-up status, and reply directly to clients."
                    : "Upload, organize, edit, or replace any photograph on Nova Advisory Partners. Changes publish immediately to the live website."}
                </p>
              </div>

              <div className="admin-tabs" role="tablist" aria-label="Admin sections">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "requests"}
                  className={`admin-tab ${activeTab === "requests" ? "active" : ""}`}
                  onClick={() => setActiveTab("requests")}
                >
                  Inquiries ({requests.length}
                  {newRequestCount > 0 ? ` · ${newRequestCount} new` : ""})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "slots"}
                  className={`admin-tab ${activeTab === "slots" ? "active" : ""}`}
                  onClick={() => setActiveTab("slots")}
                >
                  Site Image Slots ({slotList.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "library"}
                  className={`admin-tab ${activeTab === "library" ? "active" : ""}`}
                  onClick={() => setActiveTab("library")}
                >
                  R2 Media Library ({media.length})
                </button>
              </div>
            </div>

            <div className="admin-summary-strip" aria-label="Quick navigation overview">
              <button
                type="button"
                className={`admin-summary-card ${newRequestCount > 0 ? "has-unread" : ""} ${activeTab === "requests" && requestStatusFilter === "new" ? "selected" : ""}`}
                onClick={() => {
                  setActiveTab("requests");
                  setRequestStatusFilter("new");
                }}
              >
                <span className="admin-summary-label">New Inquiries</span>
                <strong className="admin-summary-value">{newRequestCount}</strong>
                <span className="admin-summary-hint">
                  {newRequestCount > 0 ? "Needs review" : "All caught up"}
                </span>
              </button>
              <button
                type="button"
                className={`admin-summary-card ${activeTab === "requests" && requestStatusFilter === "all" ? "selected" : ""}`}
                onClick={() => {
                  setActiveTab("requests");
                  setRequestStatusFilter("all");
                }}
              >
                <span className="admin-summary-label">All Inquiries</span>
                <strong className="admin-summary-value">{requests.length}</strong>
                <span className="admin-summary-hint">Open full inbox</span>
              </button>
              <button
                type="button"
                className={`admin-summary-card ${activeTab === "slots" ? "selected" : ""}`}
                onClick={() => setActiveTab("slots")}
              >
                <span className="admin-summary-label">Site Image Slots</span>
                <strong className="admin-summary-value">
                  {slotList.filter((s) => s.isCustom).length}/{slotList.length}
                </strong>
                <span className="admin-summary-hint">Custom R2 placements</span>
              </button>
              <button
                type="button"
                className={`admin-summary-card ${activeTab === "library" ? "selected" : ""}`}
                onClick={() => setActiveTab("library")}
              >
                <span className="admin-summary-label">R2 Media Library</span>
                <strong className="admin-summary-value">{media.length}</strong>
                <span className="admin-summary-hint">Stored assets</span>
              </button>
            </div>

            {!storageInfo?.r2Configured && (
              <div className="admin-info-banner">
                <strong>R2 Binding Notice:</strong> Running with local R2 bucket storage because{" "}
                <code>R2_ACCOUNT_ID</code>, <code>R2_ACCESS_KEY_ID</code>,{" "}
                <code>R2_SECRET_ACCESS_KEY</code>, and <code>R2_BUCKET_NAME</code> are not yet
                configured in environment Secrets. Add them anytime to store directly in live
                Cloudflare R2.
              </div>
            )}

            {notice && (
              <div
                className={`admin-toast ${notice.kind === "err" ? "err" : "ok"}`}
                role="status"
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  className="admin-toast-close"
                  onClick={() => setNotice(null)}
                  aria-label="Dismiss message"
                >
                  ×
                </button>
              </div>
            )}

            {activeTab === "slots" ? (
              <section className="admin-slots-grid" aria-label="Website image slots">
                {slotList.map((slot) => {
                  const isBusy = busySlotId === slot.id;
                  const isDragOver = dragTarget === `slot-${slot.id}`;
                  return (
                    <article
                      key={slot.id}
                      className={`admin-slot-card ${isDragOver ? "drag-over" : ""}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragTarget(`slot-${slot.id}`);
                      }}
                      onDragLeave={() => setDragTarget(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragTarget(null);
                        if (e.dataTransfer.files?.length) {
                          uploadFilesToR2([e.dataTransfer.files[0]], slot.id);
                        }
                      }}
                    >
                      <div className="admin-slot-preview">
                        <img
                          src={safeImageSrc(slot.url, slot.defaultUrl)}
                          alt={slot.alt}
                          style={{ objectPosition: slot.objectPosition }}
                        />
                        <span className={`admin-pill ${slot.isCustom ? "custom" : ""}`}>
                          {slot.isCustom ? "Custom R2" : "Default"}
                        </span>
                        {isBusy && (
                          <div className="admin-busy-overlay">Updating…</div>
                        )}
                      </div>

                      <div className="admin-slot-body">
                        <div className="admin-slot-meta">
                          <span className="admin-section-tag">{slot.section}</span>
                          <span className="admin-aspect-hint">{slot.recommendedAspect}</span>
                        </div>
                        <h2>{slot.label}</h2>
                        <p className="admin-slot-desc">{slot.description}</p>
                        <p className="admin-slot-alt">
                          <strong>Alt:</strong> {slot.alt}
                        </p>

                        <input
                          ref={(el) => {
                            slotFileInputsRef.current[slot.id] = el;
                          }}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                          className="admin-sr-input"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              uploadFilesToR2([e.target.files[0]], slot.id);
                              e.target.value = "";
                            }
                          }}
                        />

                        <div className="admin-slot-actions">
                          <button
                            type="button"
                            className="btn admin-btn-sm"
                            disabled={isBusy}
                            onClick={() => slotFileInputsRef.current[slot.id]?.click()}
                          >
                            Upload & Replace
                          </button>
                          <button
                            type="button"
                            className="btn ghost admin-btn-sm"
                            disabled={isBusy}
                            onClick={() => setPickerSlot(slot)}
                          >
                            Choose from R2
                          </button>
                          <button
                            type="button"
                            className="btn ghost admin-btn-sm"
                            disabled={isBusy}
                            onClick={() => openSlotEditor(slot)}
                          >
                            Edit
                          </button>
                          {slot.isCustom && (
                            <button
                              type="button"
                              className="admin-link-danger"
                              disabled={isBusy}
                              onClick={() => handleResetSlot(slot.id)}
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : activeTab === "library" ? (
              <section aria-label="Cloudflare R2 media library">
                <div
                  className={`admin-dropzone ${dragTarget === "library" ? "drag-over" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragTarget("library");
                  }}
                  onDragLeave={() => setDragTarget(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragTarget(null);
                    if (e.dataTransfer.files?.length) {
                      uploadFilesToR2(e.dataTransfer.files);
                    }
                  }}
                >
                  <input
                    ref={libraryFileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    className="admin-sr-input"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        uploadFilesToR2(e.target.files);
                        e.target.value = "";
                      }
                    }}
                  />
                  <div>
                    <strong>
                      {uploadingLibrary
                        ? "Uploading to R2…"
                        : "Drag & drop images here to upload to Cloudflare R2"}
                    </strong>
                    <p>Supports JPG, PNG, WebP, AVIF, and GIF up to 10 MB per file.</p>
                  </div>
                  <button
                    type="button"
                    className="btn admin-btn-sm"
                    disabled={uploadingLibrary}
                    onClick={() => libraryFileInputRef.current?.click()}
                  >
                    {uploadingLibrary ? "Uploading…" : "Select Images"}
                  </button>
                </div>

                <div className="admin-library-toolbar">
                  <input
                    type="search"
                    className="admin-search"
                    placeholder="Search by title, filename, or alt text…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <div className="admin-filter-group">
                    {(["all", "used", "unused"] as const).map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        className={`admin-filter-btn ${usageFilter === filter ? "active" : ""}`}
                        onClick={() => setUsageFilter(filter)}
                      >
                        {filter === "all"
                          ? "All"
                          : filter === "used"
                            ? "In Use"
                            : "Unused"}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredMedia.length === 0 ? (
                  <div className="admin-empty-state">
                    <h2>No matching images in R2 yet</h2>
                    <p>
                      Upload an image above or directly onto any Site Image Slot to add it to
                      your Cloudflare R2 library.
                    </p>
                  </div>
                ) : (
                  <div className="admin-media-grid">
                    {filteredMedia.map((item) => (
                      <article key={item.id} className="admin-media-card">
                        <div className="admin-media-thumb">
                          <img
                            src={safeImageSrc(item.url, "/assets/hero-meeting.jpg")}
                            alt={item.alt || item.title}
                          />
                        </div>
                        <div className="admin-media-body">
                          <h3>{item.title}</h3>
                          <p className="admin-media-meta">
                            {formatBytes(item.size)} · {item.mimeType.replace("image/", "").toUpperCase()} ·{" "}
                            {formatDate(item.createdAt)}
                          </p>
                          <div className="admin-media-badges">
                            {item.usedBySlots.length > 0 ? (
                              item.usedBySlots.map((sid) => (
                                <span key={sid} className="admin-slot-badge">
                                  Used in {slots[sid]?.section || sid}
                                </span>
                              ))
                            ) : (
                              <span className="admin-slot-badge muted">Unassigned</span>
                            )}
                          </div>

                          <div className="admin-media-assign">
                            <label htmlFor={`assign-${item.id}`} className="admin-sr-only">
                              Assign to slot
                            </label>
                            <select
                              id={`assign-${item.id}`}
                              value=""
                              onChange={(e) => {
                                const targetSlot = e.target.value as SiteSlotId;
                                if (targetSlot) {
                                  handleAssignMediaToSlot(targetSlot, item.id);
                                }
                              }}
                            >
                              <option value="">Bind to site slot…</option>
                              {slotList.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="admin-media-actions">
                            <button
                              type="button"
                              className="btn ghost admin-btn-sm"
                              onClick={() => openMediaEditor(item)}
                            >
                              Edit
                            </button>
                            {confirmDeleteId === item.id ? (
                              <div className="admin-confirm-row">
                                <button
                                  type="button"
                                  className="admin-btn-danger"
                                  onClick={() => handleDeleteMedia(item.id)}
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  className="admin-link-muted"
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="admin-link-danger"
                                onClick={() => setConfirmDeleteId(item.id)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ) : activeTab === "requests" ? (
              <section aria-label="Incoming client inquiries">
                <div className="admin-library-toolbar">
                  <input
                    type="search"
                    className="admin-search"
                    placeholder="Search by sender, email, topic, or message…"
                    value={requestSearch}
                    onChange={(e) => setRequestSearch(e.target.value)}
                  />
                  <div className="admin-requests-controls">
                    <div className="admin-filter-group">
                      {(["all", "new", "reviewed", "archived"] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          className={`admin-filter-btn ${requestStatusFilter === status ? "active" : ""}`}
                          onClick={() => setRequestStatusFilter(status)}
                        >
                          {status === "all"
                            ? "All"
                            : status === "new"
                              ? `New (${newRequestCount})`
                              : status === "reviewed"
                                ? "Reviewed"
                                : "Archived"}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn ghost admin-btn-sm"
                      disabled={refreshingRequests}
                      onClick={refreshRequests}
                    >
                      {refreshingRequests ? "Refreshing…" : "Refresh"}
                    </button>
                  </div>
                </div>

                {filteredRequests.length === 0 ? (
                  <div className="admin-empty-state">
                    <h2>
                      {requests.length === 0
                        ? "No inquiries received yet"
                        : "No matching inquiries"}
                    </h2>
                    <p>
                      {requests.length === 0
                        ? "Consultation messages submitted from the website contact form will appear right here."
                        : "Try clearing your search term or switching the status filter."}
                    </p>
                  </div>
                ) : (
                  <div className="admin-requests-list">
                    {filteredRequests.map((item) => {
                      const isBusy = busyRequestId === item.id;
                      const replySubject = `Re: Consultation inquiry${item.interest ? ` — ${item.interest}` : ""}`;
                      const replyHref = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(replySubject)}`;
                      return (
                        <article
                          key={item.id}
                          className={`admin-request-card ${item.status === "new" ? "is-new" : ""}`}
                        >
                          <div className="admin-request-head">
                            <div>
                              <div className="admin-request-title-row">
                                <h2>{item.name}</h2>
                                <span className={`admin-request-status status-${item.status}`}>
                                  {item.status === "new"
                                    ? "New"
                                    : item.status === "reviewed"
                                      ? "Reviewed"
                                      : "Archived"}
                                </span>
                              </div>
                              <div className="admin-request-meta">
                                <a href={replyHref} className="admin-request-email">
                                  {item.email}
                                </a>
                                <span aria-hidden="true">·</span>
                                <span>{item.interest || "General inquiry"}</span>
                                <span aria-hidden="true">·</span>
                                <span>Page: {item.sourcePage}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatDateTime(item.createdAt)}</span>
                              </div>
                            </div>

                            <div className="admin-request-status-picker">
                              <label htmlFor={`req-status-${item.id}`} className="admin-sr-only">
                                Status for {item.name}
                              </label>
                              <select
                                id={`req-status-${item.id}`}
                                value={item.status}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleUpdateRequestStatus(
                                    item.id,
                                    e.target.value as RequestStatus
                                  )
                                }
                              >
                                <option value="new">New</option>
                                <option value="reviewed">Reviewed</option>
                                <option value="archived">Archived</option>
                              </select>
                            </div>
                          </div>

                          <p className="admin-request-message">{item.message}</p>

                          {item.adminNote && (
                            <p className="admin-request-note">
                              <strong>Admin Note:</strong> {item.adminNote}
                            </p>
                          )}

                          <div className="admin-request-actions">
                            <a href={replyHref} className="btn admin-btn-sm">
                              Reply via Email
                            </a>
                            {item.status === "new" ? (
                              <button
                                type="button"
                                className="btn ghost admin-btn-sm"
                                disabled={isBusy}
                                onClick={() => handleUpdateRequestStatus(item.id, "reviewed")}
                              >
                                Mark Reviewed
                              </button>
                            ) : item.status === "reviewed" ? (
                              <button
                                type="button"
                                className="btn ghost admin-btn-sm"
                                disabled={isBusy}
                                onClick={() => handleUpdateRequestStatus(item.id, "archived")}
                              >
                                Archive
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn ghost admin-btn-sm"
                                disabled={isBusy}
                                onClick={() => handleUpdateRequestStatus(item.id, "new")}
                              >
                                Reopen
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn ghost admin-btn-sm"
                              disabled={isBusy}
                              onClick={() => openRequestEditor(item)}
                            >
                              {item.adminNote ? "Edit Note" : "Add Note"}
                            </button>

                            <div className="admin-request-delete-slot">
                              {confirmDeleteRequestId === item.id ? (
                                <div className="admin-confirm-row">
                                  <button
                                    type="button"
                                    className="admin-btn-danger"
                                    disabled={isBusy}
                                    onClick={() => handleDeleteRequest(item.id)}
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    className="admin-link-muted"
                                    onClick={() => setConfirmDeleteRequestId(null)}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  className="admin-link-danger"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteRequestId(item.id)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            ) : null}
          </>
        )}
      </main>

      {/* Edit Slot Modal */}
      {editingSlot && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editSlotTitle"
        >
          <div className="admin-modal">
            <div className="admin-modal-head">
              <h2 id="editSlotTitle">Edit {editingSlot.label}</h2>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setEditingSlot(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSaveSlotEdit}>
              <div className="admin-field">
                <label htmlFor="slotAltInput">Alt Text (Accessibility & SEO)</label>
                <textarea
                  id="slotAltInput"
                  rows={3}
                  value={slotEditAlt}
                  onChange={(e) => setSlotEditAlt(e.target.value)}
                  maxLength={280}
                  required
                />
              </div>
              <div className="admin-field">
                <label htmlFor="slotPosSelect">Focal Point (Crop Position)</label>
                <select
                  id="slotPosSelect"
                  value={slotEditPosition}
                  onChange={(e) => setSlotEditPosition(e.target.value)}
                >
                  {OBJECT_POSITION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn ghost admin-btn-sm"
                  onClick={() => setEditingSlot(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn admin-btn-sm" disabled={slotSaving}>
                  {slotSaving ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Choose from R2 Library Modal */}
      {pickerSlot && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pickerTitle"
        >
          <div className="admin-modal admin-modal-wide">
            <div className="admin-modal-head">
              <h2 id="pickerTitle">Choose R2 Image for {pickerSlot.label}</h2>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setPickerSlot(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>
            {media.length === 0 ? (
              <div className="admin-empty-state">
                <p>No images in your R2 library yet. Upload one directly on the slot or in the R2 Media Library tab.</p>
              </div>
            ) : (
              <div className="admin-picker-grid">
                {media.map((item) => {
                  const isActive = pickerSlot.mediaId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`admin-picker-item ${isActive ? "active" : ""}`}
                      onClick={() => handleAssignMediaToSlot(pickerSlot.id, item.id)}
                    >
                      <img
                        src={safeImageSrc(item.url, pickerSlot.defaultUrl)}
                        alt={item.alt || item.title}
                      />
                      <span>{item.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Media Asset Modal */}
      {editingMedia && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editMediaTitle"
        >
          <div className="admin-modal">
            <div className="admin-modal-head">
              <h2 id="editMediaTitle">Edit Media Asset</h2>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setEditingMedia(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSaveMediaEdit}>
              <div className="admin-field">
                <label htmlFor="mediaTitleInput">Title</label>
                <input
                  id="mediaTitleInput"
                  type="text"
                  value={mediaEditTitle}
                  onChange={(e) => setMediaEditTitle(e.target.value)}
                  maxLength={120}
                  required
                />
              </div>
              <div className="admin-field">
                <label htmlFor="mediaAltInput">Default Alt Text</label>
                <textarea
                  id="mediaAltInput"
                  rows={3}
                  value={mediaEditAlt}
                  onChange={(e) => setMediaEditAlt(e.target.value)}
                  maxLength={280}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="mediaReplaceFile">Replace Image File in R2 (Optional)</label>
                <input
                  id="mediaReplaceFile"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  onChange={(e) => setMediaEditFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn ghost admin-btn-sm"
                  onClick={() => setEditingMedia(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn admin-btn-sm" disabled={mediaSaving}>
                  {mediaSaving ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Enquiry Note Modal */}
      {editingRequest && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editRequestTitle"
        >
          <div className="admin-modal">
            <div className="admin-modal-head">
              <h2 id="editRequestTitle">Enquiry from {editingRequest.name}</h2>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => setEditingRequest(null)}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSaveRequestEdit}>
              <div className="admin-field">
                <label htmlFor="reqModalStatus">Status</label>
                <select
                  id="reqModalStatus"
                  value={requestStatusDraft}
                  onChange={(e) => setRequestStatusDraft(e.target.value as RequestStatus)}
                >
                  <option value="new">New</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="admin-field">
                <label htmlFor="reqModalNote">Internal Admin Note</label>
                <textarea
                  id="reqModalNote"
                  rows={4}
                  value={requestNoteDraft}
                  onChange={(e) => setRequestNoteDraft(e.target.value)}
                  maxLength={1000}
                  placeholder="Record follow-up actions, assigned partner, or call notes…"
                />
              </div>
              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn ghost admin-btn-sm"
                  onClick={() => setEditingRequest(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn admin-btn-sm" disabled={requestSaving}>
                  {requestSaving ? "Saving…" : "Save Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
