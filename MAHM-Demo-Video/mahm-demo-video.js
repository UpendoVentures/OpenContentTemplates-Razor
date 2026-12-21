/*
 * MAHM Demo Video
 * Click-to-load player. The video (iframe or <video>) is created only after the visitor presses play.
 * Server markup supplies a pre-validated address; this script re-checks it before use.
 */
(function (window, document) {
    "use strict";

    var READY_ATTRIBUTE = "data-oc-mdv-ready";

    function isAllowedSource(kind, src) {
        if (!src) {
            return false;
        }
        if (kind === "youtube") {
            return /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_\-]{11}$/.test(src);
        }
        if (kind === "vimeo") {
            return /^https:\/\/player\.vimeo\.com\/video\/[0-9]{1,12}\?dnt=1$/.test(src);
        }
        if (kind === "mp4") {
            return /^(?:\/(?!\/)|https:\/\/)[^\s"'<>\\]+\.mp4(?:\?[^\s"'<>#\\]*)?$/i.test(src) && src.indexOf("..") === -1;
        }
        return false;
    }

    function isAllowedCaptions(src) {
        return !!src && /^(?:\/(?!\/)|https:\/\/)[^\s"'<>\\]+\.vtt(?:\?[^\s"'<>#\\]*)?$/i.test(src) && src.indexOf("..") === -1;
    }

    function setStatus(root, message) {
        var status = root.querySelector("[data-oc-mdv-status]");
        if (status) {
            status.textContent = message;
        }
    }

    function buildIframe(kind, src, title) {
        var iframe = document.createElement("iframe");
        var separator = src.indexOf("?") === -1 ? "?" : "&";
        iframe.src = src + separator + "autoplay=1";
        iframe.title = title;
        iframe.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
        iframe.setAttribute("allowfullscreen", "");
        iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        iframe.setAttribute("loading", "lazy");
        return iframe;
    }

    function buildVideo(src, captions, title) {
        var video = document.createElement("video");
        video.controls = true;
        video.preload = "none";
        video.setAttribute("playsinline", "");
        video.setAttribute("aria-label", title);
        video.src = src;
        if (captions) {
            var track = document.createElement("track");
            track.kind = "captions";
            track.srclang = "en";
            track.label = "English";
            track.src = captions;
            track.setAttribute("default", "");
            video.appendChild(track);
        }
        return video;
    }

    function init(root) {
        if (root.getAttribute(READY_ATTRIBUTE) === "true") {
            return;
        }

        var button = root.querySelector("[data-oc-mdv-play]");
        var stage = root.querySelector("[data-oc-mdv-stage]");
        var kind = root.getAttribute("data-oc-mdv-kind") || "";
        var src = root.getAttribute("data-oc-mdv-src") || "";
        var title = root.getAttribute("data-oc-mdv-title") || "";
        var captions = root.getAttribute("data-oc-mdv-captions") || "";

        if (!button || !stage || !isAllowedSource(kind, src)) {
            return;
        }

        // The play control is a real link to the video, so it still works if this script never runs.
        root.setAttribute(READY_ATTRIBUTE, "true");
        button.setAttribute("role", "button");

        button.addEventListener("keydown", function (event) {
            if (event.key === " " || event.key === "Spacebar") {
                event.preventDefault();
                button.click();
            }
        });

        button.addEventListener("click", function (event) {
            event.preventDefault();
            var player;
            if (kind === "mp4") {
                player = buildVideo(src, isAllowedCaptions(captions) ? captions : "", title);
            } else {
                player = buildIframe(kind, src, title);
            }

            stage.innerHTML = "";
            stage.appendChild(player);
            setStatus(root, "Video loaded: " + title);

            if (kind === "mp4") {
                player.focus();
                var playResult = player.play ? player.play() : null;
                if (playResult && typeof playResult.catch === "function") {
                    playResult.catch(function () { /* Visitor can press play in the controls. */ });
                }
            } else {
                player.focus();
            }
        });
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-mdv-root]");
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
