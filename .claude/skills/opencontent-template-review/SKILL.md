---
name: opencontent-template-review
description: "Trigger: review template, check template change, template QA, before commit, audit OpenContent template. Review a template change against the development guide checklist."
license: Apache-2.0
metadata:
  author: "Will Strohl"
  version: "1.0"
---

## Activation Contract

Use after creating or changing any template folder, or when asked to review/audit one. Review only; do not fix unless asked.

## Hard Rules

- The checklist is `OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md` lines 60-71; apply every item. Do not restate it in output.
- Review the changed files plus every companion file in the same folder.
- Legacy Razor (guide lines 29-31): flag ASP.NET Core Razor (`@model`, `@inject`, tag helpers, `@page`) and C# 6+ syntax (`?.`, `$"..."`, `nameof`, expression-bodied members). The DNN runtime rejects C# 6+; always BLOCKER.
- Every `Model.*`/`Model.Settings.*` read has a schema key, and every schema key maps to an options field.
- Every `<img>` has `loading="lazy"`, `decoding="async"`, and correct `alt` (empty for decorative).
- Accessibility per guide lines 42-49: labels, keyboard, truthful `aria-*`, status regions, no color-only state.
- Security per guide lines 34-40: no secrets, no unscoped IDs, no `Html.Raw` of editor or user input without a Core sanitizer; settings echoed into `class`/`id` pass a whitelist.
- Reuse `RunsOnUpendoCore` helpers before local logic (guide lines 56-58).
- Flag new `README*`, packages, build output, or stray files in a template folder (guide line 32, 71). Pre-existing ones are follow-ups, not blockers.
- Client JS: apply `opencontent-client-tool` Hard Rules. Metadata: apply `opencontent-editor-metadata` Hard Rules.
- Never edit files during review.

## Decision Gates

| Finding | Severity |
|---|---|
| Security exposure, runtime-breaking syntax, invalid JSON, schema/read mismatch | BLOCKER |
| Accessibility failure, missing img attributes, guide rule violation | MAJOR |
| Naming/casing drift, weak helper text, style inconsistency | MINOR |
| Issue existed before this change | FOLLOW-UP |

## Execution Steps

1. Identify the change (`git diff --name-only` / `git status`) and the affected template folders.
2. Read every file in each affected folder.
3. Check each Hard Rule and each checklist item; record evidence with file and line.
4. Parse every JSON file.
5. Classify each finding with the severity table.

## Output Contract

Return a findings list, one line each: `<severity> | <path>:<line> | <rule (guide line or skill)> | <finding> | <suggested fix>`. End with a verdict: `PASS` (no BLOCKER/MAJOR) or `CHANGES REQUESTED`, plus checklist items confirmed.

## References

- `../../../OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md` — checklist (lines 60-71) and rules.
- `../opencontent-client-tool/SKILL.md` — JS rules.
- `../opencontent-editor-metadata/SKILL.md` — metadata rules.
- `../../../Upendo-GUID-Generator/` — reference template for comparison.
