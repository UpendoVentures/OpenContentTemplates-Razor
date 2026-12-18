/*
 * Upendo What Is My IP
 * Browser-side lookup and accessible rendering for the OpenContent template.
 */
(function (window, document) {
    "use strict";

    function firstValue(values) {
        var i;
        for (i = 0; i < values.length; i++) {
            if (values[i] !== undefined && values[i] !== null && String(values[i]).trim() !== "") {
                return String(values[i]).trim();
            }
        }
        return "";
    }

    function normalize(payload) {
        var location = payload.location || {};
        var connection = payload.connection || {};
        var timezone = payload.timezone || {};
        var latitude = firstValue([payload.latitude, payload.lat, location.latitude, location.lat]);
        var longitude = firstValue([payload.longitude, payload.lon, location.longitude, location.lon]);
        var city = firstValue([payload.city, location.city]);
        var region = firstValue([payload.region, payload.region_name, location.region, location.region_name]);
        var country = firstValue([payload.country, payload.country_name, location.country, location.country_name]);
        var ip = firstValue([payload.ip, payload.query, payload.address]);
        var ipv6 = firstValue([payload.ipv6, payload.ipv6_address]);
        var timezoneValue = firstValue([payload.timezone_name, payload.time_zone, timezone.id, timezone.name, timezone.utc]);
        var provider = firstValue([payload.isp, payload.org, payload.organization, connection.isp, connection.org, connection.organization]);
        var parts = [];

        if (city) {
            parts.push(city);
        }
        if (region && region !== city) {
            parts.push(region);
        }
        if (country && country !== region) {
            parts.push(country);
        }

        if (!ip) {
            throw new Error("The lookup response did not include an IP address.");
        }

        return {
            ip: ip,
            ipv6: ipv6 || (ip.indexOf(":") !== -1 ? ip : ""),
            provider: provider,
            location: parts.join(", "),
            timezone: timezoneValue,
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude)
        };
    }

    function isValidCoordinate(value) {
        return !isNaN(value) && isFinite(value);
    }

    function buildMapUrl(latitude, longitude) {
        var delta = 0.16;
        var left = longitude - delta;
        var right = longitude + delta;
        var bottom = latitude - delta;
        var top = latitude + delta;
        var bbox = left + "," + bottom + "," + right + "," + top;
        return "https://www.openstreetmap.org/export/embed.html?bbox=" + encodeURIComponent(bbox) + "&layer=mapnik&marker=" + encodeURIComponent(latitude + "," + longitude);
    }

    function buildMapLink(latitude, longitude) {
        return "https://www.openstreetmap.org/?mlat=" + encodeURIComponent(latitude) + "&mlon=" + encodeURIComponent(longitude) + "#map=10/" + encodeURIComponent(latitude) + "/" + encodeURIComponent(longitude);
    }

    function copyWithFallback(textarea) {
        var ok = false;
        textarea.focus();
        textarea.select();
        try {
            ok = document.execCommand("copy");
        } catch (e) {
            ok = false;
        }
        return ok;
    }

    function copyText(text) {
        var textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "readonly");
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);

        function fallback() {
            var copied = copyWithFallback(textarea);
            document.body.removeChild(textarea);
            return copied;
        }

        if (window.navigator.clipboard && window.isSecureContext) {
            return window.navigator.clipboard.writeText(text).then(function () {
                document.body.removeChild(textarea);
                return true;
            }, function () {
                return fallback();
            });
        }

        return Promise.resolve(fallback());
    }

    function initRoot(root) {
        var endpoint = root.getAttribute("data-oc-ip-endpoint");
        var address = root.querySelector("[data-oc-ip-address]");
        var ipv6 = root.querySelector("[data-oc-ip-ipv6]");
        var provider = root.querySelector("[data-oc-ip-isp]");
        var location = root.querySelector("[data-oc-ip-location]");
        var timezone = root.querySelector("[data-oc-ip-timezone]");
        var map = root.querySelector("[data-oc-ip-map]");
        var mapPlaceholder = root.querySelector("[data-oc-ip-map-placeholder]");
        var mapTitle = root.querySelector("[data-oc-ip-map-title]");
        var mapLink = root.querySelector("[data-oc-ip-map-link]");
        var mapNote = root.querySelector("[data-oc-ip-map-note]");
        var status = root.querySelector("[data-oc-ip-status]");
        var copyButton = root.querySelector("[data-oc-ip-copy]");
        var refreshButton = root.querySelector("[data-oc-ip-refresh]");
        var currentIp = "";

        if (!address || !status || !copyButton || !refreshButton) {
            return;
        }

        function setStatus(message, isError) {
            status.textContent = message;
            status.classList.toggle("is-error", !!isError);
        }

        function setEnabled(enabled) {
            copyButton.disabled = !enabled;
            refreshButton.disabled = !enabled;
            root.setAttribute("aria-busy", enabled ? "false" : "true");
        }

        function renderResult(result) {
            currentIp = result.ip;
            address.textContent = result.ip;
            ipv6.textContent = result.ipv6 || "Not detected";
            provider.textContent = result.provider || "Unavailable";
            location.textContent = result.location || "Unavailable";
            timezone.textContent = result.timezone || "Unavailable";
            mapTitle.textContent = result.location || "Approximate location unavailable";

            if (isValidCoordinate(result.latitude) && isValidCoordinate(result.longitude)) {
                map.src = buildMapUrl(result.latitude, result.longitude);
                map.hidden = false;
                mapPlaceholder.hidden = true;
                mapLink.href = buildMapLink(result.latitude, result.longitude);
                mapLink.hidden = false;
                mapNote.textContent = "Approximate only.";
            } else {
                map.hidden = true;
                mapPlaceholder.hidden = false;
                mapPlaceholder.textContent = "Approximate location was not included by the lookup service.";
                mapLink.hidden = true;
                mapNote.textContent = "Map unavailable for this lookup.";
            }
        }

        function lookup() {
            if (!endpoint) {
                setEnabled(false);
                setStatus("Lookup is not configured yet. Ask an administrator to add a browser-accessible endpoint.", true);
                return;
            }

            if (!window.fetch) {
                setEnabled(true);
                setStatus("This browser cannot perform the IP lookup. Try a newer browser.", true);
                return;
            }

            setEnabled(false);
            setStatus("Finding your public IP address.", false);
            window.fetch(endpoint, { method: "GET", credentials: "omit", cache: "no-store", headers: { Accept: "application/json" } }).then(function (response) {
                if (!response.ok) {
                    throw new Error("The lookup service returned an error.");
                }
                return response.json();
            }).then(function (payload) {
                if (payload && payload.success === false) {
                    throw new Error(payload.message || "The lookup service could not identify this address.");
                }
                renderResult(normalize(payload));
                setEnabled(true);
                setStatus("Your public IP address is ready.", false);
            }).catch(function (error) {
                address.textContent = "Unavailable";
                setEnabled(true);
                setStatus(error && error.message ? error.message : "The lookup failed. Try again.", true);
            });
        }

        copyButton.addEventListener("click", function () {
            if (!currentIp) {
                return;
            }
            copyText(currentIp).then(function (copied) {
                setStatus(copied ? "Address copied to clipboard." : "Copy did not work. Select the address and copy it manually.", !copied);
            });
        });

        refreshButton.addEventListener("click", lookup);
        root.addEventListener("keydown", function (event) {
            if (event.key === "Enter" && event.target && event.target.tagName === "INPUT") {
                event.preventDefault();
            }
        });

        lookup();
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-ip-lookup]");
        var i;
        for (i = 0; i < roots.length; i++) {
            if (roots[i].getAttribute("data-oc-ip-ready") === "true") {
                continue;
            }
            roots[i].setAttribute("data-oc-ip-ready", "true");
            initRoot(roots[i]);
        }
    }

    window.UpendoWhatIsMyIp = {
        normalize: normalize,
        buildMapUrl: buildMapUrl,
        buildMapLink: buildMapLink
    };

    if (document.readyState === "complete") {
        initAll();
    } else {
        window.addEventListener("load", initAll);
    }
})(window, document);
