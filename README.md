# Riteflow

A closed-loop sprint ritual workspace that turns board data and off-board team context into focused ceremonies and a shareable **Sprint Wrap-up Brief**.

Live app: [riteflow.daviandrade.dev](https://riteflow.daviandrade.dev)

---

## English

### What it does

Most teams either run retrospectives on memory alone or build dashboards nobody opens during meetings. Riteflow connects real board signals and off-board sprint context across every sprint ritual in one guided flow:

```
Data → Report → Daily → Retro → Follow-ups → Planning → Wrap-up Brief
```

- **Import or demo data (`/evidence`):** Upload board CSV/PDF exports, enter items manually, or explore a realistic 3-sprint sample pack in one click.
- **Flow diagnosis & report (`/report`):** Get an automatic 0-100 Flow Health score, bottleneck and aging breakdowns, blameless workload view, and HTML/PDF/CSV/JSON exports.
- **Daily agenda (`/daily`):** Review aging and queue-stuck items ranked by flow risk, filter by assignee or bottleneck, check off discussed items, and copy the agenda.
- **Fact-and-context retro (`/retro`):** Combine board metrics with off-board sprint context (blockers, external dependencies, priority shifts, leadership feedback), answer guided questions, and turn decisions into measurable follow-ups.
- **Follow-up tracker (`/loop`):** Track agreed actions across sprints and verify whether the target metric actually improved in the next cycle.
- **Grounded Planning (`/planning`):** Weigh carry-over load, recorded sprint context, and active follow-ups in an interactive capacity simulator before committing new scope.
- **Wrap-up Brief & trends (`/compare`):** Compare system trends across sprints (zero people rankings) and copy or download a Markdown **Sprint Wrap-up Brief** ready for Slack, Notion, or Confluence.

Works immediately in the browser without login. Optional sign-in via [auth.daviandrade.dev](https://auth.daviandrade.dev) syncs the workspace across devices via PostgreSQL. Consumes [`@daviandrade/ui`](https://www.npmjs.com/package/@daviandrade/ui) ([GitHub](https://github.com/daviandradedev/daviandrade-ui) · [Storybook](https://ui.daviandrade.dev)), authored by Davi Andrade, for shared UI primitives, theming, and WCAG 2.2 AA accessibility.

### Stack

Next.js 16 · React 19 · TypeScript · `@daviandrade/ui` · Tailwind CSS 4 · Chart.js · pdfmake · Better Auth SSO · PostgreSQL · Vitest · axe-core · EN/PT · WCAG 2.2 AA

### Run locally

```bash
git clone https://github.com/daviandradedev/riteflow.git
cd riteflow
pnpm install
cp .env.example .env.local
pnpm dev
```

Open [http://localhost:3300](http://localhost:3300). Auth and database variables are optional for local use.

### Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start dev server on port 3300 |
| `pnpm check-types` | Run TypeScript type checking |
| `pnpm lint` | Run ESLint (including `jsx-a11y`) |
| `pnpm test` | Run unit, flow, translation parity, and `axe-core` tests |
| `pnpm build` | Production build |

More architecture notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/adr/](docs/adr/).

---

## Português

### O que faz

Muitas equipes conduzem retrospectivas só na memória ou mantêm dashboards que ninguém usa nas reuniões. O Riteflow conecta os dados reais do board e o contexto fora do board em um fluxo contínuo de ponta a ponta:

```
Dados → Relatório → Daily → Retrospectiva → Combinados → Planning → Fechamento
```

- **Dados ou demonstração (`/evidence`):** Importe planilhas CSV/PDF do board, cadastre itens manualmente ou explore 3 sprints de exemplo com um clique.
- **Diagnóstico e relatório (`/report`):** Índice automático de Saúde do Fluxo (0-100), gargalos por coluna, itens atrasados, visão sem ranking de pessoas e exportação em HTML, PDF, CSV e JSON.
- **Pauta da Daily (`/daily`):** Itens atrasados ou travados em fila priorizados por risco, com filtros por responsável, marcação de itens discutidos e cópia rápida da pauta.
- **Retrospectiva com fatos e contexto (`/retro`):** Combine métricas do board com ocorrências fora do board (bloqueios técnicos, dependências externas, mudanças de prioridade, feedbacks), registre a síntese da conversa e crie combinados mensuráveis.
- **Combinados do time (`/loop`):** Acompanhe as melhorias combinadas e confira na sprint seguinte se o indicador escolhido evoluiu.
- **Planning realista (`/planning`):** Considere itens herdados, contexto registrado na Retrospectiva e combinados ativos em um simulador de capacidade antes de assumir novo escopo.
- **Fechamento e evolução (`/compare`):** Compare tendências entre sprints (sem ranking de pessoas) e copie ou baixe o **Resumo de Fechamento em Markdown** pronto para Slack, Notion ou Confluence.

Funciona direto no navegador sem conta. O login opcional em [auth.daviandrade.dev](https://auth.daviandrade.dev) sincroniza o workspace entre dispositivos via PostgreSQL. Consome o design system [`@daviandrade/ui`](https://www.npmjs.com/package/@daviandrade/ui) ([GitHub](https://github.com/daviandradedev/daviandrade-ui) · [Storybook](https://ui.daviandrade.dev)), criado por Davi Andrade, para componentes compartilhados, temas e acessibilidade WCAG 2.2 AA.

### Stack

Next.js 16 · React 19 · TypeScript · `@daviandrade/ui` · Tailwind CSS 4 · Chart.js · pdfmake · Better Auth SSO · PostgreSQL · Vitest · axe-core · PT/EN · WCAG 2.2 AA

### Rodar localmente

```bash
git clone https://github.com/daviandradedev/riteflow.git
cd riteflow
pnpm install
cp .env.example .env.local
pnpm dev
```

Abra [http://localhost:3300](http://localhost:3300). As variáveis de autenticação e banco são opcionais para uso local.

### Scripts

| Comando | Descrição |
| --- | --- |
| `pnpm dev` | Sobe o servidor local na porta 3300 |
| `pnpm check-types` | Valida tipagem TypeScript |
| `pnpm lint` | Roda ESLint (incluindo `jsx-a11y`) |
| `pnpm test` | Roda testes unitários, fluxo completo, paridade de traduções e `axe-core` |
| `pnpm build` | Gera o build de produção |

Mais detalhes de arquitetura em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) e [docs/adr/](docs/adr/).
