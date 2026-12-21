/*
 * MAHM Section Jump Nav
 * Highlights the link of the section in view, scrolls smoothly (unless the visitor asked for less motion),
 * and moves keyboard focus to the section after a jump. Links still work without this script.
 */
(function (window, document) {
    "use strict";

    var READY_ATTRIBUTE = "data-oc-msjn-ready";
    var ANCHOR_PATTERN = /^#[A-Za-z0-9\-]+$/;
    var HOST_CLASS = "oc-mahm-section-jump-nav-host";
    var TOP_PROPERTY = "--oc-mahm-jump-nav-top";
    var SCROLL_GAP = 16;

    function prefersReducedMotion() {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    /** The bottom edge of the theme's sticky or fixed page header, or 0 when the page has none. */
    function headerBottom(root) {
        var header = document.querySelector("header.sticky-top, header.fixed-top, .navbar.fixed-top");
        if (!header || header.contains(root)) {
            return 0;
        }
        var position = window.getComputedStyle(header).position;
        if (position !== "sticky" && position !== "fixed") {
            return 0;
        }
        return Math.max(0, header.getBoundingClientRect().bottom);
    }

    function isInFlow(element) {
        var position = window.getComputedStyle(element).position;
        return element.offsetHeight > 0 && position !== "absolute" && position !== "fixed";
    }

    /**
     * A sticky element can't leave its parent, and DNN wraps each module in containers exactly as tall as the
     * module. Walk up past every wrapper that holds nothing else, so the outermost one can stay pinned.
     */
    function findStickyHost(root) {
        var element = root;
        while (element.parentElement) {
            var parent = element.parentElement;
            if (parent === document.body || /^(MAIN|FORM|HTML)$/.test(parent.tagName)) {
                break;
            }
            for (var child = parent.firstElementChild; child; child = child.nextElementSibling) {
                if (child !== element && isInFlow(child)) {
                    return element;
                }
            }
            element = parent;
        }
        return element;
    }

    function init(root) {
        if (root.getAttribute(READY_ATTRIBUTE) === "true") {
            return;
        }
        root.setAttribute(READY_ATTRIBUTE, "true");

        var isSticky = root.getAttribute("data-oc-msjn-sticky") === "yes";
        var links = [];
        var targets = [];
        var linkElements = root.querySelectorAll("[data-oc-msjn-link]");

        for (var i = 0; i < linkElements.length; i++) {
            var hash = linkElements[i].getAttribute("href") || "";
            if (!ANCHOR_PATTERN.test(hash)) {
                continue;
            }
            var target = document.getElementById(hash.substring(1));
            if (target) {
                links.push(linkElements[i]);
                targets.push(target);
            }
        }

        if (!links.length) {
            return;
        }

        // The theme can set the sticky offset itself; otherwise follow the page header, which may resize.
        var themeSetsTop = window.getComputedStyle(document.documentElement).getPropertyValue(TOP_PROPERTY).trim() !== "";
        var host = isSticky ? findStickyHost(root) : root;
        if (isSticky) {
            host.classList.add(HOST_CLASS);
        }

        // Keep the theme's own scroll margin (main [id]) as the minimum.
        var themeMargins = targets.map(function (element) {
            return parseFloat(window.getComputedStyle(element).scrollMarginTop) || 0;
        });

        function applyTop() {
            if (isSticky && !themeSetsTop) {
                host.style.setProperty(TOP_PROPERTY, headerBottom(root) + "px");
            }
        }

        /** How much of the top of the window the header and this nav cover. */
        function offset() {
            if (isSticky) {
                return (parseFloat(window.getComputedStyle(host).top) || 0) + root.offsetHeight;
            }
            return headerBottom(root);
        }

        applyTop();
        window.addEventListener("resize", applyTop, { passive: true });

        function setActive(index) {
            for (var j = 0; j < links.length; j++) {
                if (j === index) {
                    links[j].classList.add("is-active");
                    links[j].setAttribute("aria-current", "true");
                } else {
                    links[j].classList.remove("is-active");
                    links[j].removeAttribute("aria-current");
                }
            }
        }

        function update() {
            var line = offset() + 24;
            var active = -1;
            for (var k = 0; k < targets.length; k++) {
                if (targets[k].getBoundingClientRect().top <= line) {
                    active = k;
                }
            }
            setActive(active);
        }

        if ("IntersectionObserver" in window) {
            var pending = false;
            var observer = new window.IntersectionObserver(function () {
                if (pending) {
                    return;
                }
                pending = true;
                window.requestAnimationFrame(function () {
                    pending = false;
                    update();
                });
            }, { threshold: [0, 0.1, 0.5, 1] });

            for (var t = 0; t < targets.length; t++) {
                observer.observe(targets[t]);
            }
            // Tall sections can cross the line between observer callbacks, so also follow scrolling.
            window.addEventListener("scroll", function () {
                if (pending) {
                    return;
                }
                pending = true;
                window.requestAnimationFrame(function () {
                    pending = false;
                    applyTop();
                    update();
                });
            }, { passive: true });
            update();
        }

        function onClick(event, index) {
            var target = targets[index];
            event.preventDefault();

            target.style.scrollMarginTop = Math.max(offset() + SCROLL_GAP, themeMargins[index]) + "px";
            if (typeof target.scrollIntoView === "function") {
                target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
            }

            if (!target.hasAttribute("tabindex")) {
                target.setAttribute("tabindex", "-1");
            }
            try {
                target.focus({ preventScroll: true });
            } catch (error) {
                target.focus();
            }

            if (window.history && typeof window.history.pushState === "function") {
                try {
                    window.history.pushState(null, "", "#" + target.id);
                } catch (error) { /* Address bar update is optional. */ }
            }
            setActive(index);
        }

        links.forEach(function (link, index) {
            link.addEventListener("click", function (event) { onClick(event, index); });
        });
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-msjn-root]");
        for (var i = 0; i < roots.length; i++) {
            init(roots[i]);
        }
    }

    if (document.readyState === "complete") {
        initAll();
    } else {
        window.addEventListener("load", initAll);
    }
})(window, document);
