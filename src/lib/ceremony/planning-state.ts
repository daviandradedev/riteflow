import { createWorkspaceStore } from "@/lib/workspace/create-store";
import type { PlanningTargetMap } from "@/lib/workspace/types";

const EMPTY_MAP: PlanningTargetMap = {};

const store = createWorkspaceStore<PlanningTargetMap>({
  key: "riteflow.planning-target.v1",
  event: "riteflow-planning-target",
  empty: EMPTY_MAP,
  parse: (raw) =>
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as PlanningTargetMap)
      : EMPTY_MAP,
});

export const invalidatePlanningTargetsCache = store.invalidate;
export const subscribePlanningTargets = store.subscribe;
export const listPlanningTargets = store.read;

export function replacePlanningTargets(map: PlanningTargetMap, emitSync = false) {
  store.write(map, emitSync);
}

export function getPlanningTarget(snapshotId: string): number | null {
  const value = store.read()[snapshotId];
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : null;
}

export function setPlanningTarget(snapshotId: string, targetNew: number) {
  const all = { ...store.read() };
  all[snapshotId] = Math.max(0, Math.round(targetNew));
  store.write(all, true);
}

export function migratePlanningTarget(fromSnapshotId: string, toSnapshotId: string) {
  if (fromSnapshotId === toSnapshotId) return;
  const all = { ...store.read() };
  const source = all[fromSnapshotId];
  if (typeof source !== "number" || !Number.isFinite(source)) return;
  all[toSnapshotId] ??= source;
  delete all[fromSnapshotId];
  store.write(all, false);
}
