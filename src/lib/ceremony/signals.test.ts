import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { describe, expect, it } from "vitest";
import { analyzeReport, rowsFromCsvObjects } from "@/lib/analytics/engine";
import {
  classifyCapacityRisk,
  computeAverageThroughput,
  evidenceCards,
  formatSprintAge,
  retroQuestions,
} from "@/lib/ceremony/signals";
import { SAMPLE_CSV_FILES } from "@/lib/samples";
import type { SprintSnapshot } from "@/lib/snapshots/types";

const snapshot = {
  id: "1",
  createdAt: "2026-01-01T00:00:00.000Z",
  label: "Demo",
  sourceFiles: ["a.csv"],
  metrics: {
    unique: 10,
    done: 4,
    open: 6,
    projects: 2,
    qa: 2,
    agingOpen: 4,
    agingHeavy: 2,
    bottleneck: 3,
    bottleneckShare: 30,
    carryoverRate: 60,
    doneRate: 40,
  },
  payload: {
    generatedAt: "",
    sourceFiles: [],
    cards: {
      unique: 10,
      done: 4,
      open: 6,
      projects: 2,
      qa: 2,
      agingOpen: 4,
      agingHeavy: 2,
      bottleneck: 3,
    },
    charts: {
      statusLabels: [],
      statusValues: [],
      boardLabels: [],
      boardValues: [],
      scopeLabels: [],
      scopeNew: [],
      scopeCarried: [],
      agingLabels: [],
      agingValues: [],
      projectLabels: [],
      projectTasks: [],
      projectQa: [],
      projectDone: [],
      projectOpen: [],
      milestoneLabels: [],
      milestoneDone: [],
      milestoneOpen: [],
    },
    projectSummary: [],
    milestoneSummary: [],
    scopeSummary: [],
    agingItems: [],
    contributorMix: [],
    milestones: [],
    latest: [],
  },
} satisfies SprintSnapshot;

describe("ceremony signals", () => {
  it("marks high bottleneck and aging as risk", () => {
    const cards = evidenceCards(snapshot);
    expect(cards.find((card) => card.id === "bottleneck")?.tone).toBe("risk");
    expect(cards.find((card) => card.id === "aging")?.tone).toBe("risk");
  });

  it("asks bottleneck and aging questions when those signals are risky", () => {
    const questions = retroQuestions(snapshot);
    expect(questions).toContain("question.bottleneck");
    expect(questions).toContain("question.aging");
  });

  it("computes throughput, capacity risk, and sprint age consistently", () => {
    const throughput = computeAverageThroughput({
      ...snapshot,
      payload: {
        ...snapshot.payload,
        charts: { ...snapshot.payload.charts, milestoneDone: [10, 14] },
      },
    });
    expect(throughput).toEqual({ sprintCount: 2, avgDone: 12, suggestedNew: 6 });
    expect(classifyCapacityRisk(12, 12)).toBe("safe");
    expect(classifyCapacityRisk(14, 12)).toBe("tight");
    expect(classifyCapacityRisk(15, 12)).toBe("overload");

    const t = (key: string, params?: Record<string, string | number>) =>
      key === "daily.sprintUnitSingular" ? "1 sprint" : `${params?.n} sprints`;
    expect(formatSprintAge(1, t)).toBe("1 sprint");
    expect(formatSprintAge(3, t)).toBe("3 sprints");
  });

  it("parses the 3 sample CSVs into a coherent multi-sprint demo report", () => {
    const sources = SAMPLE_CSV_FILES.map((sample) => {
      const fullPath = path.resolve(process.cwd(), "public", sample.path.replace(/^\//, ""));
      const raw = fs.readFileSync(fullPath, "utf8");
      const parsed = Papa.parse<Record<string, unknown>>(raw, {
        header: true,
        skipEmptyLines: true,
      });
      return rowsFromCsvObjects(parsed.data, sample.fileName);
    });

    const report = analyzeReport(sources);
    expect(report.milestones).toHaveLength(3);
    expect(report.cards.projects).toBe(4);
    expect(report.cards.agingHeavy).toBeGreaterThanOrEqual(2);
    expect(report.cards.bottleneck).toBeGreaterThanOrEqual(3);
    expect(report.cards.done).toBeGreaterThan(report.cards.open);
  });
});
