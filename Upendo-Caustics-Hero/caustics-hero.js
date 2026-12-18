/*
 * Upendo Caustics Hero
 * WebGL2 pool-floor caustics behind a hero headline. Decorative only; nothing is stored or sent.
 * Ported from kokonutui "Caustics Background" v1.0.0 by @dorianbaffier.
 * Copyright (c) 2025 kokonutUI. MIT License; full notice in THIRD-PARTY-NOTICES.md.
 * https://github.com/kokonut-labs/kokonutui
 * Without WebGL2 (or with JavaScript off) the section keeps its flat water color.
 */
(function (window, document) {
    "use strict";

    // Ripples alive at once. A new one replaces the oldest.
    var RIPPLES = 12;
    // How far apart the caustic cells are, in px.
    var CELL = 150;
    // Where the floor shadow lands, from the thing that casts it, in px.
    var SHADOW_X = 16;
    var SHADOW_Y = 30;
    var SHADOW_BLUR = 7;
    // Moving the pointer faster than this (px/ms) leaves a wake.
    var WAKE_SPEED = 0.25;
    var WAKE_EVERY = 70;
    // Frame time used for the still image when motion is reduced.
    var STILL_TIME = 8;

    var VERTEX = [
        "#version 300 es",
        "in vec2 aPos;",
        "out vec2 vUv;",
        "void main() {",
        "  vUv = aPos * 0.5 + 0.5;",
        "  gl_Position = vec4(aPos, 0.0, 1.0);",
        "}"
    ].join("\n");

    var FRAGMENT = [
        "#version 300 es",
        "precision highp float;",
        "in vec2 vUv;",
        "out vec4 o;",
        "uniform vec2 uRes;",
        "uniform float uTime;",
        "uniform vec4 uRipples[" + RIPPLES + "];",
        "uniform sampler2D uMask;",
        "uniform vec3 uWater;",
        "uniform vec3 uLight;",
        "uniform float uFloorAlpha;",
        "uniform vec2 uShadow;",
        "const float TAU = 6.28318530718;",
        "vec2 hash(vec2 p) {",
        "  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));",
        "  return fract(sin(p) * 43758.5453);",
        "}",
        // The bright web of light on a pool floor: the edges between drifting cells.
        "float caustic(vec2 p, float t) {",
        "  vec2 q = p;",
        "  p += 0.34 * vec2(sin(p.y * 1.3 + t * 0.9), cos(p.x * 1.1 - t * 0.7));",
        "  p += 0.12 * vec2(sin(p.y * 3.1 - t), cos(p.x * 2.7 + t * 1.2));",
        "  vec2 n = floor(p);",
        "  vec2 f = fract(p);",
        "  float f1 = 8.0;",
        "  float f2 = 8.0;",
        "  for (int j = -1; j <= 1; j++) {",
        "    for (int i = -1; i <= 1; i++) {",
        "      vec2 g = vec2(float(i), float(j));",
        "      vec2 o = 0.5 + 0.42 * sin(t + TAU * hash(n + g));",
        "      vec2 r = g + o - f;",
        "      float d = dot(r, r);",
        "      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }",
        "    }",
        "  }",
        "  float edge = sqrt(f2) - sqrt(f1);",
        "  float line = pow(1.0 - smoothstep(0.0, 0.14, edge), 2.0);",
        "  float halo = 1.0 - smoothstep(0.0, 0.32, edge);",
        "  float glint = 0.6 + 0.4 * sin(q.x * 0.55 + t * 0.6) * cos(q.y * 0.45 - t * 0.5);",
        "  return (line * 0.85 + halo * 0.18) * glint;",
        "}",
        "void main() {",
        "  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;",
        "  vec2 bend = vec2(0.0);",
        "  float focus = 0.0;",
        "  for (int k = 0; k < " + RIPPLES + "; k++) {",
        "    vec4 r = uRipples[k];",
        "    float age = uTime - r.z;",
        "    if (r.w <= 0.0 || age < 0.0 || age > 4.0) { continue; }",
        "    vec2 d = px - r.xy;",
        "    float dist = length(d);",
        "    float x = dist - age * 240.0;",
        "    float env = r.w * exp(-age * 0.8) * exp(-x * x / 2600.0) / (1.0 + dist * 0.002);",
        "    bend += (d / max(dist, 1.0)) * sin(x * 0.085) * env * 26.0;",
        "    focus += cos(x * 0.085) * env;",
        "  }",
        "  vec2 uv = (px + bend) / " + CELL + ".0;",
        "  float t = uTime * 0.5;",
        "  float c = caustic(uv, t);",
        "  c = max(c, caustic(uv * 1.9 + 7.3, t * 0.8 + 3.0) * 0.22);",
        "  c = clamp(c * (1.0 + focus * 1.2) + focus * 0.4, 0.0, 1.0);",
        // Whatever floats on the surface blocks the light under it.
        "  vec2 sway = vec2(sin(uTime * 0.7), cos(uTime * 0.55)) * 2.5;",
        "  vec2 s = (px - uShadow - bend * 1.4 - sway) / uRes;",
        "  float shade = texture(uMask, s).r;",
        "  vec3 floorColor = uWater * (1.0 - shade * 0.08);",
        "  float lit = c * (1.0 - shade * 0.9);",
        "  vec3 col = mix(floorColor, uLight, lit);",
        // Below 1 the floor turns see-through, so a background image shows under the water.
        // Light stays solid, and shadows darken the image a little.
        "  float a = clamp(mix(uFloorAlpha + shade * (1.0 - uFloorAlpha) * 0.5, 1.0, lit), 0.0, 1.0);",
        "  o = vec4(col * a, a);",
        "}"
    ].join("\n");

    /* ---------- WebGL ---------- */

    function compile(gl, type, source) {
        var shader = gl.createShader(type);
        if (!shader) {
            return null;
        }
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    // Parses any CSS color by painting it into one pixel.
    function toRgb(color, probe) {
        probe.clearRect(0, 0, 1, 1);
        probe.fillStyle = "#000";
        probe.fillStyle = color;
        probe.fillRect(0, 0, 1, 1);
        var d = probe.getImageData(0, 0, 1, 1).data;
        return [d[0] / 255, d[1] / 255, d[2] / 255];
    }

    function createWater(gl) {
        var vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
        var fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
        var program = gl.createProgram();
        if (!(vertex && fragment && program)) {
            return null;
        }
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.bindAttribLocation(program, 0, "aPos");
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            return null;
        }

        function at(name) {
            return gl.getUniformLocation(program, name);
        }
        var u = {
            res: at("uRes"),
            time: at("uTime"),
            ripples: at("uRipples"),
            mask: at("uMask"),
            water: at("uWater"),
            light: at("uLight"),
            floorAlpha: at("uFloorAlpha"),
            shadow: at("uShadow")
        };

        var quad = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        var mask = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, mask);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));

        gl.useProgram(program);
        gl.uniform1i(u.mask, 0);
        gl.uniform2f(u.shadow, SHADOW_X, SHADOW_Y);

        return {
            resize: function (w, h, cssW, cssH) {
                gl.viewport(0, 0, w, h);
                gl.uniform2f(u.res, cssW, cssH);
            },
            setMask: function (source) {
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, mask);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
            },
            setColors: function (water, light, floorAlpha) {
                gl.uniform3f(u.water, water[0], water[1], water[2]);
                gl.uniform3f(u.light, light[0], light[1], light[2]);
                gl.uniform1f(u.floorAlpha, floorAlpha);
            },
            setRipples: function (data) {
                gl.uniform4fv(u.ripples, data);
            },
            draw: function (time) {
                gl.uniform1f(u.time, time);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            }
        };
    }

    /* ---------- Shadow mask ---------- */

    // Paints every floating element ([data-oc-ch-shadow]) into a soft mask for the floor shadow.
    function drawMask(canvas, root) {
        var rect = root.getBoundingClientRect();
        canvas.width = Math.max(1, Math.round(rect.width));
        canvas.height = Math.max(1, Math.round(rect.height));
        var ctx = canvas.getContext("2d");
        if (!ctx) {
            return;
        }
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.filter = "blur(" + SHADOW_BLUR + "px)";
        ctx.fillStyle = "white";

        var items = root.querySelectorAll("[data-oc-ch-shadow]");
        for (var i = 0; i < items.length; i++) {
            var el = items[i];
            var box = el.getBoundingClientRect();
            var x = box.left - rect.left;
            var y = box.top - rect.top;
            var style = window.getComputedStyle(el);

            if (el.getAttribute("data-oc-ch-shadow") === "text") {
                ctx.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
                if ("letterSpacing" in ctx) {
                    ctx.letterSpacing = style.letterSpacing;
                }
                ctx.textBaseline = "alphabetic";
                var word = el.textContent || "";
                var m = ctx.measureText(word);
                var ascent = m.fontBoundingBoxAscent || parseFloat(style.fontSize) * 0.8;
                var descent = m.fontBoundingBoxDescent || parseFloat(style.fontSize) * 0.2;
                ctx.fillText(word, x, y + (box.height + ascent - descent) / 2);
            } else {
                var radius = parseFloat(style.borderTopLeftRadius) || 0;
                ctx.beginPath();
                if (ctx.roundRect) {
                    ctx.roundRect(x, y, box.width, box.height, Math.min(radius, box.height / 2));
                } else {
                    ctx.rect(x, y, box.width, box.height);
                }
                ctx.fill();
            }
        }
    }

    /* ---------- Instance ---------- */

    function initHero(root) {
        var canvas = root.querySelector("[data-oc-ch-canvas]");
        if (!canvas || !window.WebGL2RenderingContext) {
            return;
        }
        // Alpha (premultiplied) lets an optional background image show under the water.
        var gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
        var probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        var water = gl ? createWater(gl) : null;
        if (!(probe && water)) {
            return;
        }

        var interactive = root.getAttribute("data-oc-ch-interactive") !== "false";
        var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
        var reduceMotion = !!(motionQuery && motionQuery.matches);
        var maskCanvas = document.createElement("canvas");
        var ripples = new Float32Array(RIPPLES * 4);
        var born = window.performance.now();
        var next = 0;
        var raf = 0;
        var onScreen = true;
        var visible = true;
        var colorKey = "";
        var width = 0;
        var height = 0;
        var hand = { x: 0, y: 0, t: 0, wake: 0 };

        function clock() {
            return (window.performance.now() - born) / 1000;
        }

        function drop(x, y, strength) {
            ripples.set([x, y, clock(), strength], next * 4);
            next = (next + 1) % RIPPLES;
            water.setRipples(ripples);
        }

        // Colors come from the CSS custom properties, so theme or scheme changes follow along.
        function readColors() {
            var style = window.getComputedStyle(root);
            var w = style.getPropertyValue("--oc-ch-water").trim() || style.backgroundColor;
            var l = style.getPropertyValue("--oc-ch-light").trim() || "#ffffff";
            var alpha = parseFloat(style.getPropertyValue("--oc-ch-floor-alpha"));
            if (isNaN(alpha)) {
                alpha = 1;
            }
            alpha = Math.min(1, Math.max(0, alpha));
            var key = w + "|" + l + "|" + alpha;
            if (key === colorKey) {
                return false;
            }
            colorKey = key;
            water.setColors(toRgb(w, probe), toRgb(l, probe), alpha);
            return true;
        }

        function build() {
            var rect = root.getBoundingClientRect();
            width = rect.width;
            height = rect.height;
            if (width < 2 || height < 2) {
                return;
            }
            var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            water.resize(canvas.width, canvas.height, width, height);
            drawMask(maskCanvas, root);
            water.setMask(maskCanvas);
            water.draw(reduceMotion ? STILL_TIME : clock());
        }

        function frame() {
            raf = 0;
            if (!visible) {
                return;
            }
            water.draw(clock());
            raf = window.requestAnimationFrame(frame);
        }

        function start() {
            if (!raf && visible && !reduceMotion) {
                raf = window.requestAnimationFrame(frame);
            }
        }

        function updateVisibility() {
            visible = onScreen && document.visibilityState === "visible";
            start();
        }

        readColors();
        water.setRipples(ripples);
        build();
        canvas.classList.add("is-ready");
        start();

        // One drop shortly after load, so the water shows it can be touched.
        window.setTimeout(function () {
            if (!reduceMotion && interactive) {
                drop(width * 0.68, height * 0.3, 1.1);
            }
        }, 500);

        // Web fonts can land after the first mask; draw it again when they do.
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(build);
        }

        if (window.ResizeObserver) {
            new window.ResizeObserver(build).observe(root);
        } else {
            window.addEventListener("resize", build);
        }

        // A tab coming back must not wake a hero that's scrolled away.
        if (window.IntersectionObserver) {
            new window.IntersectionObserver(function (entries) {
                onScreen = entries[0].isIntersecting;
                updateVisibility();
            }).observe(root);
        }
        document.addEventListener("visibilitychange", updateVisibility);

        // Follow light/dark changes. Only checked while the hero is on screen.
        window.setInterval(function () {
            if (visible && readColors() && (reduceMotion || !raf)) {
                water.draw(reduceMotion ? STILL_TIME : clock());
            }
        }, 500);

        if (!interactive || reduceMotion) {
            return;
        }

        function local(event) {
            var rect = root.getBoundingClientRect();
            return { x: event.clientX - rect.left, y: event.clientY - rect.top };
        }

        root.addEventListener("pointermove", function (event) {
            var p = local(event);
            var now = event.timeStamp;
            var dt = Math.max(1, now - hand.t);
            var speed = Math.hypot(p.x - hand.x, p.y - hand.y) / dt;
            // A quick pass over the water leaves a trail of small rings.
            if (hand.t && speed > WAKE_SPEED && now - hand.wake > WAKE_EVERY) {
                drop(p.x, p.y, Math.min(0.45, speed * 0.25));
                hand.wake = now;
            }
            hand.x = p.x;
            hand.y = p.y;
            hand.t = now;
        });

        root.addEventListener("pointerleave", function () {
            hand.t = 0;
        });

        root.addEventListener("pointerdown", function (event) {
            var target = event.target;
            if (target && target.closest && target.closest("a, button, input, select, textarea")) {
                return;
            }
            var p = local(event);
            drop(p.x, p.y, 1.4);
        });
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-ch-root]");
        for (var i = 0; i < roots.length; i++) {
            if (roots[i].getAttribute("data-oc-ch-ready") === "true") {
                continue; // one init per module instance
            }
            roots[i].setAttribute("data-oc-ch-ready", "true");
            try {
                initHero(roots[i]);
            } catch (e) {
                // Decorative effect: on any failure keep the flat water color.
            }
        }
    }

    if (document.readyState === "complete") {
        initAll();
    } else {
        window.addEventListener("load", initAll);
    }
})(window, document);
