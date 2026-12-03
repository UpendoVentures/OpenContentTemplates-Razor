/*
 * Upendo {{Title}}
 * Browser-only tool. Content never leaves the browser; only preferences may be stored in a cookie.
 * Derived from Upendo-GUID-Generator/guid-generator.js and Upendo-Markdown-to-HTML-Converter/markdown-to-html.js.
 * Replace {{name}} (kebab), {{abbr}} (data-hook abbreviation, e.g. "guid"), {{Title}}, and {{Global}}.
 */
(function (window, document) {
    "use strict";

    var STATUS_CLEAR_MS = 2500;

    /* ---------- Preferences (optional; delete this block if the tool has none) ---------- */

    var COOKIE_NAME = "oc-{{name}}-preferences";
    var COOKIE_MAX_AGE = 2592000; // 30 days

    // Whitelist every field. Never store user content here.
    function validPreference(p) {
        p = p || {};
        return { mode: p.mode === "advanced" ? "advanced" : "simple" };
    }

    function writePreference(p) {
        try {
            document.cookie = COOKIE_NAME + "=" + encodeURIComponent(JSON.stringify(validPreference(p))) +
                "; Max-Age=" + COOKIE_MAX_AGE + "; Path=/; SameSite=Lax; Secure";
        } catch (e) { }
    }

    function readPreference() {
        try {
            var parts = document.cookie.split(";");
            for (var i = 0; i < parts.length; i++) {
                var item = parts[i].trim();
                if (item.indexOf(COOKIE_NAME + "=") === 0) {
                    return validPreference(JSON.parse(decodeURIComponent(item.slice(COOKIE_NAME.length + 1))));
                }
            }
        } catch (e) { }
        return validPreference(null);
    }

    /* ---------- Pure logic (no DOM) ---------- */

    function compute(input) {
        return String(input || "");
    }

    /* ---------- UI ---------- */

    function initTool(root) {
        var status = root.querySelector("[data-oc-{{abbr}}-status]");
        var runButton = root.querySelector("[data-oc-{{abbr}}-run]");
        var statusTimer = null;

        if (!runButton) {
            return;
        }

        function setStatus(message, isError) {
            if (!status) {
                return;
            }
            window.clearTimeout(statusTimer);
            status.textContent = message; // textContent only; never innerHTML for messages
            status.classList.toggle("is-error", !!isError);
            if (message) {
                statusTimer = window.setTimeout(function () {
                    status.textContent = "";
                    status.classList.remove("is-error");
                }, STATUS_CLEAR_MS);
            }
        }

        function setEnabled(enabled) {
            var controls = root.querySelectorAll("button, input, select, textarea");
            for (var i = 0; i < controls.length; i++) {
                controls[i].disabled = !enabled;
            }
            root.setAttribute("aria-busy", enabled ? "false" : "true");
        }

        runButton.addEventListener("click", function () {
            setStatus("Done.");
        });

        // DNN wraps the page in one <form>; stop Enter in inputs from submitting it.
        root.addEventListener("keydown", function (event) {
            var target = event.target;
            if (event.key === "Enter" && target && target.tagName === "INPUT") {
                event.preventDefault();
            }
        });

        readPreference();
        setEnabled(true);
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-{{abbr}}-tool]");
        for (var i = 0; i < roots.length; i++) {
            if (roots[i].getAttribute("data-oc-{{abbr}}-ready") === "true") {
                continue; // one init per module instance
            }
            roots[i].setAttribute("data-oc-{{abbr}}-ready", "true");
            initTool(roots[i]);
        }
    }

    // Expose pure logic for testing and reuse.
    window.{{Global}} = { compute: compute };

    if (document.readyState === "complete") {
        initAll();
    } else {
        window.addEventListener("load", initAll);
    }
})(window, document);
