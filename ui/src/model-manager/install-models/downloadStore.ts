import { cancelDownload } from "../../Api";
import { api } from "../../utils/comfyapp";
import { maskSecrets } from "../../utils/maskSecrets";

/**
 * App-level store for model downloads.
 *
 * The download state used to live inside the install panel (now
 * InstallModelsPanelContent), which meant it was
 * created and torn down with that panel: closing the panel dropped the progress
 * listeners and the state, even though the backend worker kept downloading. You
 * then had to reopen the panel and navigate back to the model to see anything -
 * and the cancel button was unreachable entirely.
 *
 * Same shape as previewImageStore for the same reason: capture has to start
 * from an ALWAYS-mounted component (App.tsx), never from a panel.
 */

export interface DownloadEntry {
  /** Full target path, as reported by the backend. Needed to cancel. */
  savePath: string;
  /** Just the file name - what the cards match against. */
  fileName: string;
  progress: number;
  /** Bytes per second (smoothed by the backend). */
  speed?: number;
  downloaded?: number;
  total?: number;
  /** Seconds remaining, derived from speed + bytes left. */
  eta?: number;
}

export interface DownloadError {
  message: string;
  /** Bumped per error so a consumer can react to repeats of the same text. */
  tick: number;
}

interface DownloadState {
  /** Downloads the backend is actively reporting progress for. */
  active: DownloadEntry[];
  /**
   * Files we've asked the backend to download that haven't shown up in a
   * progress queue yet (it may still be resolving the URL). Keeps the UI from
   * looking idle in that gap.
   */
  pending: string[];
  lastError: DownloadError | null;
}

const EMPTY: DownloadState = { active: [], pending: [], lastError: null };

let state: DownloadState = EMPTY;
const listeners = new Set<() => void>();
let started = false;
let errorTick = 0;

// Websocket events alone are not enough: RunPod's proxy drops the socket, and
// events sent meanwhile are gone. A lost "queue empty" left the row at 87 %
// forever. After this much silence the state is re-read over HTTP.
const SILENCE_MS = 10_000;
const MARK_GRACE_MS = 5_000;
let lastSignOfLife = 0;
let lastMarked = 0;

/**
 * File names that have appeared in a progress queue at least once, so we can
 * tell "finished" (was there, now gone) from "not started yet".
 */
const seen = new Set<string>();

const basename = (p: string) => p.replace(/^.*[\\/]/, "");

function setState(patch: Partial<DownloadState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function getDownloadSnapshot(): DownloadState {
  return state;
}

export function subscribeDownloads(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

interface ProgressPayload {
  save_path: string;
  progress: number;
  speed?: number;
  downloaded?: number;
  total?: number;
}

function toEntry(p: ProgressPayload): DownloadEntry {
  const eta =
    p.total && p.speed && p.speed > 0
      ? (p.total - (p.downloaded ?? 0)) / p.speed
      : undefined;
  return {
    savePath: p.save_path,
    fileName: basename(p.save_path),
    progress: p.progress,
    speed: p.speed,
    downloaded: p.downloaded,
    total: p.total,
    eta,
  };
}

function applyQueue(queue: ProgressPayload[]) {
  // The worker emits an empty queue once it has drained every task, so
  // nothing is downloading anymore - drop all optimistic markers. This also
  // covers a download whose file the backend renamed via Content-Disposition
  // (its basename never matched, so the pruning below couldn't catch it),
  // which would otherwise leave a stuck overlay.
  if (queue.length === 0) {
    seen.clear();
    setState({ active: [], pending: [] });
    return;
  }

  // The backend reports the running download plus every queued task, and the
  // same target can legitimately appear twice (queueing the same file twice,
  // e.g. a double click on install). Collapse by target path so the UI shows
  // one row per file - duplicates would also collide as React keys.
  const seenPaths = new Set<string>();
  const active = queue
    .map(toEntry)
    .filter((entry) => {
      if (seenPaths.has(entry.savePath)) return false;
      seenPaths.add(entry.savePath);
      return true;
    });
  const activeNames = new Set(active.map((a) => a.fileName));
  activeNames.forEach((n) => seen.add(n));

  // Keep only markers that are either still running, or haven't appeared yet.
  setState({
    active,
    pending: state.pending.filter(
      (name) => activeNames.has(name) || !seen.has(name),
    ),
  });
}

/** Re-reads the download queue over HTTP (start, reconnect, long silence). */
export async function syncDownloads(): Promise<void> {
  if (!api?.fetchApi) return;
  try {
    const resp = await api.fetchApi("/model_manager/download_status");
    if (!resp.ok) return;
    const queue = await resp.json();
    if (!Array.isArray(queue)) return;
    // An install request may still be on its way to the backend.
    if (!queue.length && Date.now() - lastMarked < MARK_GRACE_MS) return;
    lastSignOfLife = Date.now();
    applyQueue(queue);
  } catch (e) {
    // offline - the next round retries
  }
}

/**
 * Subscribe to the backend's download events. Idempotent, so it is safe under
 * React StrictMode and repeated calls. Call once from App.tsx.
 */
export function startDownloadTracking(): void {
  if (started || !api?.addEventListener) return;
  started = true;

  api.addEventListener("download_progress", (e: { detail: ProgressPayload[] }) => {
    lastSignOfLife = Date.now();
    applyQueue(e.detail ?? []);
  });
  if (api.fetchApi) {
    void syncDownloads(); // page reloaded during a download
    api.addEventListener("reconnected", () => void syncDownloads());
    setInterval(() => {
      if (hasActivity() && Date.now() - lastSignOfLife > SILENCE_MS) {
        void syncDownloads();
      }
    }, SILENCE_MS);
  }

  api.addEventListener("download_error", (e: { detail: string }) => {
    errorTick += 1;
    // A download that fails before it ever entered a progress queue (e.g. a
    // gated model without an API key errors immediately) leaves its optimistic
    // marker behind, so clear those. Running downloads keep their own live
    // entries in `active`, which is deliberately left untouched.
    setState({
      pending: [],
      // The backend echoes the download URL, which carries the Civitai API
      // key as ?token=... - never show that in a toast.
      lastError: { message: maskSecrets(String(e.detail)), tick: errorTick },
    });
  });
}

/** Mark a file as requested, before the backend reports any progress for it. */
export function markDownloadStarted(fileName: string): void {
  lastMarked = lastSignOfLife = Date.now();
  seen.delete(fileName);
  if (state.pending.includes(fileName)) return;
  setState({ pending: [...state.pending, fileName] });
}

/** Undo markDownloadStarted when the request never reached the backend. */
export function clearDownloadPending(fileName: string): void {
  if (!state.pending.includes(fileName)) return;
  setState({ pending: state.pending.filter((n) => n !== fileName) });
}

/** Ask the backend to abort a running download. */
export function requestCancel(savePath: string): void {
  // The re-read clears a row whose download was already over.
  Promise.resolve(cancelDownload(savePath))
    .catch(() => {})
    .then(() => {
      if (api?.fetchApi) setTimeout(syncDownloads, 1500);
    });
}

/** True while anything is downloading or waiting to start. */
export function hasActivity(s: DownloadState = state): boolean {
  return s.active.length > 0 || s.pending.length > 0;
}

/** Combined progress across all running downloads, 0-100. */
export function overallProgress(s: DownloadState = state): number {
  if (!s.active.length) return 0;
  const withTotals = s.active.filter((a) => a.total);
  // Weight by size when the backend told us the sizes, else plain average.
  if (withTotals.length === s.active.length) {
    const total = withTotals.reduce((n, a) => n + (a.total ?? 0), 0);
    if (total > 0) {
      const done = withTotals.reduce((n, a) => n + (a.downloaded ?? 0), 0);
      return (done / total) * 100;
    }
  }
  return s.active.reduce((n, a) => n + a.progress, 0) / s.active.length;
}

/** What a card/row needs to render for one file, or undefined if it's idle. */
export function statForFile(
  fileName: string | undefined,
  s: DownloadState = state,
): DownloadEntry | undefined {
  if (!fileName) return undefined;
  return s.active.find((a) => a.fileName === fileName);
}

/** Test seam: drop all state and listeners. */
export function __resetDownloadStore(): void {
  state = EMPTY;
  seen.clear();
  errorTick = 0;
  lastSignOfLife = lastMarked = 0;
  listeners.clear();
  started = false;
}
