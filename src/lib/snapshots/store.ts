import type { ReportPayload } from "@/lib/analytics/engine";
import { migrateRetroAnswers } from "@/lib/ceremony/answers";
import { migrateSprintContext } from "@/lib/ceremony/context";
import { migrateDailyDiscussed } from "@/lib/ceremony/daily-state";
import { migratePlanningTarget } from "@/lib/ceremony/planning-state";
import { migrateHypothesisSource } from "@/lib/loop/store";
import { systemMetricsFromReport } from "@/lib/snapshots/metrics";
import type { SprintSnapshot } from "@/lib/snapshots/types";
import {
  getWorkspaceStorage,
  notifyWorkspaceMutation,
} from "@/lib/workspace/storage-mode";

const KEY = "riteflow.snapshots.v1";
const DELETED_KEY = "riteflow.snapshots.deleted.v1";
const EVENT = "riteflow-snapshots";

let cache: SprintSnapshot[] | null = null;
let cacheStorage: Storage | null = null;

function readAll(): SprintSnapshot[] {
  const storage = getWorkspaceStorage();
  if (!storage) return [];
  if (cache && cacheStorage === storage) return cache;
  cacheStorage = storage;
  try {
    const raw = storage.getItem(KEY);
    if (!raw) {
      cache = [];
      return cache;
    }
    const parsed = JSON.parse(raw) as SprintSnapshot[];
    cache = Array.isArray(parsed)
      ? [...parsed].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      : [];
    return cache;
  } catch {
    cache = [];
    return cache;
  }
}

function writeAll(items: SprintSnapshot[], emitSync = true) {
  const storage = getWorkspaceStorage();
  cache = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  cacheStorage = storage;
  try {
    storage?.setItem(KEY, JSON.stringify(cache));
  } catch {
    cacheStorage = null;
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENT));
  }
  if (emitSync) notifyWorkspaceMutation();
}

export function listDeletedSnapshotIds(): string[] {
  const storage = getWorkspaceStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(DELETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function replaceDeletedSnapshotIds(ids: string[]) {
  const storage = getWorkspaceStorage();
  if (!storage) return;
  storage.setItem(DELETED_KEY, JSON.stringify([...new Set(ids)].slice(-120)));
}

export function invalidateSnapshotsCache() {
  cache = null;
  cacheStorage = null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENT));
  }
}

export function subscribeSnapshots(onStoreChange: () => void) {
  const invalidate = () => {
    cache = null;
    cacheStorage = null;
    onStoreChange();
  };
  window.addEventListener("storage", invalidate);
  window.addEventListener(EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", invalidate);
    window.removeEventListener(EVENT, onStoreChange);
  };
}

export function listSnapshots(): SprintSnapshot[] {
  return readAll();
}

export function replaceSnapshots(items: SprintSnapshot[], emitSync = false) {
  writeAll(items.slice(0, 40), emitSync);
}

export function getSnapshot(id: string): SprintSnapshot | null {
  return readAll().find((item) => item.id === id) ?? null;
}

const MILESTONE_DATE_RE =
  /^(\d{2})-(\d{2})-(\d{4})\s*-\s*(\d{2})-(\d{2})-(\d{4})$/;

export function formatMilestoneLabel(raw: string, compact = false): string {
  const trimmed = raw.trim().replace(/^sprint-/i, "").replace(/\.(csv|pdf)$/i, "");
  const match = trimmed.match(MILESTONE_DATE_RE);
  if (!match) return trimmed;
  const [, d1, m1, y1, d2, m2, y2] = match;
  if (compact) return `${d1}/${m1} - ${d2}/${m2}`;
  return y1 === y2
    ? `${d1}/${m1} - ${d2}/${m2}/${y2}`
    : `${d1}/${m1}/${y1} - ${d2}/${m2}/${y2}`;
}

export function defaultSnapshotLabel(report: ReportPayload): string {
  const latestMilestone = report.milestones[0]?.milestone;
  if (latestMilestone) {
    const base = formatMilestoneLabel(latestMilestone);
    const extra = report.milestones.length - 1;
    return extra > 0 ? `${base} (+${extra})` : base;
  }
  const firstFile = report.sourceFiles[0];
  return firstFile ? formatMilestoneLabel(firstFile) : "Sprint snapshot";
}

export function buildSnapshotFromReport(
  report: ReportPayload,
  label?: string,
  id = `draft:${report.generatedAt}`,
): SprintSnapshot {
  return {
    id,
    createdAt: report.generatedAt,
    label: label?.trim() || defaultSnapshotLabel(report),
    sourceFiles: report.sourceFiles,
    metrics: systemMetricsFromReport(report),
    payload: report,
  };
}

export function saveSnapshotFromReport(report: ReportPayload, label?: string): SprintSnapshot {
  const snapshot: SprintSnapshot = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    label: label?.trim() || defaultSnapshotLabel(report),
    sourceFiles: report.sourceFiles,
    metrics: systemMetricsFromReport(report),
    payload: report,
  };
  const draftId = `draft:${report.generatedAt}`;
  migrateRetroAnswers(draftId, snapshot.id);
  migrateSprintContext(draftId, snapshot.id);
  migrateDailyDiscussed(draftId, snapshot.id);
  migratePlanningTarget(draftId, snapshot.id);
  migrateHypothesisSource(draftId, snapshot.id);
  const next = [snapshot, ...readAll().filter((item) => item.id !== snapshot.id)];
  writeAll(next.slice(0, 40), true);
  return snapshot;
}

export function deleteSnapshot(id: string) {
  replaceDeletedSnapshotIds([...listDeletedSnapshotIds(), id]);
  writeAll(
    readAll().filter((item) => item.id !== id),
    true,
  );
}

export function latestSnapshot(): SprintSnapshot | null {
  return listSnapshots()[0] ?? null;
}
