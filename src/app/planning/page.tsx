"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { NeedsSnapshot } from "@/components/ceremony/needs-snapshot";
import { DailyAgenda } from "@/components/ceremony/daily-agenda";
import { SprintMetaBar } from "@/components/ceremony/sprint-meta-bar";
import { StepFooter } from "@/components/shell/step-footer";
import { MetricCard, type MetricTint } from "@/components/ui/metric-card";
import { setPlanningTarget } from "@/lib/ceremony/planning-state";
import {
  classifyCapacityRisk,
  computeAverageThroughput,
  dailyRiskItems,
  planningGuardrails,
  type CapacityRisk,
} from "@/lib/ceremony/signals";
import { usePlanningTarget, useSprintContext } from "@/lib/ceremony/use-ceremony-state";
import { useHypotheses } from "@/lib/loop/use-hypotheses";
import { formatMetricValue } from "@/lib/snapshots/delta";
import { useActiveSnapshot } from "@/lib/snapshots/use-snapshots";
import type { SprintSnapshot } from "@/lib/snapshots/types";
import { useLanguage } from "@/lib/contexts/language-context";

const SIMULATOR_TONE_CLASS: Record<CapacityRisk, string> = {
  safe: "rf-step-mint",
  tight: "rf-step-warn",
  overload: "rf-step-danger",
};

const SIMULATOR_TONE_KEY: Record<CapacityRisk, string> = {
  safe: "planning.simulatorSafe",
  tight: "planning.simulatorTight",
  overload: "planning.simulatorOverload",
};

function thresholdTint(value: number, warnAt: number, dangerAt: number): MetricTint {
  if (value >= dangerAt) return "danger";
  if (value >= warnAt) return "warn";
  return "mint";
}

export default function PlanningPage() {
  const { t } = useLanguage();
  const { snapshot, isDraft } = useActiveSnapshot();

  if (!snapshot) {
    return (
      <main id="main-content" className="site-main space-y-6" tabIndex={-1}>
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            {t("steps.planning")}
          </p>
          <h1 className="mt-2 text-3xl font-black text-foreground">{t("planning.title")}</h1>
        </header>
        <NeedsSnapshot />
      </main>
    );
  }

  return <PlanningWithSnapshot key={snapshot.id} snapshot={snapshot} isDraft={isDraft} />;
}

function PlanningWithSnapshot({
  snapshot,
  isDraft,
}: {
  snapshot: SprintSnapshot;
  isDraft: boolean;
}) {
  const { t } = useLanguage();
  const hypotheses = useHypotheses();
  const sprintContext = useSprintContext(snapshot.id);
  const storedTarget = usePlanningTarget(snapshot.id);
  const guardrails = useMemo(() => planningGuardrails(snapshot), [snapshot]);
  const carriedItems = useMemo(() => dailyRiskItems(snapshot), [snapshot]);

  const throughput = useMemo(() => computeAverageThroughput(snapshot), [snapshot]);

  const plannedNew = storedTarget ?? throughput.suggestedNew;

  const openAgreements = useMemo(
    () => hypotheses.filter((item) => item.status === "open"),
    [hypotheses],
  );

  const maxSlider = Math.max(20, Math.ceil(throughput.avgDone * 2), plannedNew + 5);
  const projectedTotal = snapshot.metrics.open + plannedNew;
  const simulatorTone = classifyCapacityRisk(projectedTotal, throughput.avgDone);

  function updatePlannedNew(nextValue: number) {
    const clamped = Math.max(0, Math.min(maxSlider, Math.round(nextValue)));
    setPlanningTarget(snapshot.id, clamped);
  }

  return (
    <main id="main-content" className="site-main space-y-6" tabIndex={-1}>
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
          {t("steps.planning")}
        </p>
        <h1 className="mt-2 text-3xl font-black text-foreground">{t("planning.title")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t("planning.body")}</p>
        <SprintMetaBar snapshot={snapshot} isDraft={isDraft} />
      </header>

      <p
        className={`rounded-[1.5rem] border p-5 text-sm font-medium ${
          guardrails.warnOvercommit ? "rf-step-danger" : "rf-step-mint"
        }`}
      >
        {guardrails.warnOvercommit ? t("planning.warn") : t("planning.ok")}
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          label={t("planning.inherited")}
          value={`${guardrails.inheritedLoad}%`}
          tint={thresholdTint(guardrails.inheritedLoad, 30, 55)}
        />
        <MetricCard
          label={t("planning.open")}
          value={guardrails.openRisk}
          tint={thresholdTint(guardrails.openRisk, 1, 6)}
        />
        <MetricCard
          label={t("planning.bottleneck")}
          value={`${guardrails.bottleneckShare}%`}
          tint={thresholdTint(guardrails.bottleneckShare, 10, 25)}
        />
        <MetricCard
          label={t("planning.avgThroughput")}
          value={throughput.avgDone}
          hint={t("planning.avgThroughputHint", { n: throughput.sprintCount })}
          tint="slate"
        />
        <MetricCard
          label={t("planning.suggestedCapacity")}
          value={throughput.suggestedNew}
          hint={t("planning.suggestedCapacityHint")}
          tint={throughput.suggestedNew === 0 ? "danger" : "mint"}
        />
      </div>

      <section
        aria-labelledby="planning-simulator-heading"
        className="rounded-[1.5rem] border border-border bg-surface-elevated p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="planning-simulator-heading" className="text-lg font-black text-foreground">
              {t("planning.simulatorTitle")}
            </h2>
            <p className="mt-1 text-sm text-muted">{t("planning.simulatorBody")}</p>
          </div>
          <span className="rf-pill tabular-nums">
            {t("planning.simulatorProjected", { total: projectedTotal })}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-label={t("planning.simulatorDecrease")}
            onClick={() => updatePlannedNew(plannedNew - 1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground hover:bg-accent-soft"
          >
            <Minus size={15} aria-hidden="true" />
          </button>
          <label className="flex min-w-[12rem] flex-1 flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
            <span className="flex items-center justify-between">
              <span>{t("planning.simulatorLabel")}</span>
              <span className="text-base font-black tabular-nums text-foreground">
                {plannedNew}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={maxSlider}
              value={plannedNew}
              onChange={(event) => updatePlannedNew(Number(event.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </label>
          <button
            type="button"
            aria-label={t("planning.simulatorIncrease")}
            onClick={() => updatePlannedNew(plannedNew + 1)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground hover:bg-accent-soft"
          >
            <Plus size={15} aria-hidden="true" />
          </button>
        </div>

        <p className={`rounded-2xl border px-4 py-3 text-xs font-semibold ${SIMULATOR_TONE_CLASS[simulatorTone]}`}>
          {t(SIMULATOR_TONE_KEY[simulatorTone])}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="planning-context-heading"
          className="rounded-[1.5rem] border border-border bg-surface-elevated p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="planning-context-heading" className="text-lg font-bold text-foreground">
              {t("planning.contextTitle")}
            </h2>
            <Link
              href="/retro#sprint-context"
              className="text-xs font-bold text-accent-text hover:underline"
            >
              {t("planning.editContext")}
            </Link>
          </div>
          {sprintContext.length === 0 ? (
            <p className="text-sm text-muted">{t("planning.contextEmpty")}</p>
          ) : (
            <ul className="space-y-2">
              {sprintContext.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm"
                >
                  <span className="rf-pill shrink-0">
                    {t(`retro.contextCategories.${entry.category}`)}
                  </span>
                  <span className="min-w-0 flex-1 text-foreground">{entry.summary}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="planning-agreements-heading"
          className="rounded-[1.5rem] border border-border bg-surface-elevated p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="planning-agreements-heading" className="text-lg font-bold text-foreground">
              {t("planning.activeAgreementsTitle")}
            </h2>
            <Link
              href="/retro"
              className="text-xs font-bold text-accent-text hover:underline"
            >
              {t("planning.goToRetro")}
            </Link>
          </div>
          {openAgreements.length === 0 ? (
            <p className="text-sm text-muted">{t("planning.activeAgreementsEmpty")}</p>
          ) : (
            <ul className="space-y-2">
              {openAgreements.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm"
                >
                  <span className="font-semibold text-foreground">{item.title}</span>
                  <span className="rf-pill-warn">
                    {t(`metrics.${item.metric}`)} · {t("loop.baseline")}:{" "}
                    {formatMetricValue(item.metric, item.baseline)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="space-y-3" aria-labelledby="planning-carried-heading">
        <div>
          <h2 id="planning-carried-heading" className="text-lg font-bold text-foreground">
            {t("planning.carriedItemsTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted">{t("planning.carriedItemsBody")}</p>
        </div>
        {carriedItems.length === 0 ? (
          <p className="rounded-[14px] border border-dashed border-border p-6 text-sm text-muted">
            {t("planning.carriedItemsEmpty")}
          </p>
        ) : (
          <DailyAgenda items={carriedItems} />
        )}
      </section>

      <StepFooter
        prev={{ href: "/loop", labelKey: "nav.loop" }}
        next={{ href: "/compare", labelKey: "nav.compare" }}
        hint={t("stepFooter.planningHint")}
      />
    </main>
  );
}
