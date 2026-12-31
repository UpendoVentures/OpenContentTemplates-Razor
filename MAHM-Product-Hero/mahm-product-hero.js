/*
 * MAHM Product Hero
 * Plays the muted hero video automatically. Clicking the video pauses or plays it.
 * Keyboard and screen reader users get a button that stays hidden until it has focus.
 * Visitors who ask for reduced motion see a paused video and can start it themselves.
 * Without this script, the video stays paused and shows the browser's own controls.
 */
(function (window, document) {
    "use strict";

    var READY_ATTRIBUTE = "data-oc-mph-ready";
    var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

    function play(video) {
        var result = video.play();
        if (result && typeof result.catch === "function") {
            result.catch(function () { /* The browser blocked playback. The play button stays available. */ });
        }
    }

    function init(root) {
        if (root.getAttribute(READY_ATTRIBUTE) === "true") {
            return;
        }

        var video = root.querySelector("video");
        var button = root.querySelector("[data-oc-mph-toggle]");
        if (!video || !button) {
            return;
        }

        root.setAttribute(READY_ATTRIBUTE, "true");

        function updateButton() {
            button.setAttribute("aria-label", video.paused ? "Play video" : "Pause video");
            button.setAttribute("data-oc-mph-state", video.paused ? "paused" : "playing");
        }

        function toggle() {
            if (video.paused) {
                play(video);
            } else {
                video.pause();
            }
        }

        video.addEventListener("play", updateButton);
        video.addEventListener("pause", updateButton);
        button.addEventListener("click", toggle);
        video.addEventListener("click", toggle);

        // Browsers only allow automatic playback when the video is muted.
        video.muted = true;
        video.controls = false;
        button.hidden = false;
        updateButton();

        if (!motionQuery || !motionQuery.matches) {
            play(video);
        }

        if (motionQuery && motionQuery.addEventListener) {
            motionQuery.addEventListener("change", function (event) {
                if (event.matches) {
                    video.pause();
                }
            });
        }
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-mph-video]");
        for (var i = 0; i < roots.length; i++) {
            init(roots[i]);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initAll);
    } else {
        initAll();
    }
})(window, document);
