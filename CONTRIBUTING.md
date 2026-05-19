# Contributing to LabLog

Thanks for your interest. This guide covers the essentials for getting a PR merged.

## Before you start

Read [`AGENTS.md`](./AGENTS.md) — it has project-specific rules that override defaults.

## Setup

```bash
git clone https://github.com/YOUR_USERNAME/lablog.git
cd lablog
pnpm install
cp .env.example .env   # optional — only for cloud OCR
pnpm dev
```

## Quality gates (required before PR)

- [ ] `pnpm build` — must produce a single `dist/index.html` without TS errors
- [ ] `pnpm lint` — zero warnings
- [ ] Manual flow: crear proyecto → dictado/texto → formulario → checklist → firma → PDF export
- [ ] Bilingüe: every user-visible string has a key in both `TR.es` and `TR.en` in `src/i18n/`
- [ ] Signed entries remain immutable — never mutate `signed: true` rows

## Absolute rules

| Rule | Why |
|------|-----|
| No backend, no fetch to external URLs in core logic | App must work 100% offline |
| Output must be a single HTML file | Core value proposition |
| Arrow functions everywhere | Project convention |
| Code comments in English | Consistency across contributors |
| Never animate React state — use refs + GSAP | Avoid React reconciler conflicts |

## Pull request checklist

- Target branch: `main`
- Title: imperative mood, ≤ 72 chars (`Add voice command "cancelar"`, not `Added...`)
- Description: what changed and why — link any related issue
- Keep PRs small and focused — one concern per PR

## Reporting bugs

Use the [bug report template](.github/ISSUE_TEMPLATE/bug_report.md).  
Include: browser + version, OS, steps to reproduce, expected vs actual behavior.
