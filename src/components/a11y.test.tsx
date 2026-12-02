import { beforeAll, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import axe from "axe-core";
import { PreferencesProvider } from "@/components/preferences";
import { ReportLanguageBridge } from "@/lib/contexts/language-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { VisitorBanner } from "@/components/visitor-banner";
import { DailyAgenda } from "@/components/ceremony/daily-agenda";
import { NeedsSnapshot } from "@/components/ceremony/needs-snapshot";
import { SprintContextEditor } from "@/components/ceremony/sprint-context-editor";
import { SprintMetaBar } from "@/components/ceremony/sprint-meta-bar";
import { ManualEditor } from "@/components/manual-editor";
import type { AnalyzedItem } from "@/lib/analytics/engine";
import type { SprintSnapshot } from "@/lib/snapshots/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/evidence",
}));

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PreferencesProvider initialTheme="light" initialLanguage="pt">
      <ReportLanguageBridge>{children}</ReportLanguageBridge>
    </PreferencesProvider>
  );
}

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      region: { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

const sampleItem: AnalyzedItem = {
  title: "Fix queue stall in checkout",
  assignee: "Davi",
  estimate: 3,
  status: "Aberta",
  board: "Em revisão",
  project: "Core",
  sprints: "S1 | S2",
  link: "-",
  completedAt: "-",
  milestone: "01-03-2026 - 14-03-2026",
  milestoneOrder: 1,
  milestoneStart: null,
  milestoneEnd: null,
  sourceFile: "sprint-2.csv",
  isDone: false,
  isQa: false,
  carryoverSprints: 2,
  firstMilestone: "15-02-2026 - 28-02-2026",
  lastMilestone: "01-03-2026 - 14-03-2026",
  sprintHistoryCount: 2,
  agingSprints: 2,
  isBottleneck: true,
};

describe("Riteflow UI accessibility (WCAG 2.2 AA)", () => {
  beforeAll(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it("renders SiteHeader without axe violations", async () => {
    const { container } = render(
      <Providers>
        <SiteHeader user={null} />
      </Providers>,
    );
    await expectNoA11yViolations(container);
  });

  it("renders SiteFooter and VisitorBanner without axe violations", async () => {
    const { container } = render(
      <Providers>
        <VisitorBanner />
        <SiteFooter />
      </Providers>,
    );
    await expectNoA11yViolations(container);
  });

  it("renders DailyAgenda, NeedsSnapshot, SprintContextEditor, SprintMetaBar, and ManualEditor without axe violations", async () => {
    const sampleSnapshot: SprintSnapshot = {
      id: "snap-a11y",
      createdAt: "2026-05-27T12:00:00.000Z",
      label: "13/05 - 27/05/2026 (+1)",
      sourceFiles: ["sprint-13-05-2026 - 27-05-2026.csv"],
      metrics: {
        unique: 1,
        done: 0,
        open: 1,
        projects: 1,
        qa: 0,
        agingOpen: 1,
        agingHeavy: 0,
        bottleneck: 1,
        bottleneckShare: 100,
        carryoverRate: 100,
        doneRate: 0,
      },
      payload: {
        generatedAt: "2026-05-27T12:00:00.000Z",
        sourceFiles: ["sprint-13-05-2026 - 27-05-2026.csv"],
        cards: {
          unique: 1,
          done: 0,
          open: 1,
          projects: 1,
          qa: 0,
          agingOpen: 1,
          agingHeavy: 0,
          bottleneck: 1,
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
        milestones: [
          { milestone: "13-05-2026 - 27-05-2026", stats: {}, projects: [] },
          { milestone: "29-04-2026 - 13-05-2026", stats: {}, projects: [] },
        ],
        latest: [sampleItem],
      },
    };
    const { container } = render(
      <Providers>
        <SprintMetaBar snapshot={sampleSnapshot} isDraft showChangeData />
        <DailyAgenda items={[sampleItem]} discussedKeys={new Set()} onToggleDiscussed={vi.fn()} />
        <NeedsSnapshot />
        <SprintContextEditor snapshotId="snap-a11y" />
        <ManualEditor onApply={vi.fn()} />
      </Providers>,
    );
    await expectNoA11yViolations(container);
  });
});
