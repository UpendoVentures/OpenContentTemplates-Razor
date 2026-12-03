---
name: opencontent-new-template
description: "Trigger: new template, scaffold template, create OpenContent template, add Upendo template. Scaffold a new Upendo-* OpenContent Razor template folder from canonical starter files."
license: Apache-2.0
metadata:
  author: "Will Strohl"
  version: "1.0"
---

## Activation Contract

Use when creating a new template folder in this repository. Do not use to edit an existing template; use `opencontent-template-review` and `opencontent-editor-metadata` instead.

## Hard Rules

- Follow `OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md`; it wins over this skill.
- Folder name: `Upendo-<Title-Kebab-Case>` at repo root. Never edit other template folders.
- File names are lowercase: `template.cshtml`, `template.css`, `<name>.js`.
- Keep the manifest key spelled `editWitoutPostback` (OpenContent's own misspelling; every manifest in the repo uses it). Never "fix" it.
- Keep the `@using` set, `@inherits Satrabel.OpenContent.Components.OpenContentWebPage`, and `TemplateHelper.HideAdminBorder(Dnn.Module.ModuleID, Dnn.Module.TabID);` exactly as in the asset.
- IDs: `sectionId = "oc-<name>-" + moduleId`; child IDs `@(sectionId)-<part>`. Classes: BEM `oc-<name>__<element>`, state via `is-*`.
- Spacing goes through the `GetSpacingClass` whitelist helper; never echo raw settings into `class`.
- Legacy Razor and pre-C# 6 syntax only (no `?.`, `$""`, `nameof`, expression-bodied members); the DNN runtime rejects C# 6+.
- No per-template README, packages, or build artifacts in the folder.

## Decision Gates

| Condition | Action |
|---|---|
| Tool runs in the browser (has JS) | Keep `RegisterScript("<name>.js")`, then apply `opencontent-client-tool` |
| Content-only template | Delete the `RegisterScript` comment line; no JS file |
| Template needs editable content fields | Add them to `schema.json`/`options.json`/`data.json` via `opencontent-editor-metadata` |
| Logic may already exist in RunsOnUpendoCore | Use the Core helper; add a local `@functions` helper only if unique |

## Execution Steps

1. Pick `<name>` (kebab, e.g. `guid-generator`) and `<Title>` (e.g. `GUID Generator`).
2. Create `Upendo-<Title-Kebab-Case>/` and copy every file in `assets/` into it.
3. Replace `{{name}}` and `{{Title}}` in all copied files; confirm no `{{` remains.
4. Write the markup inside `oc-<name>__card`: semantic elements, labels, `<img loading="lazy" decoding="async" alt="...">`.
5. Ensure every `Model.*` and `Model.Settings.*` the template reads has a matching key in `schema.json` or `template-schema.json`, and vice versa.
6. Validate every JSON file parses.
7. Run `opencontent-template-review` on the new folder.

## Output Contract

Return: folder path, files created, `<name>`/`<Title>` used, gates taken, and the review findings summary.

## References

- `../../../OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md` — primary rules.
- `assets/` — starter files derived from `../../../Upendo-GUID-Generator/`.
- `../../../Upendo-GUID-Generator/template.cshtml` — canonical complete example.
- `../opencontent-client-tool/SKILL.md`, `../opencontent-editor-metadata/SKILL.md`, `../opencontent-template-review/SKILL.md`.
