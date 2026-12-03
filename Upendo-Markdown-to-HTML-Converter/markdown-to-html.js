(function (window, document) {
    "use strict";
    var COOKIE_NAME = "oc-markdown-html-preferences", COOKIE_MAX_AGE = 2592000;
    var MODES = { editor: 1, split: 1, preview: 1 }, TABS = { html: 1, preview: 1 };
    var OPINIONS = { standard: 1, opinionated: 1, "highly-opinionated": 1 };
    // Container tags drive indentation; hr is a void block that only needs its own line.
    var BLOCK_TAGS = "h[1-6]|p|ul|ol|li|table|thead|tbody|tfoot|tr|th|td|blockquote|div", ALL_BLOCK_TAGS = BLOCK_TAGS + "|hr";
    var BEFORE_OPEN = new RegExp("\\s*(<(?:" + ALL_BLOCK_TAGS + ")\\b)", "gi"), BEFORE_CLOSE = new RegExp(">\\s*(<\\/(?:" + BLOCK_TAGS + ")\\b)", "gi");
    var AFTER_BLOCK = new RegExp("(<\\/?(?:" + ALL_BLOCK_TAGS + ")\\b[^>]*>)\\s*(?=<)", "gi");
    var OPEN_TAG = new RegExp("<(?:" + BLOCK_TAGS + ")\\b", "gi"), CLOSE_TAG = new RegExp("<\\/(?:" + BLOCK_TAGS + ")\\b", "gi"), LEADING_CLOSE = new RegExp("^<\\/(?:" + BLOCK_TAGS + ")\\b", "i");
    function each(root, selector, fn) { var nodes = root.querySelectorAll(selector), i; for (i = 0; i < nodes.length; i++) fn(nodes[i]); }
    function formatHtml(html) {
        var saved = [];
        html = String(html || "").replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, function (x) { saved.push(x); return "\u0000CODE" + (saved.length - 1) + "\u0000"; });
        // Break lines only around block-level tags so whitespace between inline elements is never added or removed.
        html = html.replace(BEFORE_OPEN, "\n$1").replace(BEFORE_CLOSE, ">\n$1").replace(AFTER_BLOCK, "$1\n");
        var depth = 0;
        html = html.split("\n").filter(function (line) { return line.trim(); }).map(function (line) {
            var t = line.trim(), lead = LEADING_CLOSE.test(t) ? 1 : 0, opens = (t.match(OPEN_TAG) || []).length, closes = (t.match(CLOSE_TAG) || []).length, result;
            depth = Math.max(0, depth - lead);
            result = new Array(depth + 1).join("  ") + t;
            depth = Math.max(0, depth + opens - (closes - lead));
            return result;
        }).join("\n");
        return html.replace(/\u0000CODE(\d+)\u0000/g, function (_, n) { return saved[parseInt(n, 10)] || ""; });
    }
    function validPreference(p) {
        p = p || {};
        return { mode: MODES[p.mode] ? p.mode : "split", tab: TABS[p.tab] ? p.tab : "preview", opinion: OPINIONS[p.opinion] ? p.opinion : "standard", links: p.links === true };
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
    var FORM_PROBE = document.createElement("form");
    function slugify(text, used) {
        var slug = String(text || "heading").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "heading";
        // DOMPurify strips ids that clash with document/form properties (e.g. "title"), so avoid those names.
        if (slug in document || slug in FORM_PROBE) slug += "-section";
        var base = slug, suffix = 2;
        while (used[slug]) slug = base + "-" + suffix++;
        used[slug] = true;
        return slug;
    }
    var URI_PATTERN = /^(?:(?:https?|mailto):|#|\/(?!\/)|\.\.?\/)/i, FORBIDDEN_TAGS = ["style", "script", "svg", "iframe", "object", "embed", "form"];
    // Images are only allowed in the opinionated styles; Standard keeps the original no-image, no-network output.
    function sanitize(html, allowImages) {
        return window.DOMPurify.sanitize(html, {
            FORBID_TAGS: allowImages ? FORBIDDEN_TAGS : FORBIDDEN_TAGS.concat("img"),
            FORBID_ATTR: ["style", "onclick", "onerror"],
            ADD_ATTR: ["id", "class", "aria-label", "target", "rel", "loading", "decoding", "tabindex", "scope"],
            // A custom ALLOWED_URI_REGEXP is also applied to non-URL attribute values, so plain-value attributes must be marked URI-safe.
            ADD_URI_SAFE_ATTR: ["target", "rel", "loading", "decoding", "tabindex", "scope", "type", "align", "start", "colspan", "rowspan"],
            ALLOW_DATA_ATTR: false,
            ALLOWED_URI_REGEXP: URI_PATTERN
        });
    }
    // Expects already-sanitized HTML. Parsing happens inside an inert <template> so nothing loads or executes.
    function transform(clean, opinion, links) {
        var template = document.createElement("template"), holder, used = {}, highly = opinion === "highly-opinionated";
        template.innerHTML = clean;
        holder = template.content;
        if (opinion !== "standard") {
            each(holder, "h1,h2,h3,h4,h5,h6", function (node) { node.id = slugify(node.textContent, used); node.classList.add("fw-bold"); });
            each(holder, "p,ul,ol", function (node) { node.classList.add("mb-3"); });
            each(holder, "h1,h2,h3,h4,h5,h6", function (node) { node.classList.add("mb-3"); });
            each(holder, "table", function (node) { node.classList.add("table", "table-striped", "table-hover"); });
            each(holder, "pre", function (node) { node.classList.add("p-3", "bg-dark", "text-light", "rounded"); });
            each(holder, "code", function (node) { node.classList.add("font-monospace"); });
            each(holder, "blockquote", function (node) { node.classList.add("blockquote", "border-start", "border-4", "ps-3"); });
            each(holder, "a", function (node) { node.classList.add("link-primary"); });
            each(holder, "img", function (node) { node.classList.add("img-fluid", highly ? "shadow" : "shadow-sm"); });
        }
        if (highly) {
            // Scrollable code blocks must be keyboard reachable; header cells get explicit scope.
            each(holder, "pre", function (node) { node.setAttribute("aria-label", "Code block"); node.setAttribute("tabindex", "0"); });
            each(holder, "thead th", function (node) { node.setAttribute("scope", "col"); });
            each(holder, "img", function (node) { node.setAttribute("loading", "lazy"); node.setAttribute("decoding", "async"); if (!node.hasAttribute("alt")) node.setAttribute("alt", ""); });
        }
        if (links) {
            // Only external links open in a new tab; in-page (#) and relative links keep normal navigation.
            each(holder, "a[href]", function (node) {
                if (!/^https?:/i.test(node.getAttribute("href"))) return;
                node.setAttribute("target", "_blank");
                node.setAttribute("rel", "noopener noreferrer");
                if (highly) { var hint = document.createElement("span"); hint.className = "visually-hidden"; hint.textContent = " (opens in a new tab)"; node.appendChild(hint); }
            });
        }
        return template.innerHTML;
    }
    var MAX_FILE_BYTES = 2097152, UNDO_MS = 8000, FLASH_MS = 2000;
    var IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
    function escapeHtml(text) { return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
    function highlightAttributes(attributes) {
        var out = "", last = 0, match, pattern = /([^\s=]+)(?:=("[^"]*"))?/g;
        while ((match = pattern.exec(attributes))) {
            out += escapeHtml(attributes.slice(last, match.index)) + '<span class="oc-markdown-html__hl-attr">' + escapeHtml(match[1]) + "</span>";
            if (match[2]) out += '=<span class="oc-markdown-html__hl-value">' + escapeHtml(match[2]) + "</span>";
            last = pattern.lastIndex;
        }
        return out + escapeHtml(attributes.slice(last));
    }
    // Builds display markup for the HTML source view. Every piece of the source is escaped, so it renders as text.
    function highlightHtml(html) {
        var out = "", last = 0, match, pattern = /<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g;
        while ((match = pattern.exec(html))) {
            out += escapeHtml(html.slice(last, match.index)) + '<span class="oc-markdown-html__hl-punct">&lt;' + match[1] + '</span><span class="oc-markdown-html__hl-tag">' + match[2] + "</span>" + highlightAttributes(match[3]) + '<span class="oc-markdown-html__hl-punct">&gt;</span>';
            last = pattern.lastIndex;
        }
        return out + escapeHtml(html.slice(last));
    }
    function downloadText(text, fileName, type) {
        var link = document.createElement("a");
        link.href = window.URL.createObjectURL(new Blob([text], { type: type }));
        link.download = fileName;
        link.click();
        window.setTimeout(function () { window.URL.revokeObjectURL(link.href); }, 1000);
    }
    function copyWithSelection(prepare) {
        var holder = prepare(), selection = window.getSelection(), range = document.createRange(), ok = false;
        document.body.appendChild(holder);
        try {
            if (holder.select) holder.select(); else { range.selectNodeContents(holder); selection.removeAllRanges(); selection.addRange(range); }
            ok = document.execCommand("copy");
        } catch (e) { ok = false; }
        if (selection) selection.removeAllRanges();
        document.body.removeChild(holder);
        return ok;
    }
    function offscreen(node) { node.setAttribute("aria-hidden", "true"); node.style.position = "fixed"; node.style.left = "-9999px"; node.style.top = "0"; return node; }
    function init(root) {
        function q(selector) { return root.querySelector(selector); }
        var source = q("[data-oc-md-source]"), preview = q("[data-oc-md-preview]"), output = q("[data-oc-md-output]"), count = q("[data-oc-md-count]"), status = q("[data-oc-md-status]");
        var clear = q("[data-oc-md-clear]"), copyButton = q("[data-oc-md-copy]"), copyRichButton = q("[data-oc-md-copy-rich]"), download = q("[data-oc-md-download]"), downloadMd = q("[data-oc-md-download-md]");
        var openButton = q("[data-oc-md-open]"), fileInput = q("[data-oc-md-file]"), exampleButton = q("[data-oc-md-example]"), editorPanel = q("[data-oc-md-editor-panel]");
        var advanced = q("[data-oc-md-advanced]"), styleChip = q("[data-oc-md-style-chip]"), styleName = q("[data-oc-md-style-name]"), cheatSheet = q(".oc-markdown-html__cheatsheet");
        var linkToggle = q("[data-oc-md-link-attributes]"), commandBar = q("[data-oc-md-commandbar]"), editor, currentHtml = "", undo = null, example;
        if (!source || !preview || !output || !count || !status || !window.TinyMDE || !window.marked || !window.DOMPurify) return false;
        example = source.value;
        editor = new window.TinyMDE.Editor({ textarea: source.id });
        if (commandBar && window.TinyMDE.CommandBar) { try { new window.TinyMDE.CommandBar({ element: commandBar, editor: editor }); } catch (e) { commandBar.hidden = true; } }
        // TinyMDE hides the textarea and edits a contenteditable surface instead; give that surface the accessible name.
        var surface = editor.e || (source.parentNode && source.parentNode.querySelector("[contenteditable=true]")), sourceLabel = q("label[for='" + source.id + "']");
        if (surface) {
            surface.setAttribute("role", "textbox");
            surface.setAttribute("aria-multiline", "true");
            if (sourceLabel && sourceLabel.id) surface.setAttribute("aria-labelledby", sourceLabel.id); else surface.setAttribute("aria-label", "Markdown source");
        }
        if (IS_MAC) {
            each(root, "[data-oc-md-kbd]", function (kbd) { kbd.textContent = "⌘" + kbd.getAttribute("data-oc-md-kbd"); });
            each(root, "[title*='Ctrl+']", function (el) { el.title = el.title.replace(/Ctrl\+/g, "⌘"); });
        }
        // Usage events carry only the action name and a setting value; never any content.
        function track(action, detail) {
            var payload = { event: "oc_markdown_html", action: action };
            if (detail) payload.detail = detail;
            try {
                if (Array.isArray(window.dataLayer)) window.dataLayer.push(payload);
                root.dispatchEvent(new CustomEvent("oc-markdown-html:action", { bubbles: true, detail: payload }));
            } catch (e) { }
        }
        function say(message, isError) { status.textContent = message; status.className = "oc-markdown-html__status" + (isError ? " is-error" : ""); }
        function label(button) { return button.querySelector("[data-oc-md-label]"); }
        function flash(button, text) {
            var target = label(button);
            if (!target) return;
            if (!button.hasAttribute("data-oc-md-original")) button.setAttribute("data-oc-md-original", target.textContent);
            window.clearTimeout(button.ocFlashTimer);
            target.textContent = text;
            button.classList.add("is-done");
            button.ocFlashTimer = window.setTimeout(function () { target.textContent = button.getAttribute("data-oc-md-original"); button.classList.remove("is-done"); }, FLASH_MS);
        }
        function cancelUndo() {
            if (!undo) return;
            window.clearTimeout(undo.timer);
            undo.label.textContent = undo.original;
            undo.button.title = undo.title;
            undo.button.classList.remove("is-undo");
            undo = null;
        }
        function offerUndo(button, previous, message) {
            cancelUndo();
            var target = label(button);
            if (!target || !previous.trim()) { say(message); return; }
            undo = { button: button, label: target, original: target.textContent, title: button.title, previous: previous, timer: window.setTimeout(cancelUndo, UNDO_MS) };
            target.textContent = "Undo";
            button.title = "Restore the text you had before";
            button.classList.add("is-undo");
            say(message + " Select Undo within 8 seconds to restore your previous text.");
        }
        // Returns true when the click was an Undo and has been handled.
        function handleUndo(button) {
            if (!undo || undo.button !== button) return false;
            var previous = undo.previous;
            cancelUndo();
            editor.setContent(previous);
            update();
            say("Your previous text was restored.");
            track("undo");
            return true;
        }
        function replaceContent(text, button, message) {
            var previous = editor.getContent();
            editor.setContent(text);
            update();
            offerUndo(button, previous === text ? "" : previous, message);
        }
        function current() { return validPreference({ mode: root.getAttribute("data-oc-md-mode"), tab: root.getAttribute("data-oc-md-tab"), opinion: root.getAttribute("data-oc-md-opinion"), links: root.getAttribute("data-oc-md-links") === "true" }); }
        function save() { writeCookie(current()); }
        function setMode(mode, persist) { var p = current(); p.mode = MODES[mode] ? mode : "split"; root.setAttribute("data-oc-md-mode", p.mode); each(root, "[data-oc-md-mode]", function (b) { var active = b.getAttribute("data-oc-md-mode") === p.mode; b.classList.toggle("is-active", active); b.classList.toggle("active", active); b.setAttribute("aria-pressed", active ? "true" : "false"); }); if (persist) save(); }
        function setTab(tab, persist) { var p = current(); p.tab = TABS[tab] ? tab : "preview"; root.setAttribute("data-oc-md-tab", p.tab); each(root, "[data-oc-md-tab]", function (b) { var active = b.getAttribute("data-oc-md-tab") === p.tab; b.classList.toggle("is-active", active); b.classList.toggle("active", active); b.setAttribute("aria-selected", active ? "true" : "false"); b.tabIndex = active ? 0 : -1; }); each(root, "[data-oc-md-tab-panel]", function (panel) { var activePanel = panel.getAttribute("data-oc-md-tab-panel") === p.tab; panel.hidden = !activePanel; panel.setAttribute("aria-hidden", activePanel ? "false" : "true"); }); each(root, "[data-oc-md-tab-heading]", function (heading) { heading.hidden = heading.getAttribute("data-oc-md-tab-heading") !== p.tab; }); if (persist) save(); }
        function setOpinion(opinion, persist) {
            var p = current();
            p.opinion = OPINIONS[opinion] ? opinion : "standard";
            root.setAttribute("data-oc-md-opinion", p.opinion);
            each(root, "[data-oc-md-opinion]", function (b) {
                var active = b.getAttribute("data-oc-md-opinion") === p.opinion;
                b.classList.toggle("is-active", active); b.classList.toggle("active", active);
                b.setAttribute("aria-pressed", active ? "true" : "false");
                if (active && styleName) styleName.textContent = b.getAttribute("data-oc-md-opinion-name") || b.textContent;
            });
            if (persist) { save(); update(); }
        }
        function setLinks(enabled, persist) { root.setAttribute("data-oc-md-links", enabled ? "true" : "false"); if (linkToggle) linkToggle.checked = !!enabled; if (persist) { save(); update(); } }
        function update() {
            var value = editor.getContent(), words = value.trim() ? value.trim().split(/\s+/).length : 0, raw = window.marked.parse(value, { gfm: true, headerIds: false, mangle: false, headerPrefix: "" }), p = current(), allowImages = p.opinion !== "standard";
            currentHtml = formatHtml(sanitize(transform(sanitize(raw, allowImages), p.opinion, p.links), allowImages));
            preview.innerHTML = currentHtml;
            output.innerHTML = highlightHtml(currentHtml);
            count.textContent = words + " words · " + value.length + " characters";
            say("Updated. Preferences may be saved; content is not saved or uploaded.");
            setTab(p.tab, false);
        }
        function copyHtml() {
            function done() { flash(copyButton, "✓ Copied"); say("HTML copied to the clipboard."); track("copy_html"); }
            function fallback() {
                if (copyWithSelection(function () { var area = offscreen(document.createElement("textarea")); area.value = currentHtml; return area; })) done();
                else say("Copy was blocked by the browser. Open the HTML tab and copy it manually.", true);
            }
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(currentHtml).then(done, fallback); else fallback();
        }
        function copyRich() {
            function done() { flash(copyRichButton, "✓ Copied"); say("Formatted text copied. Paste it into an email, document, or editor."); track("copy_rich_text"); }
            function fallback() {
                if (copyWithSelection(function () { var holder = offscreen(document.createElement("div")); holder.innerHTML = currentHtml; return holder; })) done();
                else say("Copy was blocked by the browser. Open the Preview tab and copy it manually.", true);
            }
            if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
                navigator.clipboard.write([new window.ClipboardItem({ "text/html": new Blob([currentHtml], { type: "text/html" }), "text/plain": new Blob([preview.innerText || preview.textContent || ""], { type: "text/plain" }) })]).then(done, fallback);
            } else fallback();
        }
        function downloadHtml() {
            downloadText("<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><title>Markdown export</title></head><body>\n" + currentHtml + "\n</body></html>", "markdown-export.html", "text/html;charset=utf-8");
            flash(download, "✓");
            say("HTML download started.");
            track("download_html");
        }
        function readFile(file) {
            if (!file) return;
            if (!/\.(md|markdown|txt)$/i.test(file.name) && !/^text\//.test(file.type)) { say("Please choose a Markdown (.md) or text file.", true); return; }
            if (file.size > MAX_FILE_BYTES) { say("That file is larger than 2 MB. Please choose a smaller file.", true); return; }
            var reader = new FileReader();
            reader.onload = function () { replaceContent(String(reader.result || ""), openButton, "Opened " + file.name + "."); track("open_file"); };
            reader.onerror = function () { say("The file could not be read.", true); };
            reader.readAsText(file);
        }
        each(root, "[data-oc-md-mode]", function (b) { b.addEventListener("click", function () { setMode(b.getAttribute("data-oc-md-mode"), true); track("view_change", current().mode); }); });
        each(root, "[data-oc-md-tab]", function (b) { b.addEventListener("click", function () { setTab(b.getAttribute("data-oc-md-tab"), true); track("tab_change", current().tab); }); });
        var tabList = q("[role=tablist]");
        if (tabList) tabList.addEventListener("keydown", function (e) {
            var tabs = Array.prototype.slice.call(tabList.querySelectorAll("[data-oc-md-tab]")), index = tabs.indexOf(document.activeElement), next;
            if (index < 0) return;
            if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (index + 1) % tabs.length;
            else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
            else if (e.key === "Home") next = 0;
            else if (e.key === "End") next = tabs.length - 1;
            else return;
            e.preventDefault();
            setTab(tabs[next].getAttribute("data-oc-md-tab"), true);
            tabs[next].focus();
        });
        each(root, "[data-oc-md-opinion]", function (b) { b.addEventListener("click", function () { setOpinion(b.getAttribute("data-oc-md-opinion"), true); track("style_change", current().opinion); }); });
        if (linkToggle) linkToggle.addEventListener("change", function () { setLinks(linkToggle.checked, true); track("link_attributes", linkToggle.checked ? "on" : "off"); });
        editor.addEventListener("change", update);
        if (clear) clear.addEventListener("click", function () { if (handleUndo(clear)) return; replaceContent("", clear, "Cleared."); track("clear"); });
        if (exampleButton) exampleButton.addEventListener("click", function () { if (handleUndo(exampleButton)) return; replaceContent(example, exampleButton, "Example loaded."); track("load_example"); });
        if (openButton && fileInput) {
            openButton.addEventListener("click", function () { if (handleUndo(openButton)) return; fileInput.value = ""; fileInput.click(); });
            fileInput.addEventListener("change", function () { readFile(fileInput.files && fileInput.files[0]); });
        }
        if (editorPanel) {
            editorPanel.addEventListener("dragover", function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0) { e.preventDefault(); editorPanel.classList.add("is-dragover"); } });
            editorPanel.addEventListener("dragleave", function (e) { if (!editorPanel.contains(e.relatedTarget)) editorPanel.classList.remove("is-dragover"); });
            editorPanel.addEventListener("drop", function (e) { editorPanel.classList.remove("is-dragover"); if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); readFile(e.dataTransfer.files[0]); } });
        }
        if (copyButton) copyButton.addEventListener("click", copyHtml);
        if (copyRichButton) copyRichButton.addEventListener("click", copyRich);
        if (download) download.addEventListener("click", downloadHtml);
        if (downloadMd) downloadMd.addEventListener("click", function () { downloadText(editor.getContent(), "markdown-export.md", "text/markdown;charset=utf-8"); flash(downloadMd, "✓"); say("Markdown download started."); track("download_md"); });
        if (styleChip && advanced) styleChip.addEventListener("click", function () {
            advanced.open = true;
            advanced.scrollIntoView({ block: "nearest" });
            var active = advanced.querySelector("[data-oc-md-opinion].is-active");
            if (active) active.focus();
        });
        if (advanced) advanced.addEventListener("toggle", function () { if (advanced.open) track("advanced_open"); });
        if (cheatSheet) cheatSheet.addEventListener("toggle", function () { if (cheatSheet.open) track("cheat_sheet_open"); });
        // Capture phase so the editor does not also act on these shortcuts (for example, inserting a line on Ctrl+Enter).
        root.addEventListener("keydown", function (e) {
            if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); copyHtml(); }
            else if ((e.key === "s" || e.key === "S") && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); downloadHtml(); }
        }, true);
        var prefs = readCookie() || validPreference(); setMode(prefs.mode, false); setOpinion(prefs.opinion, false); setLinks(prefs.links, false); setTab(prefs.tab, false); update(); return true;
    }
    function initAll() { var roots = document.querySelectorAll("[data-oc-markdown]"), i; for (i = 0; i < roots.length; i++) { if (roots[i].getAttribute("data-oc-md-ready") === "true") continue; try { if (init(roots[i])) roots[i].setAttribute("data-oc-md-ready", "true"); } catch (e) {} } }
    if (document.readyState === "complete") initAll(); else window.addEventListener("load", initAll);
}(window, document));
