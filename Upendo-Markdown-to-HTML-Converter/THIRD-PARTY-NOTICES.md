# Third-party notices

The converter self-hosts the following pinned upstream distribution assets. They are loaded only from the template's local files; no runtime CDN or network request is used.

## TinyMDE v0.2.35

- Files: `tiny-mde.js` (minified release JavaScript), `tiny-mde.css` (minified release CSS)
- Project: https://github.com/jefago/tiny-markdown-editor
- Release: https://github.com/jefago/tiny-markdown-editor/releases/tag/v0.2.35
- Release archive: `tiny-mde.v0.2.35.zip`
- License: MIT
- SHA-256 (`tiny-mde.js`): `8e98801619155d374e06927b635fc9edfa551195fca30411af6fdb7adaca3a01`
- SHA-256 (`tiny-mde.css`): `ccdba910ff9beb03f429593233103d6b1e7305d88eba06a705e109e12f50210b`

## marked v4.3.0

- File: `marked.js` (`package/lib/marked.umd.js` from the npm packed distribution)
- Project: https://github.com/markedjs/marked
- Package archive: https://registry.npmjs.org/marked/-/marked-4.3.0.tgz
- License: MIT
- npm SHA-1: `796362821b019f734054582038b116481b456cf3`
- SHA-256 (embedded file): `0fa8bb1eaf15ccc5fa6b2dbdabf2603466a197f5b176efffd9831b425d821821`

## DOMPurify v3.1.6

- File: `purify.js` (`package/dist/purify.min.js` from the npm packed distribution)
- Project: https://github.com/cure53/DOMPurify
- Package archive: https://registry.npmjs.org/dompurify/-/dompurify-3.1.6.tgz
- License: Apache-2.0 OR MPL-2.0
- npm SHA-1: `43c714a94c6a7b8801850f82e756685300a027e2`
- SHA-256 (embedded file): `c0845096a7c4a6741f362ac506c94c1c7d27dc603bcc1bf64a587f76f2dbe3a1`

The converter passes `html: false` to marked and then sanitizes the resulting HTML with DOMPurify. Its sanitizer configuration forbids raw executable/container tags, images, inline style, data attributes, and unsafe URL schemes while retaining the converter's safe link behavior.
