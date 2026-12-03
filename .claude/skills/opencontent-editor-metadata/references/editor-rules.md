# Editor metadata rules (durable copy)

Captured from `odd/tasks/template-editor-guidance.md` (untracked task log) and verified against committed template files. This file keeps the rules available if `odd/` is never committed.

## Origin specs (paraphrased)

- Module anchor fields use the exact validation pattern `^$|^[a-zA-Z0-9\\-]+$` (JSON-escaped form).
- Apply the anchor pattern only where `ModuleAnchor` already exists. Never add anchor support to a template that lacks it.
- Every supported field in `options.json` and `template-options.json` gets helper text written for end users, not technologists.
- Helper text uses plain, middle-school-level English with no jargon. Improve existing helper text when it can be clearer.
- Every Font Awesome reference uses `https://fontawesome.com/v5/search?ic=free-collection`.
- Where an example icon applies, use `fas fa-heartbeat` as the placeholder.

## Verified file patterns

ModuleAnchor (`schema.json`), as in `Upendo-GUID-Generator/schema.json`:

```json
"ModuleAnchor": { "type": "string", "title": "Module Anchor", "pattern": "^$|^[a-zA-Z0-9\\-]+$" }
```

Font Awesome icon field (`options.json`), as in `BS5-Conditional-Modal-Popups/options.json` and `DNN-Messages/options.json`:

```json
"Icon": {
  "type": "text",
  "placeholder": "fas fa-heartbeat",
  "helper": "Optional. Enter a Font Awesome icon name, such as <code>fas fa-heartbeat</code> or <code>fas fa-briefcase</code>. <a href=\"https://fontawesome.com/v5/search?ic=free-collection\" target=\"_blank\" rel=\"noopener noreferrer\">Browse free icons on FontAwesome.com</a>."
}
```

Spacing select (`template-schema.json` + `template-options.json`), as in `Upendo-GUID-Generator/`:

- Schema: `"type": "string"`, `"enum": ["mt-0", ..., "mt-5", "mt-auto"]`, `"default": "mt-5"`; same for `mb`, `pt`, `pb`.
- Options: `"type": "select"`, `"optionLabels"` identical to the enum, `"removeDefaultNone": true`, plus `helper`.
- Template reads them through the `GetSpacingClass` whitelist, defaulting to `*-5`.

## Known legacy drift

- Some `builder.json` files still link `https://fontawesome.com/icons?d=gallery`. Treat as drift to normalize only when the task covers that template.
