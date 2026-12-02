import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReportPayload } from "@/lib/analytics/engine";

const memory = new Map<string, string>();

function stubReport(label: string): ReportPayload {
  return {
    generatedAt: "2026-01-01T00:00:00.000Z",
    sourceFiles: [label],
    cards: {
      unique: 10,
      done: 7,
      open: 3,
      projects: 2,
      qa: 1,
      agingOpen: 2,
      agingHeavy: 1,
      bottleneck: 2,
    },
    charts: {
      statusLabels: [],
      statusValues: [],
      boardLabels: [],
      boardValues: [],
      scopeLabels: ["A"],
      scopeNew: [6],
      scopeCarried: [4],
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
  };
}

describe("snapshot store", () => {
  beforeEach(() => {
    memory.clear();
    vi.resetModules();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
      removeItem: (key: string) => {
        memory.delete(key);
      },
    });
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memory.set(key, value);
        },
      },
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => true,
    });
  });

  it("returns a stable list reference until writes", async () => {
    const { listSnapshots } = await import("@/lib/snapshots/store");
    const first = listSnapshots();
    const second = listSnapshots();
    expect(first).toBe(second);
  });

  it("saves and lists newest first", async () => {
    const { listSnapshots, saveSnapshotFromReport } = await import("@/lib/snapshots/store");
    saveSnapshotFromReport(stubReport("a.csv"), "A");
    saveSnapshotFromReport(stubReport("b.csv"), "B");
    const list = listSnapshots();
    expect(list).toHaveLength(2);
    expect(list[0]?.label).toBe("B");
    expect(listSnapshots()).toBe(list);
  });

  it("migrates ceremony notes, daily checks, context, and planning target from draft to saved snapshot", async () => {
    const { saveSnapshotFromReport } = await import("@/lib/snapshots/store");
    const { getRetroAnswers, setRetroAnswer } = await import("@/lib/ceremony/answers");
    const { addSprintContext, getSprintContext } = await import("@/lib/ceremony/context");
    const { getDailyDiscussed, saveDailyDiscussed } = await import("@/lib/ceremony/daily-state");
    const { getPlanningTarget, setPlanningTarget } = await import("@/lib/ceremony/planning-state");

    const report = stubReport("sprint-1.csv");
    const draftId = `draft:${report.generatedAt}`;

    setRetroAnswer(draftId, "question.system", "Late QA handoffs");
    addSprintContext(draftId, { category: "dependency", summary: "API team delayed schema" });
    saveDailyDiscussed(draftId, ["S1::Fix checkout"]);
    setPlanningTarget(draftId, 7);

    const saved = saveSnapshotFromReport(report, "Sprint 1");

    expect(getRetroAnswers(saved.id)["question.system"]).toBe("Late QA handoffs");
    expect(getSprintContext(saved.id)[0]?.summary).toBe("API team delayed schema");
    expect(getDailyDiscussed(saved.id)).toEqual(["S1::Fix checkout"]);
    expect(getPlanningTarget(saved.id)).toBe(7);
  });

  it("formats milestone ranges cleanly without csv extensions", async () => {
    const { defaultSnapshotLabel, formatMilestoneLabel } = await import("@/lib/snapshots/store");
    expect(formatMilestoneLabel("sprint-13-05-2026 - 27-05-2026.csv")).toBe("13/05 - 27/05/2026");
    expect(formatMilestoneLabel("13-05-2026 - 27-05-2026", true)).toBe("13/05 - 27/05");
    expect(
      defaultSnapshotLabel({
        ...stubReport("sprint-13-05-2026 - 27-05-2026.csv"),
        milestones: [
          { milestone: "13-05-2026 - 27-05-2026", stats: {}, projects: [] },
          { milestone: "29-04-2026 - 13-05-2026", stats: {}, projects: [] },
        ],
      }),
    ).toBe("13/05 - 27/05/2026 (+1)");
  });
});
