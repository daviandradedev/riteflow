import type { SprintSnapshot } from "@/lib/snapshots/types";
import type { AnalyzedItem } from "@/lib/analytics/engine";

export type EvidenceCard = {
  id: string;
  metric: string;
  value: string;
  tone: "ok" | "watch" | "risk";
};

export type ThroughputSummary = {
  sprintCount: number;
  avgDone: number;
  suggestedNew: number;
};

export type CapacityRisk = "safe" | "tight" | "overload";

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

export function evidenceCards(snapshot: SprintSnapshot): EvidenceCard[] {
  const m = snapshot.metrics;
  return [
    {
      id: "open",
      metric: "open",
      value: String(m.open),
      tone: m.open === 0 ? "ok" : "risk",
    },
    {
      id: "aging",
      metric: "agingOpen",
      value: String(m.agingOpen),
      tone: m.agingOpen === 0 ? "ok" : "risk",
    },
    {
      id: "bottleneck",
      metric: "bottleneckShare",
      value: `${m.bottleneckShare}%`,
      tone: m.bottleneckShare < 10 ? "ok" : m.bottleneckShare >= 25 ? "risk" : "watch",
    },
    {
      id: "carryover",
      metric: "carryoverRate",
      value: `${m.carryoverRate}%`,
      tone: m.carryoverRate < 30 ? "ok" : m.carryoverRate >= 55 ? "risk" : "watch",
    },
    {
      id: "doneRate",
      metric: "doneRate",
      value: `${m.doneRate}%`,
      tone: m.doneRate >= 75 ? "ok" : m.doneRate < 50 ? "risk" : "watch",
    },
    {
      id: "qa",
      metric: "qa",
      value: String(m.qa),
      tone: m.qa >= 5 ? "watch" : "ok",
    },
  ];
}

export function retroQuestions(snapshot: SprintSnapshot): string[] {
  const risky = new Set(
    evidenceCards(snapshot)
      .filter((card) => card.tone === "risk")
      .map((card) => card.metric),
  );
  const conditional: Array<[string, string]> = [
    ["bottleneckShare", "question.bottleneck"],
    ["agingOpen", "question.aging"],
    ["carryoverRate", "question.carryover"],
  ];
  const questions = [
    "question.system",
    "question.keep",
    ...conditional.filter(([metric]) => risky.has(metric)).map(([, key]) => key),
  ];
  if (questions.length < 4) questions.push("question.experiment");
  return questions.slice(0, 5);
}

export function pickDailyRiskItems(items: AnalyzedItem[]): AnalyzedItem[] {
  return items
    .filter((item) => !item.isDone && (item.agingSprints > 1 || item.isBottleneck))
    .sort((a, b) => b.agingSprints - a.agingSprints || a.title.localeCompare(b.title))
    .slice(0, 20);
}

export function dailyRiskItems(snapshot: SprintSnapshot): AnalyzedItem[] {
  return pickDailyRiskItems(snapshot.payload.latest);
}

export function planningGuardrails(snapshot: SprintSnapshot) {
  const m = snapshot.metrics;
  return {
    inheritedLoad: m.carryoverRate,
    openRisk: m.open,
    bottleneckShare: m.bottleneckShare,
    warnOvercommit: m.carryoverRate >= 45 || m.bottleneckShare >= 25,
  };
}

export function computeAverageThroughput(snapshot: SprintSnapshot): ThroughputSummary {
  const perSprintDone = snapshot.payload.charts.milestoneDone;
  const sprintCount = Math.max(1, perSprintDone.length);
  const avgDone =
    perSprintDone.length > 0
      ? Math.round((perSprintDone.reduce((sum, count) => sum + count, 0) / sprintCount) * 10) / 10
      : snapshot.metrics.done;
  const suggestedNew = Math.max(0, Math.round(avgDone) - snapshot.metrics.open);
  return { sprintCount, avgDone, suggestedNew };
}

export function classifyCapacityRisk(projectedTotal: number, avgDone: number): CapacityRisk {
  if (projectedTotal <= avgDone) return "safe";
  if (projectedTotal <= Math.ceil(avgDone * 1.15)) return "tight";
  return "overload";
}

export function formatSprintAge(agingSprints: number, t: TranslateFn): string {
  return agingSprints === 1
    ? t("daily.sprintUnitSingular")
    : t("daily.sprintUnitPlural", { n: agingSprints });
}
