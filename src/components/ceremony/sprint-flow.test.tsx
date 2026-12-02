import "@testing-library/jest-dom/vitest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PreferencesProvider } from "@/components/preferences";
import { ReportLanguageBridge } from "@/lib/contexts/language-context";
import DailyPage from "@/app/daily/page";
import RetroPage from "@/app/retro/page";
import LoopPage from "@/app/loop/page";
import PlanningPage from "@/app/planning/page";
import ComparePage from "@/app/compare/page";
import { analyzeReport } from "@/lib/analytics/engine";
import { saveDraftReport } from "@/lib/report/draft";
import { invalidateRetroAnswersCache } from "@/lib/ceremony/answers";
import { invalidateSprintContextCache } from "@/lib/ceremony/context";
import { invalidateDailyDiscussedCache } from "@/lib/ceremony/daily-state";
import { invalidatePlanningTargetsCache } from "@/lib/ceremony/planning-state";
import { invalidateHypothesesCache } from "@/lib/loop/store";
import { invalidateSnapshotsCache } from "@/lib/snapshots/store";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/retro",
}));

vi.mock("react-chartjs-2", () => ({
  Bar: () => <div data-testid="chart-bar" />,
  Doughnut: () => <div data-testid="chart-doughnut" />,
}));

function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PreferencesProvider initialTheme="light" initialLanguage="en">
      <ReportLanguageBridge>{children}</ReportLanguageBridge>
    </PreferencesProvider>
  );
}

function seedTwoSprintDraft() {
  const report = analyzeReport([
    {
      fileName: "sprint-01-05-2026 - 14-05-2026.csv",
      rows: [
        {
          title: "Fix checkout gateway timeout",
          assignee: "Alex",
          estimate: "5",
          status: "Open",
          board: "In Review",
          project: "Checkout",
          sprints: "S1",
          link: "-",
          completedAt: "-",
        },
        {
          title: "Ship receipt email template",
          assignee: "Sam",
          estimate: "3",
          status: "Done",
          board: "-",
          project: "Checkout",
          sprints: "S1",
          link: "-",
          completedAt: "12/05/2026",
        },
      ],
    },
    {
      fileName: "sprint-15-05-2026 - 29-05-2026.csv",
      rows: [
        {
          title: "Fix checkout gateway timeout",
          assignee: "Alex",
          estimate: "5",
          status: "Open",
          board: "In Review",
          project: "Checkout",
          sprints: "S1 | S2",
          link: "-",
          completedAt: "-",
        },
        {
          title: "Add webhook retry queue",
          assignee: "Sam",
          estimate: "3",
          status: "Done",
          board: "-",
          project: "Checkout",
          sprints: "S2",
          link: "-",
          completedAt: "24/05/2026",
        },
      ],
    },
  ]);
  saveDraftReport(report);
  return report;
}

describe("Riteflow end-to-end ceremony flow", () => {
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

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    invalidateSnapshotsCache();
    invalidateHypothesesCache();
    invalidateRetroAnswersCache();
    invalidateSprintContextCache();
    invalidateDailyDiscussedCache();
    invalidatePlanningTargetsCache();
    seedTwoSprintDraft();
  });

  it("carries daily checks, sprint context, retro notes, follow-ups, and planning target into the wrap-up brief", () => {
    const daily = render(
      <Providers>
        <DailyPage />
      </Providers>,
    );
    expect(screen.getByText("Step 3 of 7 · Daily")).toBeInTheDocument();
    const checkbox = screen.getByRole("checkbox", {
      name: /Mark as discussed: Fix checkout gateway timeout/i,
    });
    fireEvent.click(checkbox);
    expect(screen.getByText("1 of 1 discussed")).toBeInTheDocument();
    daily.unmount();

    const retro = render(
      <Providers>
        <RetroPage />
      </Providers>,
    );
    expect(screen.getByText("Step 4 of 7 · Retro")).toBeInTheDocument();
    const categorySelect = screen.getByLabelText("Category");
    fireEvent.change(categorySelect, { target: { value: "blocker" } });
    const contextInput = screen.getByLabelText("What happened");
    fireEvent.change(contextInput, {
      target: { value: "Staging database access delay blocked QA for two days" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add context note" }));
    expect(
      screen.getByText("Staging database access delay blocked QA for two days"),
    ).toBeInTheDocument();

    const firstTextarea = screen.getAllByPlaceholderText("Summarize what the team surfaced here")[0]!;
    fireEvent.change(firstTextarea, {
      target: { value: "Review queue piled up on Thursday afternoon." },
    });

    const metricSelect = screen.getByLabelText("Which metric should move?");
    const directionSelect = screen.getByLabelText("Expected direction") as HTMLSelectElement;
    fireEvent.change(metricSelect, { target: { value: "doneRate" } });
    expect(directionSelect.value).toBe("up");
    fireEvent.change(metricSelect, { target: { value: "bottleneckShare" } });
    expect(directionSelect.value).toBe("down");

    fireEvent.change(screen.getByLabelText("What does the team decide to improve?"), {
      target: { value: "Review open PRs before midday standup" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save follow-up" }));
    expect(screen.getByText("Follow-ups recorded for this sprint")).toBeInTheDocument();
    expect(screen.getByText("Review open PRs before midday standup")).toBeInTheDocument();
    retro.unmount();

    const loop = render(
      <Providers>
        <LoopPage />
      </Providers>,
    );
    expect(screen.getByText("Step 5 of 7 · Follow-ups")).toBeInTheDocument();
    expect(screen.getByText("Review open PRs before midday standup")).toBeInTheDocument();
    expect(screen.getByText(/Starting point: 33\.3%/i)).toBeInTheDocument();
    loop.unmount();

    const planning = render(
      <Providers>
        <PlanningPage />
      </Providers>,
    );
    expect(screen.getByText("Step 6 of 7 · Planning")).toBeInTheDocument();
    expect(
      screen.getByText("Staging database access delay blocked QA for two days"),
    ).toBeInTheDocument();
    expect(screen.getByText("Review open PRs before midday standup")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Increase target by 1 item" }));
    planning.unmount();

    const compare = render(
      <Providers>
        <ComparePage />
      </Providers>,
    );
    expect(screen.getByText("Step 7 of 7 · Wrap-up")).toBeInTheDocument();
    expect(screen.getByText("Daily (1/1)")).toBeInTheDocument();
    expect(screen.getByText("Context (1)")).toBeInTheDocument();
    expect(screen.getByText("Retro (1 note(s))")).toBeInTheDocument();
    expect(screen.getByText("Follow-ups (1)")).toBeInTheDocument();
    expect(
      screen.getByText("Staging database access delay blocked QA for two days"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Review queue piled up on Thursday afternoon."),
    ).toBeInTheDocument();
    expect(screen.getByText("Review open PRs before midday standup")).toBeInTheDocument();
    expect(screen.getByText("Start new sprint")).toBeInTheDocument();
    compare.unmount();
  });
});
