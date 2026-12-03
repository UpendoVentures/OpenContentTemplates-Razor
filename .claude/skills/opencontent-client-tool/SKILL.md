---
name: opencontent-client-tool
description: "Trigger: client-side tool, browser tool, generator, converter, template JavaScript, vendor library. Build browser-only utility templates with safe, accessible vanilla JS."
license: Apache-2.0
metadata:
  author: "Will Strohl"
  version: "1.0"
---

## Activation Contract

Use when a template ships its own JavaScript for an in-browser utility (generator, converter, calculator) or adds a third-party script. Scaffold the folder first with `opencontent-new-template`.

## Hard Rules

- Vanilla JS in one IIFE: `(function (window, document) { "use strict"; ... })(window, document);`. No frameworks, no globals except one optional test API object.
- Init on `load` (or immediately if `readyState === "complete"`); guard re-init per root with a `data-oc-<abbr>-ready` flag; support multiple module instances.
- DOM hooks are `data-oc-<abbr>-*` attributes; never hook on CSS classes or IDs.
- Server markup renders controls `disabled` and the root `aria-busy="true"`; JS enables them and sets `aria-busy="false"`.
- Include a `<noscript>` message and a `role="status" aria-live="polite"` region; write messages with `textContent`.
- Keep ARIA truthful: `aria-pressed` on toggle buttons, `aria-expanded` + `aria-controls` on disclosures, `visually-hidden` labels for unlabeled inputs.
- Prevent Enter in inputs from submitting the DNN page form.
- Never upload or store user content. Preferences only, in a whitelisted cookie: `Path=/; SameSite=Lax; Secure`.
- Third-party code: pinned, self-hosted files in the template folder (no CDN), recorded in `THIRD-PARTY-NOTICES.md` (version, source URL, license, SHA-256).
- Rendering user-provided HTML/Markdown: sanitize with DOMPurify before any `innerHTML`; parse in an inert `<template>`.

## Decision Gates

| Condition | Action |
|---|---|
| Tool has no preferences | Delete the cookie block from `assets/tool.js` |
| Tool renders user HTML | Add DOMPurify + notices; follow `markdown-to-html.js` `sanitize()` |
| Clipboard copy | Use `navigator.clipboard` when `isSecureContext`, else `execCommand` fallback (see `guid-generator.js`) |

## Execution Steps

1. Copy `assets/tool.js` to `<folder>/<name>.js`; replace `{{name}}`, `{{abbr}}`, `{{Title}}`, `{{Global}}`.
2. Register it in `template.cshtml` with `RegisterScript("<name>.js");` after vendor scripts.
3. Add matching `data-oc-<abbr>-*` hooks, `disabled`, `aria-busy="true"`, status region, and `<noscript>` to the markup.
4. Put pure logic in DOM-free functions; expose them on the test API object.
5. Add vendor files and `THIRD-PARTY-NOTICES.md` if any library is used.
6. Run `opencontent-template-review`.

## Output Contract

Return: JS file path, hooks prefix, vendor libraries with versions, storage used (none or cookie name), and review result.

## References

- `assets/tool.js` — skeleton.
- `../../../Upendo-GUID-Generator/guid-generator.js` — init, enable, status, clipboard, Enter guard.
- `../../../Upendo-GUID-Generator/template.cshtml` — disabled/aria-busy markup, disclosure, noscript.
- `../../../Upendo-Password-Generator/template.cshtml` — `visually-hidden` label, `role="switch"`.
- `../../../Upendo-Password-Generator/password-generator.js` — no-storage tool.
- `../../../Upendo-Markdown-to-HTML-Converter/markdown-to-html.js` — cookie preferences, DOMPurify `sanitize()`, `aria-pressed`.
- `../../../Upendo-Markdown-to-HTML-Converter/THIRD-PARTY-NOTICES.md` — notices format.
- `../../../OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md` — Security and Accessibility sections.
