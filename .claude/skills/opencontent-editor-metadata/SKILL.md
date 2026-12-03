---
name: opencontent-editor-metadata
description: "Trigger: schema.json, options.json, editor fields, helper text, ModuleAnchor, spacing options, Font Awesome field. Write or repair OpenContent editor metadata."
license: Apache-2.0
metadata:
  author: "Will Strohl"
  version: "1.0"
---

## Activation Contract

Use when adding, renaming, or repairing editor fields in `schema.json`/`options.json`/`data.json` or `template-schema.json`/`template-options.json`/`template-data.json`, or when improving editor helper text.

## Hard Rules

- Schema properties and options `fields` keys match one-to-one, and both match what `template.cshtml` reads (`Model.X` -> `schema.json`; `Model.Settings.X` -> `template-schema.json`).
- `ModuleAnchor` pattern is exactly `"^$|^[a-zA-Z0-9\\-]+$"`, and only where `ModuleAnchor` already exists. Never add anchor support as a new feature.
- Spacing fields (`MarginTop`, `MarginBottom`, `PaddingTop`, `PaddingBottom`): schema `enum` `<p>-0..<p>-5, <p>-auto`, `default` `<p>-5`; options `type: select`, `optionLabels` identical to the enum, `removeDefaultNone: true`.
- Every supported field gets a `helper` for end users: plain, middle-school-level English, no jargon. Improve weak existing helpers.
- Font Awesome fields: link only `https://fontawesome.com/v5/search?ic=free-collection`; placeholder `fas fa-heartbeat`.
- Links inside helpers use `target="_blank" rel="noopener noreferrer"`.
- Update `data.json`/`template-data.json` defaults when keys change. Keep every file valid JSON.
- Do not change template markup or behavior from this skill.

## Decision Gates

| Condition | Action |
|---|---|
| Template has no `ModuleAnchor` | Leave it absent |
| Field is read by template but missing from schema | Add schema + options + data entry |
| Schema key not read by template | Report it; remove only if the task asks |
| Field type cannot show a helper (e.g. hidden) | Skip the helper |

## Execution Steps

1. Read `template.cshtml` and list every `Model.*` and `Model.Settings.*` read.
2. Read the schema/options/data pairs; diff keys against step 1.
3. Apply the Hard Rules to each field, copying exact patterns from `references/editor-rules.md`.
4. Validate all JSON parses and keys match across schema, options, and data.

## Output Contract

Return per template: fields added/changed/removed, helpers written, key mismatches left unresolved, and JSON validation result.

## References

- `references/editor-rules.md` — durable rules and verified snippets.
- `../../../odd/tasks/template-editor-guidance.md` — origin task specs (untracked; may be absent).
- `../../../Upendo-GUID-Generator/schema.json`, `options.json`, `template-schema.json`, `template-options.json` — canonical pairs.
- `../../../BS5-Conditional-Modal-Popups/options.json` — Font Awesome field example.
- `../../../OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md` — Runtime model and change surface checklist.
