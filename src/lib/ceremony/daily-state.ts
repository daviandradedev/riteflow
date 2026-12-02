import { createWorkspaceStore } from "@/lib/workspace/create-store";
import type { DailyDiscussedMap } from "@/lib/workspace/types";

const EMPTY_MAP: DailyDiscussedMap = {};
const EMPTY_LIST: string[] = [];

export function dailyItemKey(item: { milestone: string; title: string }): string {
  return `${item.milestone}::${item.title}`;
}

const store = createWorkspaceStore<DailyDiscussedMap>({
  key: "riteflow.daily-discussed.v1",
  event: "riteflow-daily-discussed",
  empty: EMPTY_MAP,
  parse: (raw) =>
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as DailyDiscussedMap)
      : EMPTY_MAP,
});

export const invalidateDailyDiscussedCache = store.invalidate;
export const subscribeDailyDiscussed = store.subscribe;
export const listDailyDiscussed = store.read;

export function replaceDailyDiscussed(map: DailyDiscussedMap, emitSync = false) {
  store.write(map, emitSync);
}

export function getDailyDiscussed(snapshotId: string): string[] {
  const entries = store.read()[snapshotId];
  return Array.isArray(entries) ? entries : EMPTY_LIST;
}

export function saveDailyDiscussed(snapshotId: string, keys: string[]) {
  const all = { ...store.read() };
  const unique = [...new Set(keys)];
  if (unique.length > 0) all[snapshotId] = unique;
  else delete all[snapshotId];
  store.write(all, true);
}

export function migrateDailyDiscussed(fromSnapshotId: string, toSnapshotId: string) {
  if (fromSnapshotId === toSnapshotId) return;
  const all = { ...store.read() };
  const source = all[fromSnapshotId];
  if (!source?.length) return;
  all[toSnapshotId] = [...new Set([...(all[toSnapshotId] ?? []), ...source])];
  delete all[fromSnapshotId];
  store.write(all, false);
}
