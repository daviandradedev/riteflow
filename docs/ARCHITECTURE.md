# Riteflow architecture

**Riteflow** is an evidence-first sprint ritual workspace for Scrum teams.

Tagline: *Run sprint rituals with board data, real context, and trackable team decisions.*

## Product spine

```
Evidence → Ceremony (+ Context) → Loop → Wrap-up Brief
```

| Layer | Job | Non-goal |
|-------|-----|----------|
| **Evidence** | Turn board exports / manual rows into immutable sprint snapshots and exports (HTML/PDF/CSV/JSON) | Performance scoreboard |
| **Ceremony** | Run Daily, Retro (with off-board sprint context), and Planning playbooks fed by the latest snapshot | Sticky-only retro clones |
| **Loop** | Capture hypotheses with target system metrics and verify them on the next snapshot | Individual ranking |

## Why this is different

Most tools pick one corner: facilitation (EasyRetro), flow analytics (ActionableAgile), or async standup (Geekbot). Riteflow closes the missing loop: **board signal + off-board context → facilitated decision → measurable follow-up → next sprint verification**.

## Senior design decisions

See `docs/adr/` for the full record. Summary:

1. **One product, connected stages** - not isolated utilities. The differentiator is the join across all 7 steps.
2. **Blameless metrics policy** - system signals only across time (aging, bottleneck share, carryover, new vs carried). No cross-sprint person leaderboards.
3. **Board-agnostic Evidence** - CSV/PDF/manual first; live Jira/GitLab APIs are a later adapter behind the same snapshot schema.
4. **Local-first snapshots** - browser storage works without login via a shared cached store factory (`createWorkspaceStore`); hub auth unlocks cloud sync later, not report generation.
5. **Off-board sprint context** - impediments, external dependencies, priority shifts, and leadership feedback recorded in Retro flow directly into Planning and the Wrap-up Brief.
6. **Follow-ups are first-class** - every Retro decision names a metric key and direction; Loop evaluates it against newer sprints.
7. **International product surface** - English source, `en`/`pt` UI, WCAG 2.2 AA (`axe-core`), hub SSO - the same contract as other daviandrade.dev apps.

## Module map

| Route | Module |
|-------|--------|
| `/` | Redirects to `/evidence` |
| `/evidence` | Import board CSV/PDF, enter items manually, or manage workspace backups |
| `/report` | Sprint health score (0-100), charts, blameless workload view, and PDF/HTML/CSV/JSON exports |
| `/daily` | Persisted standup agenda from aging and queue-stuck items with filters and copy action |
| `/retro` | Board signals, off-board sprint context notes, guided questions, and follow-up creation |
| `/loop` | Follow-up tracker verified automatically against newer sprints |
| `/planning` | Capacity simulator, carried sprint context, active follow-ups, and carryover guardrails |
| `/compare` | Cross-sprint system trends and shareable Markdown Sprint Wrap-up Brief |

## Data contracts

- `ReportPayload` - analyzed sprint view (cards, charts, summaries, aging items, detail).
- `SprintSnapshot` - immutable Evidence record (`id`, `createdAt`, `label`, `sourceFiles`, `metrics`, `payload`).
- `SprintContextNote` - `{ id, category, summary, createdAt }` keyed per snapshot.
- `Hypothesis` - `{ id, title, metric, direction, baseline, note, sourceSnapshotId, status, verifiedAt, verifiedValue }`.
- `WorkspacePayload` - versioned sync/backup envelope bundling `snapshots`, `hypotheses`, `retroAnswers`, `sprintContext`, `dailyDiscussed`, `planningTargets`, and `deletedSnapshotIds`.

## Growth path

1. **Guest local-first** - snapshots, ceremony state, sprint context, and follow-ups in browser storage.
2. **Workspace JSON & Wrap-up Brief** - export/import workspace backups and copy/download Markdown stakeholder briefs.
3. **Hub sync** - `GET/PUT /api/workspace` merges into `riteflow_workspace` when auth DB is configured (ADR 006).
4. **Board adapters** - future Jira/GitLab importers emit the same `ReportPayload`.
5. **Shared team boards** - collaborative layer on top of the workspace payload while Ceremony playbooks stay unchanged.
