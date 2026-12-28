/*
 * MAHM Bubble Game
 * Pop as many bubbles as possible before time runs out, or play without a timer. No libraries.
 * The high score lives in this script's memory only: nothing is stored or sent, and a refresh clears it.
 * Bubbles are real buttons. With reduced motion turned on, they stay still instead of rising.
 */
(function (window, document) {
    "use strict";

    var READY_ATTRIBUTE = "data-oc-mbg-ready";
    var ANNOUNCE_EVERY = 5;
    var DUCK_CHANCE = 0.12;
    var DUCK_POINTS = 3;
    var DROPS = 8;
    var MAX_DUCKS = 5;
    // Timed rounds send bubbles faster, warn near the end, and hold the restart button briefly
    // so a last quick click doesn't start a new round.
    var TIMED_EVERY = 0.65;
    var WARNING_SECONDS = 10;
    var RESTART_DELAY = 900;
    // Seconds for a bubble to cross the playing area, and milliseconds between new bubbles.
    var SPEEDS = {
        slow: { min: 11, max: 16, every: 1100 },
        medium: { min: 7, max: 11, every: 800 }
    };

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    function init(root) {
        if (root.getAttribute(READY_ATTRIBUTE) === "true") {
            return;
        }

        var stage = root.querySelector("[data-oc-mbg-stage]");
        var tub = root.querySelector("[data-oc-mbg-tub]");
        var panel = root.querySelector("[data-oc-mbg-panel]");
        var message = root.querySelector("[data-oc-mbg-message]");
        var startButton = root.querySelector("[data-oc-mbg-start]");
        var pauseButton = root.querySelector("[data-oc-mbg-pause]");
        var score = root.querySelector("[data-oc-mbg-score]");
        var status = root.querySelector("[data-oc-mbg-status]");
        var duck = root.querySelector("[data-oc-mbg-duck]");
        var art = root.querySelector("[data-oc-mbg-art]");
        var best = root.querySelector("[data-oc-mbg-best]");
        var clock = root.querySelector("[data-oc-mbg-clock]");
        var relaxedButton = root.querySelector("[data-oc-mbg-relaxed]");

        if (!stage || !tub || !panel || !message || !startButton || !pauseButton || !score || !status || !best || !clock || !relaxedButton) {
            return;
        }

        var goal = parseInt(root.getAttribute("data-oc-mbg-goal"), 10) || 20;
        var speed = SPEEDS[root.getAttribute("data-oc-mbg-speed")] || SPEEDS.slow;
        var winMessage = root.getAttribute("data-oc-mbg-win") || "The tub is full. Nicely done!";
        var againLabel = root.getAttribute("data-oc-mbg-again") || "Play again";

        // 0 turns the timer off.
        var roundSeconds = parseInt(root.getAttribute("data-oc-mbg-seconds"), 10) || 0;

        var bubbles = [];
        var popped = 0;
        var highScore = 0;
        var timed = roundSeconds > 0;
        var timeLeft = 0;
        var lastTick = 0;
        var clockTimer = null;
        var timer = null;
        var playing = false;
        var paused = false;
        var lastSlot = -9;
        var earlierSlot = -9;
        // True when a keyboard player is waiting for a bubble to move to.
        var focusNext = false;

        function showScore() {
            // In a timed round the tub starts over each time it fills up.
            var inTub = timed && playing ? popped % goal : Math.min(popped, goal);
            var fill = Math.round((inTub / goal) * 100);
            score.textContent = timed ? "Score: " + popped : "Bubbles popped: " + popped + " of " + goal;
            best.textContent = "High score: " + highScore;
            best.hidden = !timed;
            clock.hidden = !timed;
            root.style.setProperty("--oc-mbg-fill", String(fill));
            if (!timed) {
                root.style.setProperty("--oc-mbg-bar", String(fill));
            }
        }

        function showClock() {
            var seconds = Math.ceil(timeLeft / 1000);
            var rest = seconds % 60;
            clock.textContent = Math.floor(seconds / 60) + ":" + (rest < 10 ? "0" : "") + rest;
            root.classList.toggle("is-ending", timed && playing && seconds <= WARNING_SECONDS);
            if (timed) {
                root.style.setProperty("--oc-mbg-bar", String((timeLeft / (roundSeconds * 1000)) * 100));
            }
        }

        function tick() {
            var now = window.performance.now();
            var before = timeLeft;
            var warning = WARNING_SECONDS * 1000;
            timeLeft = Math.max(0, timeLeft - (now - lastTick));
            lastTick = now;
            showClock();

            if (timeLeft === 0) {
                finish();
            } else if (before > warning && timeLeft <= warning) {
                status.textContent = WARNING_SECONDS + " seconds left";
            }
        }

        function removeBubble(bubble) {
            var index = bubbles.indexOf(bubble);
            if (index !== -1) {
                bubbles.splice(index, 1);
            }
            if (bubble.parentNode) {
                bubble.parentNode.removeChild(bubble);
            }
        }

        function clearBubbles() {
            while (bubbles.length) {
                removeBubble(bubbles[0]);
            }
        }

        // Picks a free column (rising bubbles) or a free cell (still bubbles).
        function pickSlot(count, still) {
            var free = [];
            for (var i = 0; i < count; i++) {
                // Rising bubbles skip the last column, its neighbors and the one before it, so they stay spread out.
                var taken = !still && (Math.abs(i - lastSlot) < Math.min(2, count - 2) || i === earlierSlot);
                for (var j = 0; still && j < bubbles.length; j++) {
                    taken = taken || bubbles[j].ocSlot === i;
                }
                if (!taken) {
                    free.push(i);
                }
            }
            return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
        }

        function addBubble() {
            var width = stage.clientWidth;
            var stageBox = stage.getBoundingClientRect();
            var tubBox = tub.getBoundingClientRect();
            // Bubbles start just above the rim of the tub.
            var riseFrom = tubBox.top - stageBox.top + tubBox.height * 0.1;
            var small = width < 576;
            var maxSize = small ? 78 : 104;
            var still = reducedMotion.matches;
            var columns = Math.max(3, Math.floor(width / (maxSize + 12)));
            var rows = Math.max(1, Math.floor(riseFrom / (maxSize + 8)));
            var limit = still ? Math.min(6, columns * rows - 1) : (small ? 6 : 10) + (timed ? 2 : 0);

            stage.classList.toggle("is-still", still);

            if (!playing || paused || bubbles.length >= limit) {
                return;
            }

            var slot = pickSlot(still ? columns * rows : columns, still);
            if (slot === -1) {
                return;
            }
            earlierSlot = lastSlot;
            lastSlot = slot;

            var isDuck = !!duck && !stage.querySelector("[data-oc-mbg-is-duck]") && Math.random() < DUCK_CHANCE;
            var size = isDuck ? maxSize : Math.round(randomBetween(small ? 58 : 66, maxSize));
            var columnWidth = width / columns;
            var spare = columnWidth - size;
            // Bubbles leave the tub close together and spread out across the playing area.
            var x = (slot % columns) * columnWidth + randomBetween(0, spare);
            var startX = tubBox.left - stageBox.left + tubBox.width * 0.06 + (x / (width - size)) * (tubBox.width * 0.88 - size);
            var from = still ? Math.floor(slot / columns) * (riseFrom / rows) + (riseFrom / rows - size) / 2 : riseFrom - size;

            var bubble = document.createElement("button");
            bubble.type = "button";
            bubble.className = "btn oc-mahm-bubble-game__bubble";
            bubble.setAttribute("aria-label", isDuck ? "Pop the duck bubble, worth " + DUCK_POINTS : "Pop bubble");
            bubble.style.setProperty("--oc-mbg-size", size + "px");
            bubble.style.setProperty("--oc-mbg-x", x + "px");
            bubble.style.setProperty("--oc-mbg-from", from + "px");
            bubble.style.setProperty("--oc-mbg-start", startX + "px");
            bubble.style.setProperty("--oc-mbg-duration", randomBetween(speed.min, speed.max) + "s");
            bubble.ocSlot = slot;
            bubble.ocPoints = isDuck ? DUCK_POINTS : 1;

            if (isDuck) {
                bubble.setAttribute("data-oc-mbg-is-duck", "");
                bubble.appendChild(duck.content.cloneNode(true));
            }

            bubble.addEventListener("click", function (event) {
                // A keyboard, switch or screen reader click has no pointer detail.
                popBubble(bubble, event.detail === 0);
            });
            bubble.addEventListener("animationend", function (event) {
                if (event.animationName === "oc-mbg-rise") {
                    removeBubble(bubble);
                }
            });

            bubbles.push(bubble);
            stage.insertBefore(bubble, tub);

            if (focusNext) {
                focusNext = false;
                bubble.focus({ preventScroll: true });
            }
        }

        function showPop(bubble) {
            if (reducedMotion.matches) {
                return;
            }

            var stageBox = stage.getBoundingClientRect();
            var box = bubble.getBoundingClientRect();
            var pop = document.createElement("span");
            var points = document.createElement("span");
            pop.className = "oc-mahm-bubble-game__pop";
            pop.setAttribute("aria-hidden", "true");
            pop.style.setProperty("--oc-mbg-size", box.width + "px");
            pop.style.left = (box.left - stageBox.left + box.width / 2) + "px";
            pop.style.top = (box.top - stageBox.top + box.height / 2) + "px";
            for (var i = 0; i < DROPS; i++) {
                var drop = document.createElement("span");
                drop.className = "oc-mahm-bubble-game__drop";
                drop.style.setProperty("--oc-mbg-angle", (i * 360 / DROPS) + "deg");
                pop.appendChild(drop);
            }
            points.className = "oc-mahm-bubble-game__points";
            points.textContent = "+" + bubble.ocPoints;
            pop.appendChild(points);
            window.setTimeout(function () {
                if (pop.parentNode) {
                    pop.parentNode.removeChild(pop);
                }
            }, 900);
            stage.insertBefore(pop, tub);
        }

        // Moves a keyboard player to the lowest bubble, which has the most time left on screen.
        function focusLowestBubble() {
            var lowest = null;
            var lowestTop = -1;
            for (var i = 0; i < bubbles.length; i++) {
                var top = bubbles[i].getBoundingClientRect().top - stage.getBoundingClientRect().top;
                if (top > lowestTop) {
                    lowest = bubbles[i];
                    lowestTop = top;
                }
            }

            if (lowest) {
                lowest.focus({ preventScroll: true });
            } else {
                focusNext = true;
                stage.focus({ preventScroll: true });
            }
        }

        function popBubble(bubble, usedKeyboard) {
            if (!playing || paused || bubbles.indexOf(bubble) === -1) {
                return;
            }

            var before = popped;
            popped = timed ? popped + bubble.ocPoints : Math.min(goal, popped + bubble.ocPoints);
            showPop(bubble);
            removeBubble(bubble);
            showScore();

            if (!timed && popped >= goal) {
                finish();
                return;
            }

            if (timed && Math.floor(popped / goal) > Math.floor(before / goal)) {
                addDuck();
                status.textContent = "Tub full. Score: " + popped;
            } else if (Math.floor(popped / ANNOUNCE_EVERY) > Math.floor(before / ANNOUNCE_EVERY)) {
                status.textContent = timed ? "Score: " + popped : popped + " of " + goal + " popped";
            }

            // Quick players never run out of bubbles.
            if (timed && bubbles.length < 3) {
                addBubble();
            }

            if (usedKeyboard) {
                focusLowestBubble();
            } else {
                // The clicked bubble is gone. Keeping focus here keeps the keyboard shortcuts working.
                stage.focus({ preventScroll: true });
            }
        }

        function stopTimer() {
            window.clearInterval(timer);
            window.clearInterval(clockTimer);
            timer = null;
            clockTimer = null;
        }

        function startTimer() {
            stopTimer();
            timer = window.setInterval(addBubble, speed.every * (timed ? TIMED_EVERY : 1));
            if (timed) {
                lastTick = window.performance.now();
                clockTimer = window.setInterval(tick, 100);
            }
        }

        function setPaused(value) {
            paused = value;
            stage.classList.toggle("is-paused", value);
            pauseButton.textContent = value ? "Resume" : "Pause";
            status.textContent = value ? "Game paused" : "Game resumed";
            if (value) {
                stopTimer();
            } else {
                startTimer();
            }
        }

        // A duck joins the tub each time it fills. They stay until the next game starts.
        function addDuck() {
            var ducks = tub.querySelectorAll(".oc-mahm-bubble-game__winner").length;
            if (!duck || ducks >= MAX_DUCKS) {
                return;
            }
            var winner = document.createElement("span");
            winner.className = "oc-mahm-bubble-game__winner";
            winner.style.left = [50, 27, 73, 12, 88][ducks] + "%";
            winner.appendChild(duck.content.cloneNode(true));
            tub.insertBefore(winner, tub.firstChild);
        }

        function clearDucks() {
            var ducks = tub.querySelectorAll(".oc-mahm-bubble-game__winner");
            for (var i = 0; i < ducks.length; i++) {
                tub.removeChild(ducks[i]);
            }
        }

        function finish() {
            var text = winMessage;
            var focused = document.activeElement;
            var wasInGame = !focused || focused === document.body || stage.contains(focused);

            playing = false;
            focusNext = false;
            stopTimer();
            clearBubbles();

            if (timed) {
                text = "Time's up! You scored " + popped + ". ";
                if (popped > highScore) {
                    text += highScore > 0 ? "That's a new high score!" : "Can you beat it?";
                    highScore = popped;
                } else {
                    text += "The high score is " + highScore + ".";
                }
                showClock();
            } else {
                addDuck();
            }

            showScore();
            pauseButton.disabled = true;
            message.textContent = text;
            startButton.textContent = againLabel;
            // The duck is in the tub now, so it leaves the message.
            if (art) {
                art.hidden = true;
            }
            panel.hidden = false;
            status.textContent = text;

            startButton.disabled = true;
            relaxedButton.disabled = true;
            if (wasInGame) {
                stage.focus({ preventScroll: true });
            }
            window.setTimeout(function () {
                startButton.disabled = false;
                relaxedButton.disabled = false;
                if (wasInGame && document.activeElement === stage) {
                    (timed || roundSeconds === 0 ? startButton : relaxedButton).focus({ preventScroll: true });
                }
            }, RESTART_DELAY);
        }

        function start(event, useTimer) {
            clearBubbles();
            clearDucks();
            timed = useTimer;
            timeLeft = timed ? roundSeconds * 1000 : 0;
            popped = 0;
            lastSlot = -9;
            earlierSlot = -9;
            playing = true;
            paused = false;
            stage.classList.remove("is-paused");
            pauseButton.textContent = "Pause";
            pauseButton.disabled = false;
            panel.hidden = true;
            status.textContent = timed ? "Game started. You have " + roundSeconds + " seconds." : "Game started. Pop " + goal + " bubbles.";
            showScore();
            showClock();

            // The button that had focus is now hidden, so give focus somewhere to go.
            focusNext = event.detail === 0;
            stage.focus({ preventScroll: true });
            addBubble();
            addBubble();
            addBubble();
            startTimer();
        }

        // Moves focus to the nearest bubble in the direction of the arrow key.
        function focusInDirection(key) {
            var current = bubbles.indexOf(document.activeElement) === -1 ? null : document.activeElement;
            if (!current) {
                focusLowestBubble();
                return;
            }

            var from = current.getBoundingClientRect();
            var horizontal = key === "ArrowLeft" || key === "ArrowRight";
            var sign = key === "ArrowLeft" || key === "ArrowUp" ? -1 : 1;
            var nearest = null;
            var nearestDistance = Infinity;
            for (var i = 0; i < bubbles.length; i++) {
                var box = bubbles[i].getBoundingClientRect();
                var dx = box.left + box.width / 2 - from.left - from.width / 2;
                var dy = box.top + box.height / 2 - from.top - from.height / 2;
                var along = (horizontal ? dx : dy) * sign;
                // Bubbles straight ahead win over closer ones off to the side.
                var distance = along + Math.abs(horizontal ? dy : dx) * 2;
                if (bubbles[i] !== current && along > 1 && distance < nearestDistance) {
                    nearest = bubbles[i];
                    nearestDistance = distance;
                }
            }
            if (nearest) {
                nearest.focus({ preventScroll: true });
            }
        }

        // Shortcuts only work while focus is inside the game, so they never affect the rest of the page.
        function onKeyDown(event) {
            if (!playing || event.ctrlKey || event.altKey || event.metaKey) {
                return;
            }

            if ((event.key === "p" || event.key === "P") && !event.repeat) {
                event.preventDefault();
                setPaused(!paused);
            } else if (/^Arrow(Up|Down|Left|Right)$/.test(event.key) && stage.contains(event.target)) {
                event.preventDefault();
                if (!paused) {
                    focusInDirection(event.key);
                }
            } else if (event.key === "Enter" && event.repeat && stage.contains(event.target)) {
                // Holding Enter down would pop every bubble.
                event.preventDefault();
            }
        }

        root.setAttribute(READY_ATTRIBUTE, "true");
        root.addEventListener("keydown", onKeyDown);
        startButton.addEventListener("click", function (event) {
            start(event, roundSeconds > 0);
        });
        relaxedButton.addEventListener("click", function (event) {
            start(event, false);
        });
        pauseButton.addEventListener("click", function () {
            setPaused(!paused);
        });
        document.addEventListener("visibilitychange", function () {
            if (document.hidden && playing && !paused) {
                setPaused(true);
            }
        });

        if (art && duck) {
            art.appendChild(duck.content.cloneNode(true));
        }
        timeLeft = roundSeconds * 1000;
        relaxedButton.hidden = !timed;
        showScore();
        showClock();
        root.hidden = false;
    }

    function initAll() {
        var roots = document.querySelectorAll("[data-oc-mbg-root]");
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
