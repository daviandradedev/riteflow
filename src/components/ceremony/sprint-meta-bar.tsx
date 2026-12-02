"use client";

import Link from "next/link";
import { ArrowLeftRight, Calendar } from "lucide-react";
import { useLanguage } from "@/lib/contexts/language-context";
import { formatMilestoneLabel } from "@/lib/snapshots/store";
import type { SprintSnapshot } from "@/lib/snapshots/types";

export function SprintMetaBar({
  snapshot,
  isDraft,
  showChangeData = false,
}: {
  snapshot: SprintSnapshot;
  isDraft: boolean;
  showChangeData?: boolean;
}) {
  const { t } = useLanguage();
  const milestones = snapshot.payload.milestones;
  const activePeriod = milestones[0]
    ? formatMilestoneLabel(milestones[0].milestone)
    : snapshot.label;
  const priorPeriods = milestones
    .slice(1)
    .reverse()
    .map((ms) => formatMilestoneLabel(ms.milestone, true));

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border bg-surface-elevated/80 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
          <Calendar size={13} className="text-accent-text" aria-hidden="true" />
          {activePeriod}
        </span>

        {priorPeriods.map((period) => (
          <span
            key={period}
            className="hidden rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted sm:inline-flex"
          >
            {period}
          </span>
        ))}

        {priorPeriods.length > 0 ? (
          <span className="rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted sm:hidden">
            +{priorPeriods.length}
          </span>
        ) : null}

        {isDraft ? <span className="rf-pill">{t("daily.draftBadge")}</span> : null}
      </div>

      {showChangeData ? (
        <Link
          href="/evidence"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-bold text-foreground transition-colors hover:bg-accent-soft hover:text-accent-text"
        >
          <ArrowLeftRight size={12} aria-hidden="true" />
          {t("daily.backToData")}
        </Link>
      ) : null}
    </div>
  );
}
