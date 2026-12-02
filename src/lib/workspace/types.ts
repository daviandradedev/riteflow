import type { Hypothesis } from "@/lib/loop/types";
import type { SprintSnapshot } from "@/lib/snapshots/types";

export const WORKSPACE_VERSION = 1 as const;

export const SPRINT_CONTEXT_CATEGORIES = [
  "blocker",
  "dependency",
  "scope",
  "feedback",
  "capacity",
  "other",
] as const;

export type SprintContextCategory = (typeof SPRINT_CONTEXT_CATEGORIES)[number];

export type SprintContextNote = {
  id: string;
  category: SprintContextCategory;
  summary: string;
  createdAt: string;
};

export type RetroAnswerMap = Record<string, Record<string, string>>;
export type SprintContextMap = Record<string, SprintContextNote[]>;
export type DailyDiscussedMap = Record<string, string[]>;
export type PlanningTargetMap = Record<string, number>;

export type WorkspacePayload = {
  version: typeof WORKSPACE_VERSION;
  updatedAt: string;
  snapshots: SprintSnapshot[];
  hypotheses: Hypothesis[];
  retroAnswers?: RetroAnswerMap;
  sprintContext?: SprintContextMap;
  dailyDiscussed?: DailyDiscussedMap;
  planningTargets?: PlanningTargetMap;
  deletedSnapshotIds?: string[];
};

export function emptyWorkspace(): WorkspacePayload {
  return {
    version: WORKSPACE_VERSION,
    updatedAt: new Date(0).toISOString(),
    snapshots: [],
    hypotheses: [],
    retroAnswers: {},
    sprintContext: {},
    dailyDiscussed: {},
    planningTargets: {},
    deletedSnapshotIds: [],
  };
}
