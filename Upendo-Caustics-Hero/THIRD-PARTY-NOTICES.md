# Third-party notices

The caustics effect is a hand port, not a vendored file. No runtime CDN or network request is used.

## kokonutui Caustics Background v1.0.0

- Ported into: `caustics-hero.js` (WebGL2 shaders, renderer, shadow mask, ripple interaction), `template.css` (layout and colors)
- Original: `kokonut-caustics-background.tsx` (React), author @dorianbaffier
- Project: https://github.com/kokonut-labs/kokonutui
- Website: https://kokonutui.com
- License: MIT
- Changes: React and Tailwind removed; rewritten as ES5 vanilla JavaScript and scoped CSS; colors read from CSS custom properties; content and settings come from OpenContent; DOM hooks renamed to `data-oc-ch-*`; WebGL2 feature check and fallbacks for `roundRect`, `letterSpacing`, `ResizeObserver`, and `IntersectionObserver` added; the water floor can turn see-through (`uFloorAlpha`) over an optional background image.
- License text (verbatim from https://github.com/kokonut-labs/kokonutui/blob/main/LICENSE):

```text
MIT License

Copyright (c) 2025 kokonutUI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
