(function (window, document) {
    "use strict";

    function init(root) {
        if (!root || root.getAttribute("data-oc-xlh-ready") === "true") {
            return;
        }
        root.setAttribute("data-oc-xlh-ready", "true");

        var lens = root.querySelector("[data-oc-xlh-lens]");
        if (!lens) {
            return;
        }

        var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reducedMotion) {
            root.classList.add("is-active");
            root.style.setProperty("--oc-xlh-x", "50%");
            root.style.setProperty("--oc-xlh-y", "50%");
            return;
        }

        function move(event) {
            var bounds = root.getBoundingClientRect();
            if (!bounds.width || !bounds.height) {
                return;
            }
            var x = ((event.clientX - bounds.left) / bounds.width) * 100;
            var y = ((event.clientY - bounds.top) / bounds.height) * 100;
            root.style.setProperty("--oc-xlh-x", Math.max(0, Math.min(100, x)) + "%");
            root.style.setProperty("--oc-xlh-y", Math.max(0, Math.min(100, y)) + "%");
            root.classList.add("is-active");
        }

        function leave() {
            root.classList.remove("is-active");
        }

        root.addEventListener("pointermove", move);
        root.addEventListener("pointerleave", leave);
        root.addEventListener("pointercancel", leave);
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-xlh-root]");
        for (var i = 0; i < roots.length; i++) {
            init(roots[i]);
        }
    }

    if (document.readyState === "complete") {
        initAll();
    } else {
        window.addEventListener("load", initAll);
    }
}(window, document));
