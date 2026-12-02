"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addSprintContext, removeSprintContext } from "@/lib/ceremony/context";
import { useSprintContext } from "@/lib/ceremony/use-ceremony-state";
import { useLanguage } from "@/lib/contexts/language-context";
import {
  SPRINT_CONTEXT_CATEGORIES,
  type SprintContextCategory,
} from "@/lib/workspace/types";

const CATEGORY_PILL: Record<SprintContextCategory, string> = {
  blocker: "rf-pill-danger",
  dependency: "rf-pill-warn",
  scope: "rf-pill-warn",
  feedback: "rf-pill-indigo",
  capacity: "rf-pill-cyan",
  other: "rf-pill",
};

export function SprintContextEditor({ snapshotId }: { snapshotId: string }) {
  const { t } = useLanguage();
  const entries = useSprintContext(snapshotId);
  const [category, setCategory] = useState<SprintContextCategory>("blocker");
  const [summary, setSummary] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!summary.trim()) {
      toast.error(t("retro.contextRequired"));
      return;
    }
    addSprintContext(snapshotId, { category, summary });
    setSummary("");
    toast.success(t("retro.contextAdded"));
  }

  return (
    <section
      id="sprint-context"
      aria-labelledby="sprint-context-heading"
      className="scroll-mt-28 rounded-[1.5rem] border border-border bg-surface-elevated p-5 space-y-4"
    >
      <div>
        <h2 id="sprint-context-heading" className="text-lg font-black text-foreground">
          {t("retro.contextTitle")}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">{t("retro.contextBody")}</p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-[16rem_1fr_auto] sm:items-end">
        <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted">
          {t("retro.contextCategory")}
          <select
            className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-foreground"
            value={category}
            onChange={(event) => setCategory(event.target.value as SprintContextCategory)}
          >
            {SPRINT_CONTEXT_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {t(`retro.contextCategories.${item}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-xs font-bold uppercase tracking-wider text-muted">
          {t("retro.contextSummary")}
          <input
            type="text"
            maxLength={500}
            className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm font-normal normal-case tracking-normal text-foreground"
            value={summary}
            placeholder={t("retro.contextPlaceholder")}
            onChange={(event) => setSummary(event.target.value)}
          />
        </label>

        <button
          type="submit"
          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold uppercase tracking-wider text-accent-fg hover:bg-accent-hover"
        >
          <Plus size={14} aria-hidden="true" />
          {t("retro.contextAdd")}
        </button>
      </form>

      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted">
          {t("retro.contextEmpty")}
        </p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm"
            >
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                <span className={`${CATEGORY_PILL[entry.category]} shrink-0`}>
                  {t(`retro.contextCategories.${entry.category}`)}
                </span>
                <p className="min-w-0 flex-1 text-foreground">{entry.summary}</p>
              </div>
              <button
                type="button"
                aria-label={`${t("retro.contextRemove")}: ${entry.summary}`}
                onClick={() => {
                  removeSprintContext(snapshotId, entry.id);
                  toast.success(t("retro.contextRemoved"));
                }}
                className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-muted hover:text-danger-text"
              >
                <Trash2 size={12} aria-hidden="true" />
                {t("form.remove")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
