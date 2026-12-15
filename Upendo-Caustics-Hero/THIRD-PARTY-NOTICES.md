# Third-party notices

The caustics effect is a hand port, not a vendored file. No runtime CDN or network request is used.

## kokonutui Caustics Background v1.0.0

- Ported into: `caustics-hero.js` (WebGL2 shaders, renderer, shadow mask, ripple interaction), `template.css` (layout and colors)
- Original: `kokonut-caustics-background.tsx` (React), author @dorianbaffier
- Project: https://github.com/kokonut-labs/kokonutui
- Website: https://kokonutui.com
- License: MIT
- Changes: React and Tailwind removed; rewritten as ES5 vanilla JavaScript and scoped CSS; colors read from CSS custom properties; content and settings come from OpenContent; DOM hooks renamed to `data-oc-ch-*`; WebGL2 feature check and fallbacks for `roundRect`, `letterSpacing`, `ResizeObserver`, and `IntersectionObserver` added.
