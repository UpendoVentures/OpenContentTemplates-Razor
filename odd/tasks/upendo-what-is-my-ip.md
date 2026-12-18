# Upendo What Is My IP
Browser-only OpenContent utility template for showing a visitor's public IP and approximate location.
Production implementation follows the approved Signal Card prototype and existing template conventions.

## Specs
1. **S1 — Template identity:** "Template Name:  Upendo-What-Is-My-Ip"
2. **S2 — Lookup:** "browser-only lookup" and "Make the endpoint configurable"
3. **S3 — Feature scope:** "Summary plus map" using "OpenStreetMap"
4. **S4 — Editable cards:** "Each of these bottom cards should be editable content. (Allow us to add a collection of cards, but only pull the top 3)"
5. **S5 — Card links:** "Include the ability to link the card (entire card clickable), if a URL is supplied."
6. **S6 — Template settings:** "Be sure to include the ongoing template settings that are included with most templates, including: selectable background color (with supporting CSS), animation level, and margin/padding."
7. **S7 — OpenStreetMap credentials:** "If an API key is required for OpenStreetMap, include a new template setting to save and use."
8. **S8 — Exclusions:** "Don't include anything about other DNS or WHOIS tools. I don't know yet if I'll be adding any of those."
9. **S9 — Prototype direction:** "I prefer the Signal Card prototype."
10. **S10 — Accessibility and runtime:** The template must follow the repository development guide, OpenContent metadata pairing, browser utility accessibility hooks, and legacy Razor compatibility.

## Tasks
- T1 (S1-S3, S8-S10): Scaffold the template and implement the Signal Card structure, lookup configuration, map, and runtime states. Commit: 45164d1.
- T2 (S4-S5): Add editable card collection metadata, top-three rendering, and optional whole-card links. Commit: 45164d1.
- T3 (S6-S7): Add standard template settings, supporting CSS, and conditional map credential setting only if the chosen map implementation requires it. Commit: 45164d1.
- T4 (S1-S10): Validate metadata, Razor/JavaScript/CSS structure, accessibility, and run template review. Commit: 45164d1.

## Log
- L1: Love it. Build it, please.
- L2: The visitor selected the Signal Card prototype and requested configurable browser-side lookup rather than assuming an IP provider. Standard OpenStreetMap embedding does not require an API key, so no OSM key field is planned unless implementation evidence shows one is needed.
- L3: Implemented and reviewed in commit 45164d1. This feature is a complete standalone slice; the branch already contains other unrelated work and the combined branch delta exceeds the preferred review size, so publishing should use a focused commit or PR slice rather than the accumulated branch.
