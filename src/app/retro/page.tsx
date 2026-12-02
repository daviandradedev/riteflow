"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { NeedsSnapshot } from "@/components/ceremony/needs-snapshot";
import { SprintContextEditor } from "@/components/ceremony/sprint-context-editor";
import { SprintMetaBar } from "@/components/ceremony/sprint-meta-bar";
import { StepFooter } from "@/components/shell/step-footer";
import { MetricCard, toneTint } from "@/components/ui/metric-card";
import { setRetroAnswer } from "@/lib/ceremony/answers";
import { evidenceCards, retroQuestions } from "@/lib/ceremony/signals";
import { useRetroAnswers } from "@/lib/ceremony/use-ceremony-state";
import { addHypothesis } from "@/lib/loop/store";
import { useHypotheses } from "@/lib/loop/use-hypotheses";
import { formatMetricValue } from "@/lib/snapshots/delta";
import { useActiveSnapshot } from "@/lib/snapshots/use-snapshots";
import type { MetricKey, SprintSnapshot } from "@/lib/snapshots/types";
import { useLanguage } from "@/lib/contexts/language-context";

const HYPOTHESIS_METRICS: MetricKey[] = [
  "agingOpen",
  "bottleneckShare",
  "carryoverRate",
  "open",
  "doneRate",
];

function defaultDirectionForMetric(metric: MetricKey): "down" | "up" {
  return metric === "doneRate" ? "up" : "down";
}

export default function RetroPage() {
  const { t } = useLanguage();
  const { snapshot, isDraft } = useActiveSnapshot();

  if (!snapshot) {
    return (
      <main id="main-content" className="site-main space-y-6" tabIndex={-1}>
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
            {t("steps.retro")}
          </p>
          <h1 className="mt-2 text-3xl font-black text-foreground">{t("retro.title")}</h1>
        </header>
        <NeedsSnapshot />
      </main>
    );
  }

  return <RetroWithSnapshot key={snapshot.id} snapshot={snapshot} isDraft={isDraft} />;
}

function RetroWithSnapshot({
  snapshot,
  isDraft,
}: {
  snapshot: SprintSnapshot;
  isDraft: boolean;
}) {
  const { t } = useLanguage();
  const cards = useMemo(() => evidenceCards(snapshot), [snapshot]);
  const questions = useMemo(() => retroQuestions(snapshot), [snapshot]);
  const answers = useRetroAnswers(snapshot.id);
  const hypotheses = useHypotheses();
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [metric, setMetric] = useState<MetricKey>("agingOpen");
  const [direction, setDirection] = useState<"down" | "up">("down");
  const [savedKey, setSavedKey] = useState<string | null>(null);

  const selectedCard = cards.find((card) => card.metric === metric);
  const linkedTint = selectedCard ? toneTint(selectedCard.tone) : "slate";

  const sprintHypotheses = useMemo(
    () => hypotheses.filter((item) => item.sourceSnapshotId === snapshot.id),
    [hypotheses, snapshot.id],
  );

  return (
    <main id="main-content" className="site-main space-y-6" tabIndex={-1}>
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">
          {t("steps.retro")}
        </p>
        <h1 className="mt-2 text-3xl font-black text-foreground">{t("retro.title")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t("retro.body")}</p>
        <SprintMetaBar snapshot={snapshot} isDraft={isDraft} />
      </header>

      <section>
        <h2 className="text-lg font-black text-foreground">{t("retro.cards")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <MetricCard
              key={card.id}
              label={t(`metrics.${card.metric}`)}
              value={card.value}
              hint={t(`tone.${card.tone}`)}
              tint={toneTint(card.tone)}
            />
          ))}
        </div>
      </section>

      <SprintContextEditor snapshotId={snapshot.id} />

      <section>
        <h2 className="text-lg font-black text-foreground">{t("retro.questions")}</h2>
        <ol className="mt-4 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2">
          {questions.map((key, index) => (
            <li
              key={key}
              className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
            >
              <div className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-black text-accent-fg"
                >
                  {index + 1}
                </span>
                <p className="pt-1 text-sm font-semibold leading-relaxed text-foreground">
                  {t(key)}
                </p>
              </div>
              <label className="grid gap-2 text-xs font-bold uppercase tracking-wider text-muted">
                <span className="flex items-center justify-between gap-2">
                  <span>{t("retro.answer")}</span>
                  {savedKey === key ? (
                    <span className="text-[10px] font-semibold normal-case tracking-normal text-accent-text">
                      {t("retro.autoSaved")}
                    </span>
                  ) : null}
                </span>
                <textarea
                  className="min-h-28 w-full resize-y rounded-xl border border-border bg-surface-elevated px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-foreground"
                  value={answers[key] ?? ""}
                  placeholder={t("retro.answerHint")}
                  onChange={(event) => {
                    setRetroAnswer(snapshot.id, key, event.target.value);
                    setSavedKey(key);
                  }}
                />
              </label>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-[1.5rem] border border-border bg-surface-elevated p-5 space-y-4">
        <h2 className="text-lg font-black text-foreground">{t("retro.addHypothesis")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted sm:col-span-2">
            {t("retroForm.title")}
            <input
              className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-foreground"
              value={title}
              placeholder={t("retro.hypothesisPlaceholder")}
              onChange={(event) => setTitle(event.target.value)}
            />
          </label>
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted">
            {t("retroForm.metric")}
            <select
              className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-foreground"
              value={metric}
              onChange={(event) => {
                const nextMetric = event.target.value as MetricKey;
                setMetric(nextMetric);
                setDirection(defaultDirectionForMetric(nextMetric));
              }}
            >
              {HYPOTHESIS_METRICS.map((key) => (
                <option key={key} value={key}>
                  {t(`metrics.${key}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted">
            {t("retroForm.direction")}
            <select
              className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-foreground"
              value={direction}
              onChange={(event) => setDirection(event.target.value as "down" | "up")}
            >
              <option value="down">{t("loop.directionDown")}</option>
              <option value="up">{t("loop.directionUp")}</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted sm:col-span-2">
            {t("retro.noteLabel")}
            <input
              className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-foreground"
              value={note}
              placeholder={t("retro.notePlaceholder")}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
        </div>

        {selectedCard ? (
          <div className="max-w-sm">
            <MetricCard
              label={t(`metrics.${selectedCard.metric}`)}
              value={selectedCard.value}
              hint={`${t(`tone.${selectedCard.tone}`)} · ${t("loop.baseline")}: ${formatMetricValue(metric, snapshot.metrics[metric])}`}
              tint={linkedTint}
            />
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="rounded-full bg-accent px-4 py-2 text-xs font-bold uppercase tracking-wider text-accent-fg hover:bg-accent-hover"
            onClick={() => {
              if (!title.trim()) {
                toast.error(t("retro.titleRequired"));
                return;
              }
              addHypothesis({
                title: title.trim(),
                metric,
                direction,
                baseline: snapshot.metrics[metric],
                note: note.trim(),
                sourceSnapshotId: snapshot.id,
              });
              setTitle("");
              setNote("");
              toast.success(t("retro.hypothesisSaved"));
            }}
          >
            {t("retro.addHypothesis")}
          </button>
          <Link
            href="/loop"
            className="rounded-full border border-border px-4 py-2 text-xs font-bold uppercase tracking-wider text-foreground hover:bg-surface"
          >
            {t("retro.goToLoop")}
          </Link>
        </div>

        {sprintHypotheses.length > 0 ? (
          <div className="border-t border-border-subtle pt-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
              {t("retro.recordedTitle")}
            </h3>
            <ul className="space-y-2">
              {sprintHypotheses.map((item) => (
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
          </div>
        ) : null}
      </section>

      <StepFooter
        prev={{ href: "/daily", labelKey: "nav.daily" }}
        next={{ href: "/loop", labelKey: "nav.loop" }}
        hint={t("stepFooter.retroHint")}
      />
    </main>
  );
}
