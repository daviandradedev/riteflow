import { createWorkspaceStore } from "@/lib/workspace/create-store";
import type { RetroAnswerMap } from "@/lib/workspace/types";

const EMPTY_MAP: RetroAnswerMap = {};
const EMPTY_ANSWERS: Record<string, string> = {};

const store = createWorkspaceStore<RetroAnswerMap>({
  key: "riteflow.retro-answers.v1",
  event: "riteflow-retro-answers",
  empty: EMPTY_MAP,
  parse: (raw) =>
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as RetroAnswerMap)
      : EMPTY_MAP,
});

export const invalidateRetroAnswersCache = store.invalidate;
export const subscribeRetroAnswers = store.subscribe;
export const listRetroAnswers = store.read;

export function replaceRetroAnswers(map: RetroAnswerMap, emitSync = false) {
  store.write(map, emitSync);
}

export function getRetroAnswers(snapshotId: string): Record<string, string> {
  return store.read()[snapshotId] ?? EMPTY_ANSWERS;
}

export function setRetroAnswer(snapshotId: string, questionKey: string, answer: string) {
  const all = { ...store.read() };
  const current = { ...(all[snapshotId] ?? {}) };
  if (answer.trim()) current[questionKey] = answer;
  else delete current[questionKey];
  if (Object.keys(current).length > 0) all[snapshotId] = current;
  else delete all[snapshotId];
  store.write(all, true);
}

export function migrateRetroAnswers(fromSnapshotId: string, toSnapshotId: string) {
  if (fromSnapshotId === toSnapshotId) return;
  const all = { ...store.read() };
  const source = all[fromSnapshotId];
  if (!source || Object.keys(source).length === 0) return;
  all[toSnapshotId] = { ...source, ...(all[toSnapshotId] ?? {}) };
  delete all[fromSnapshotId];
  store.write(all, false);
}
