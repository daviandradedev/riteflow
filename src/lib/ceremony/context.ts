import { createWorkspaceStore } from "@/lib/workspace/create-store";
import {
  SPRINT_CONTEXT_CATEGORIES,
  type SprintContextCategory,
  type SprintContextMap,
  type SprintContextNote,
} from "@/lib/workspace/types";

const VALID_CATEGORIES = new Set<string>(SPRINT_CONTEXT_CATEGORIES);
const EMPTY_MAP: SprintContextMap = {};
const EMPTY_LIST: SprintContextNote[] = [];
const MAX_NOTES_PER_SPRINT = 30;

function sanitizeNote(value: unknown): SprintContextNote | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const summary = typeof row.summary === "string" ? row.summary.trim() : "";
  if (typeof row.id !== "string" || !row.id || !summary || typeof row.createdAt !== "string") {
    return null;
  }
  const category =
    typeof row.category === "string" && VALID_CATEGORIES.has(row.category)
      ? (row.category as SprintContextCategory)
      : "other";
  return { id: row.id, category, summary, createdAt: row.createdAt };
}

function parseContextMap(raw: unknown): SprintContextMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return EMPTY_MAP;
  const next: SprintContextMap = {};
  for (const [snapId, list] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const valid = list
      .map(sanitizeNote)
      .filter((item): item is SprintContextNote => item !== null);
    if (valid.length > 0) next[snapId] = valid;
  }
  return next;
}

const store = createWorkspaceStore<SprintContextMap>({
  key: "riteflow.sprint-context.v1",
  event: "riteflow-sprint-context",
  empty: EMPTY_MAP,
  parse: parseContextMap,
});

export const invalidateSprintContextCache = store.invalidate;
export const subscribeSprintContext = store.subscribe;
export const listSprintContext = store.read;

export function replaceSprintContext(map: SprintContextMap, emitSync = false) {
  store.write(map, emitSync);
}

export function getSprintContext(snapshotId: string): SprintContextNote[] {
  return store.read()[snapshotId] ?? EMPTY_LIST;
}

export function addSprintContext(
  snapshotId: string,
  input: { category: SprintContextCategory; summary: string },
): SprintContextNote | null {
  const summary = input.summary.trim();
  if (!summary) return null;
  const note: SprintContextNote = {
    id: crypto.randomUUID(),
    category: input.category,
    summary,
    createdAt: new Date().toISOString(),
  };
  const all = { ...store.read() };
  all[snapshotId] = [note, ...(all[snapshotId] ?? [])].slice(0, MAX_NOTES_PER_SPRINT);
  store.write(all, true);
  return note;
}

export function removeSprintContext(snapshotId: string, noteId: string) {
  const all = { ...store.read() };
  const remaining = (all[snapshotId] ?? []).filter((item) => item.id !== noteId);
  if (remaining.length > 0) all[snapshotId] = remaining;
  else delete all[snapshotId];
  store.write(all, true);
}

export function migrateSprintContext(fromSnapshotId: string, toSnapshotId: string) {
  if (fromSnapshotId === toSnapshotId) return;
  const all = { ...store.read() };
  const source = all[fromSnapshotId];
  if (!source?.length) return;
  const existing = all[toSnapshotId] ?? [];
  const seen = new Set(existing.map((item) => item.id));
  all[toSnapshotId] = [...existing, ...source.filter((item) => !seen.has(item.id))].slice(
    0,
    MAX_NOTES_PER_SPRINT,
  );
  delete all[fromSnapshotId];
  store.write(all, false);
}
