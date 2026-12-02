"use client";

import { useSyncExternalStore } from "react";
import { listRetroAnswers, subscribeRetroAnswers } from "@/lib/ceremony/answers";
import { listSprintContext, subscribeSprintContext } from "@/lib/ceremony/context";
import { listDailyDiscussed, subscribeDailyDiscussed } from "@/lib/ceremony/daily-state";
import { listPlanningTargets, subscribePlanningTargets } from "@/lib/ceremony/planning-state";
import type {
  DailyDiscussedMap,
  PlanningTargetMap,
  RetroAnswerMap,
  SprintContextMap,
  SprintContextNote,
} from "@/lib/workspace/types";

const EMPTY_CONTEXT_MAP: SprintContextMap = {};
const EMPTY_CONTEXT_LIST: SprintContextNote[] = [];
const EMPTY_ANSWERS_MAP: RetroAnswerMap = {};
const EMPTY_ANSWERS: Record<string, string> = {};
const EMPTY_DAILY_MAP: DailyDiscussedMap = {};
const EMPTY_DAILY_LIST: string[] = [];
const EMPTY_PLANNING_MAP: PlanningTargetMap = {};

export function useSprintContextMap(): SprintContextMap {
  return useSyncExternalStore(
    subscribeSprintContext,
    listSprintContext,
    () => EMPTY_CONTEXT_MAP,
  );
}

export function useSprintContext(snapshotId: string): SprintContextNote[] {
  const map = useSprintContextMap();
  return map[snapshotId] ?? EMPTY_CONTEXT_LIST;
}

export function useRetroAnswersMap(): RetroAnswerMap {
  return useSyncExternalStore(
    subscribeRetroAnswers,
    listRetroAnswers,
    () => EMPTY_ANSWERS_MAP,
  );
}

export function useRetroAnswers(snapshotId: string): Record<string, string> {
  const map = useRetroAnswersMap();
  return map[snapshotId] ?? EMPTY_ANSWERS;
}

export function useDailyDiscussedMap(): DailyDiscussedMap {
  return useSyncExternalStore(
    subscribeDailyDiscussed,
    listDailyDiscussed,
    () => EMPTY_DAILY_MAP,
  );
}

export function useDailyDiscussed(snapshotId: string): string[] {
  const map = useDailyDiscussedMap();
  return map[snapshotId] ?? EMPTY_DAILY_LIST;
}

export function usePlanningTargetsMap(): PlanningTargetMap {
  return useSyncExternalStore(
    subscribePlanningTargets,
    listPlanningTargets,
    () => EMPTY_PLANNING_MAP,
  );
}

export function usePlanningTarget(snapshotId: string): number | null {
  const map = usePlanningTargetsMap();
  const value = map[snapshotId];
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : null;
}
