/* ==========================================================================
   সবর — SOS flow
   - five short steps; nothing is saved
   - step 1 stays still until the user taps “শ্বাস শুরু করুন”, then a 3-2-1
     lead-in runs before the breathing circle starts moving
   - every timer is cleared when the step changes or the flow is closed
   ========================================================================== */

"use strict";

import { t, num } from "./i18n.js";

export function initSos(helpers) {
  var toBengali = helpers.toBengali;
  var pad2 = helpers.pad2;

  var SOS_TOTAL = 5;
  var sosTimers = [];
  var sosStep = 0;

  var sosIntroEl = document.querySelector("[data-sos-intro]");
  var sosRunEl = document.querySelector("[data-sos-run]");
  var sosEndEl = document.querySelector("[data-sos-end]");
  var sosStepEls = Array.prototype.slice.call(
    document.querySelectorAll("[data-sos-step]")
  );
  var sosStartBtn = document.querySelector("[data-sos-start]");
  var sosExitBtn = document.querySelector("[data-sos-exit]");
  var sosNextBtn = document.querySelector("[data-sos-next]");
  var sosDoneBtn = document.querySelector("[data-sos-done]");
  var sosAgainBtn = document.querySelector("[data-sos-again]");
  var sosDotsEl = document.querySelector("[data-sos-dots]");
  var sosStatusEl = document.querySelector("[data-sos-status]");
  var sosEndTitle = document.querySelector(".sos__end-title");

  var breatheCircle = document.querySelector("[data-breathe-circle]");
  var breatheLabel = document.querySelector("[data-breathe-label]");
  var breatheCount = document.querySelector("[data-breathe-count]");
  var breatheRound = document.querySelector("[data-breathe-round]");

  var sosTimerEl = document.querySelector("[data-sos-timer]");
  var sosTimerNote = document.querySelector("[data-sos-timer-note]");
  var breathStarted = false;

  var sosReciteBtn = document.querySelector("[data-sos-recite]");
  var sosReciteCountEl = document.querySelector("[data-sos-recite-count]");
  var sosSkipDua = document.querySelector("[data-sos-skip-dua]");
  var sosReciteCount = 0;

  var groundNumEl = document.querySelector("[data-ground-num]");
  var groundTextEl = document.querySelector("[data-ground-text]");
  var groundBarEl = document.querySelector("[data-ground-bar]");
  var groundMetaEl = document.querySelector("[data-ground-meta]");

  var sosChoices = Array.prototype.slice.call(
    document.querySelectorAll("[data-sos-choice]")
  );

  var sosReduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  var SOS_BREATH = [
    { key: "breatheIn", seconds: 4, scale: 1 },
    { key: "hold", seconds: 4, scale: 1 },
    { key: "breatheOut", seconds: 6, scale: 0.72 }
  ];

  var SOS_GROUND = ["ground1", "ground2", "ground3", "ground4", "ground5"];

  function sosClearTimers() {
    sosTimers.forEach(function (id) {
      window.clearInterval(id);
      window.clearTimeout(id);
    });
    sosTimers = [];
  }

  function paintSosDots(step) {
    if (!sosDotsEl) return;

    Array.prototype.forEach.call(sosDotsEl.children, function (dot, index) {
      var number = index + 1;
      var state = "";

      if (number < step) state = " is-done";
      else if (number === step) state = " is-current";

      dot.className = "sos__dot" + state;
    });
  }

  function resetBreatheVisual() {
    if (!breatheCircle) return;

    breatheCircle.style.transition = "none";
    breatheCircle.style.transform = "scale(0.72)";
    breatheLabel.textContent = t("ready");
    breatheCount.textContent = "";
    breatheRound.textContent = t("roundPlan");
  }

  function prepareBreathe() {
    breathStarted = false;
    resetBreatheVisual();

    if (sosNextBtn) sosNextBtn.textContent = t("startBreath");
  }

  function beginBreathing() {
    var phase = 0;
    var round = 1;
    var left = SOS_BREATH[0].seconds;

    breatheRound.textContent = t("round", { n: num(1) });

    function paintPhase() {
      var current = SOS_BREATH[phase];

      breatheLabel.textContent = t(current.key);
      breatheCount.textContent = toBengali(current.seconds);

      if (sosReduceMotion.matches) return;

      breatheCircle.style.transition =
        "transform " + current.seconds + "s cubic-bezier(0.45, 0, 0.55, 1)";
      breatheCircle.style.transform = "scale(" + current.scale + ")";
    }

    paintPhase();

    var id = window.setInterval(function () {
      left -= 1;
      breatheCount.textContent = toBengali(Math.max(0, left));

      if (left > 0) return;

      phase += 1;

      if (phase === SOS_BREATH.length) {
        phase = 0;
        round += 1;

        if (round > 3) {
          window.clearInterval(id);
          breatheLabel.textContent = t("doneBreath");
          breatheCount.textContent = "";
          breatheRound.textContent = t("roundsDone");
          return;
        }

        breatheRound.textContent = t("round", { n: num(round) });
      }

      left = SOS_BREATH[phase].seconds;
      paintPhase();
    }, 1000);

    sosTimers.push(id);
  }

  function startBreathe() {
    if (!breatheCircle || breathStarted) return;

    breathStarted = true;
    sosNextBtn.textContent = t("nextStep");
    breatheLabel.textContent = t("readyLead");
    breatheCount.textContent = num(3);
    breatheRound.textContent = t("breathStarting");

    var lead = 3;

    var id = window.setInterval(function () {
      lead -= 1;

      if (lead > 0) {
        breatheCount.textContent = toBengali(lead);
        return;
      }

      window.clearInterval(id);
      beginBreathing();
    }, 1000);

    sosTimers.push(id);
  }

  function startSosTimer() {
    if (!sosTimerEl) return;

    var left = 60;

    sosTimerEl.classList.remove("is-done");
    sosTimerNote.textContent = t("timeLeft");

    function paint() {
      sosTimerEl.textContent =
        toBengali(pad2(Math.floor(left / 60))) +
        ":" +
        toBengali(pad2(left % 60));
    }

    paint();

    var id = window.setInterval(function () {
      left -= 1;
      paint();

      if (left > 0) return;

      window.clearInterval(id);
      sosTimerEl.classList.add("is-done");
      sosTimerNote.textContent = t("timeUp");
    }, 1000);

    sosTimers.push(id);
  }

  function resetRecite() {
    sosReciteCount = 0;

    if (!sosReciteCountEl) return;

    sosReciteCountEl.textContent = t("reciteCount", { n: num(0) });
    sosReciteBtn.classList.remove("is-done");
  }

  function startGrounding() {
    if (!groundNumEl) return;

    var index = 0;
    var left = 15;

    function showPrompt(resetBar) {
      groundNumEl.textContent = toBengali(5 - index);
      groundTextEl.textContent = t(SOS_GROUND[index]);
      groundMetaEl.textContent = t("stepOf", { n: num(index + 1) });

      if (!resetBar) return;

      groundBarEl.style.transition = "none";
      groundBarEl.style.width = "0%";
      groundBarEl.getBoundingClientRect();
      groundBarEl.style.transition = "";
    }

    showPrompt(true);

    var id = window.setInterval(function () {
      left -= 1;
      groundBarEl.style.width = ((15 - left) / 15) * 100 + "%";

      if (left > 0) return;

      index += 1;

      if (index >= SOS_GROUND.length) {
        window.clearInterval(id);
        groundNumEl.textContent = "✓";
        groundTextEl.textContent = t("groundDone");
        groundMetaEl.textContent = t("done");
        groundBarEl.style.width = "100%";
        return;
      }

      left = 15;
      showPrompt(true);
    }, 1000);

    sosTimers.push(id);
  }

  function setSosStep(step) {
    sosClearTimers();
    sosStep = step;

    sosStepEls.forEach(function (element) {
      element.hidden =
        Number(element.getAttribute("data-sos-step")) !== step;
    });

    sosIntroEl.hidden = true;
    sosRunEl.hidden = false;
    sosEndEl.hidden = true;

    sosNextBtn.textContent =
      step === SOS_TOTAL ? t("finish") : t("nextStep");

    paintSosDots(step);
    sosStatusEl.textContent = t("stepStatus", { n: num(step) });

    var heading = document.querySelector(
      '[data-sos-step="' + step + '"] .sos-step__title'
    );

    if (heading) {
      try {
        heading.focus({ preventScroll: true });
      } catch (error) {
        heading.focus();
      }
    }

    window.scrollTo(0, 0);

    if (step === 1) prepareBreathe();
    if (step === 2) startSosTimer();
    if (step === 3) resetRecite();
    if (step === 4) startGrounding();
  }

  function showSosEnd() {
    sosClearTimers();
    document.body.setAttribute("data-sos", "end");

    sosRunEl.hidden = true;
    sosEndEl.hidden = false;
    paintSosDots(SOS_TOTAL + 1);

    if (sosEndTitle) {
      try {
        sosEndTitle.focus({ preventScroll: true });
      } catch (error) {
        sosEndTitle.focus();
      }
    }
  }

  function resetSosVisuals() {
    breathStarted = false;
    resetBreatheVisual();
    resetRecite();

    if (sosTimerEl) {
      sosTimerEl.textContent =
        toBengali(pad2(1)) + ":" + toBengali(pad2(0));
      sosTimerEl.classList.remove("is-done");
      sosTimerNote.textContent = t("timeLeft");
    }

    if (groundNumEl) {
      groundNumEl.textContent = num(5);
      groundTextEl.textContent = t(SOS_GROUND[0]);
      groundMetaEl.textContent = t("stepOf", { n: num(1) });
      groundBarEl.style.width = "0%";
    }

    sosChoices.forEach(function (choice) {
      choice.setAttribute("aria-pressed", "false");
    });
  }

  function stopSos() {
    sosClearTimers();
    sosStep = 0;

    document.body.removeAttribute("data-sos");

    if (!sosIntroEl) return;

    sosRunEl.hidden = true;
    sosEndEl.hidden = true;
    sosIntroEl.hidden = false;

    sosNextBtn.textContent = t("nextStep");
    paintSosDots(0);
    resetSosVisuals();
  }

  if (!sosIntroEl || !sosRunEl) return;

  for (var sosDotIndex = 1; sosDotIndex <= SOS_TOTAL; sosDotIndex += 1) {
    var sosDot = document.createElement("span");
    sosDot.className = "sos__dot";
    sosDotsEl.appendChild(sosDot);
  }

  sosStartBtn.addEventListener("click", function () {
    resetSosVisuals();
    document.body.setAttribute("data-sos", "run");
    setSosStep(1);
  });

  sosExitBtn.addEventListener("click", function () {
    stopSos();
  });

  sosNextBtn.addEventListener("click", function () {
    if (sosStep === 1 && !breathStarted) {
      startBreathe();
      return;
    }

    if (sosStep >= SOS_TOTAL) showSosEnd();
    else setSosStep(sosStep + 1);
  });

  sosReciteBtn.addEventListener("click", function () {
    if (sosReciteCount >= 3) return;

    sosReciteCount += 1;
    sosReciteCountEl.textContent = t("reciteCount", {
      n: num(sosReciteCount)
    });

    if (sosReciteCount === 3) {
      sosReciteBtn.classList.add("is-done");
    }
  });

  sosSkipDua.addEventListener("click", function () {
    setSosStep(4);
  });

  sosChoices.forEach(function (choice) {
    choice.addEventListener("click", function () {
      sosChoices.forEach(function (other) {
        other.setAttribute(
          "aria-pressed",
          other === choice ? "true" : "false"
        );
      });
    });
  });

  sosDoneBtn.addEventListener("click", function () {
    stopSos();

    if (window.location.hash !== "#/home") {
      window.location.hash = "#/home";
    }
  });

  sosAgainBtn.addEventListener("click", function () {
    resetSosVisuals();
    document.body.setAttribute("data-sos", "run");
    setSosStep(1);
  });

  window.addEventListener("hashchange", function () {
    if (window.location.hash !== "#/sos") stopSos();
  });
}
