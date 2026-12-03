(function (window, document) {
    "use strict";
    var COOKIE_NAME = "oc-markdown-html-preferences", COOKIE_MAX_AGE = 2592000;
    var MODES = { editor: 1, split: 1, preview: 1 }, TABS = { html: 1, preview: 1 };
    var OPINIONS = { standard: 1, opinionated: 1, "highly-opinionated": 1 };
    function each(root, selector, fn) { var nodes = root.querySelectorAll(selector), i; for (i = 0; i < nodes.length; i++) fn(nodes[i]); }
    function formatHtml(html) {
        var saved = [];
        html = String(html || "").replace(/<pre>[\s\S]*?<\/pre>/gi, function (x) { saved.push(x); return "\u0000CODE" + (saved.length - 1) + "\u0000"; });
        html = html.replace(/>\s*</g, ">\n<");
        var depth = 0;
        html = html.split("\n").map(function (line) { var t = line.trim(); if (/^<\//.test(t)) depth = Math.max(0, depth - 1); var result = new Array(depth + 1).join("  ") + t; if (/^<[^!/][^>]*>$/.test(t) && !/<\/[^>]+>$/.test(t) && !/^<hr/i.test(t)) depth++; return result; }).join("\n");
        return html.replace(/\u0000CODE(\d+)\u0000/g, function (_, n) { return saved[parseInt(n, 10)] || ""; });
    }
    function validPreference(p) {
        p = p || {};
        return { mode: MODES[p.mode] ? p.mode : "split", tab: TABS[p.tab] ? p.tab : "html", opinion: OPINIONS[p.opinion] ? p.opinion : "standard" };
    }
    function writeCookie(p) { try { p = validPreference(p); document.cookie = COOKIE_NAME + "=" + encodeURIComponent(JSON.stringify(p)) + "; Max-Age=" + COOKIE_MAX_AGE + "; Path=/; SameSite=Lax; Secure"; } catch (e) {} }
    function readCookie() {
        try {
            var item = document.cookie.split(";").map(function (x) { return x.trim(); }).filter(function (x) { return x.indexOf(COOKIE_NAME + "=") === 0; })[0];
            if (!item) return null;
            var p = validPreference(JSON.parse(decodeURIComponent(item.slice(COOKIE_NAME.length + 1))));
            writeCookie(p);
            return p;
        } catch (e) { return null; }
    }
    function slugify(text, used) {
        var slug = String(text || "heading").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "heading";
        var base = slug, suffix = 2;
        while (used[slug]) slug = base + "-" + suffix++;
        used[slug] = true;
        return slug;
    }
    function transform(raw, opinion) {
        var holder = document.createElement("div"), used = {};
        holder.innerHTML = raw;
        if (opinion !== "standard") {
            each(holder, "h1,h2,h3,h4,h5,h6", function (node) { node.id = slugify(node.textContent, used); node.classList.add("fw-bold"); });
            each(holder, "p,ul,ol", function (node) { node.classList.add("mb-3"); });
            each(holder, "h1,h2,h3,h4,h5,h6", function (node) { node.classList.add("mb-3"); });
            each(holder, "table", function (node) { node.classList.add("table", "table-striped", "table-hover"); });
            each(holder, "pre", function (node) { node.classList.add("p-3", "bg-dark", "text-light", "rounded"); });
            each(holder, "code", function (node) { node.classList.add("font-monospace"); });
            each(holder, "blockquote", function (node) { node.classList.add("blockquote", "border-start", "border-4", "ps-3"); });
            each(holder, "a", function (node) { node.classList.add("link-primary"); });
        }
        if (opinion === "highly-opinionated") {
            each(holder, "h1,h2,h3,h4,h5,h6,p,ul,ol,table,pre,blockquote", function (node) { node.classList.add("oc-md-entrance"); });
            each(holder, "pre", function (node) { node.setAttribute("aria-label", "Code block"); });
        }
        return holder.innerHTML;
    }
    function init(root) {
        var source = root.querySelector("[data-oc-md-source]"), preview = root.querySelector("[data-oc-md-preview]"), output = root.querySelector("[data-oc-md-output]"), count = root.querySelector("[data-oc-md-count]"), status = root.querySelector("[data-oc-md-status]"), clear = root.querySelector("[data-oc-md-clear]"), copyButton = root.querySelector("[data-oc-md-copy]"), download = root.querySelector("[data-oc-md-download]"), editor;
        if (!source || !preview || !output || !count || !status || !window.TinyMDE || !window.marked || !window.DOMPurify) return false;
        editor = new window.TinyMDE.Editor({ textarea: source.id });
        function current() { return validPreference({ mode: root.getAttribute("data-oc-md-mode"), tab: root.getAttribute("data-oc-md-tab"), opinion: root.getAttribute("data-oc-md-opinion") }); }
        function save() { var p = current(); writeCookie(p); }
        function setMode(mode, persist) { var p = current(); p.mode = MODES[mode] ? mode : "split"; root.setAttribute("data-oc-md-mode", p.mode); each(root, "[data-oc-md-mode]", function (b) { var active = b.getAttribute("data-oc-md-mode") === p.mode; b.classList.toggle("is-active", active); b.setAttribute("aria-pressed", active ? "true" : "false"); }); if (persist) save(); }
        function setTab(tab, persist) { var p = current(); p.tab = TABS[tab] ? tab : "html"; root.setAttribute("data-oc-md-tab", p.tab); each(root, "[data-oc-md-tab]", function (b) { var active = b.getAttribute("data-oc-md-tab") === p.tab; b.classList.toggle("is-active", active); b.setAttribute("aria-selected", active ? "true" : "false"); b.tabIndex = active ? 0 : -1; }); each(root, "[data-oc-md-tab-panel]", function (panel) { var activePanel = panel.getAttribute("data-oc-md-tab-panel") === p.tab; panel.hidden = !activePanel; panel.setAttribute("aria-hidden", activePanel ? "false" : "true"); }); if (persist) save(); }
        function setOpinion(opinion, persist) { var p = current(); p.opinion = OPINIONS[opinion] ? opinion : "standard"; root.setAttribute("data-oc-md-opinion", p.opinion); each(root, "[data-oc-md-opinion]", function (b) { var active = b.getAttribute("data-oc-md-opinion") === p.opinion; b.classList.toggle("is-active", active); b.setAttribute("aria-pressed", active ? "true" : "false"); }); if (persist) { save(); update(); } }
        function update() {
            var value = editor.getContent(), words = value.trim() ? value.trim().split(/\s+/).length : 0, raw = window.marked.parse(value, { gfm: true, headerIds: false, mangle: false, headerPrefix: "", html: false }), transformed = transform(raw, current().opinion), html = formatHtml(window.DOMPurify.sanitize(transformed, { FORBID_TAGS: ["style", "script", "img", "svg", "iframe", "object", "embed", "form"], FORBID_ATTR: ["style", "onclick", "onerror"], ADD_ATTR: ["id", "class", "aria-label"], ALLOW_DATA_ATTR: false, ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|#|\/(?!\/)|\.\.?\/)/i }));
            preview.innerHTML = html; output.value = html; count.textContent = words + " words · " + value.length + " characters"; status.textContent = "Updated. Preferences may be saved; content is not saved or uploaded."; status.className = "oc-markdown-html__status"; setTab(current().tab, false);
        }
        function copy() { var done = function () { status.textContent = "HTML copied to the clipboard."; }; function fallback() { output.focus(); output.select(); try { document.execCommand("copy"); done(); } catch (e) { status.textContent = "Select the HTML output and copy it manually."; status.className += " is-error"; } } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(output.value).then(done, fallback); else fallback(); }
        each(root, "[data-oc-md-mode]", function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-oc-md-mode"), true); }); });
        each(root, "[data-oc-md-tab]", function (b) { b.addEventListener("click", function () { setTab(b.getAttribute("data-oc-md-tab"), true); }); });
        each(root, "[data-oc-md-opinion]", function (b) { b.addEventListener("click", function () { setOpinion(b.getAttribute("data-oc-md-opinion"), true); }); });
        editor.addEventListener("change", update); if (clear) clear.addEventListener("click", function () { editor.setContent(""); update(); status.textContent = "Cleared. Preferences were not changed."; }); if (copyButton) copyButton.addEventListener("click", copy);
        if (download) download.addEventListener("click", function () { var blob = new Blob(["<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><title>Markdown export</title></head><body>\n" + output.value + "\n</body></html>"], { type: "text/html;charset=utf-8" }), link = document.createElement("a"); link.href = window.URL.createObjectURL(blob); link.download = "markdown-export.html"; link.click(); window.setTimeout(function () { window.URL.revokeObjectURL(link.href); }, 0); status.textContent = "HTML download started."; });
        var prefs = readCookie() || { mode: "split", tab: "html", opinion: "standard" }; setMode(prefs.mode, false); setOpinion(prefs.opinion, false); setTab(prefs.tab, false); update(); return true;
    }
    function initAll() { var roots = document.querySelectorAll("[data-oc-markdown]"), i; for (i = 0; i < roots.length; i++) { if (roots[i].getAttribute("data-oc-md-ready") === "true") continue; try { if (init(roots[i])) roots[i].setAttribute("data-oc-md-ready", "true"); } catch (e) {} } }
    if (document.readyState === "complete") initAll(); else window.addEventListener("load", initAll);
}(window, document));
