/* ==========================================================================
   সবর — navigation shell, live journey and history
   - hash routes keep aria-current="page" in sync
   - the eye-off button toggles a private (blurred) screen
   - home dial, rank page and history all read the same startedAt timestamp
   ========================================================================== */

(function () {
  "use strict";

  var ROUTES = ["#/home", "#/rank", "#/history", "#/settings", "#/sos"];
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll("[data-nav-route]")
  );
  var pages = Array.prototype.slice.call(
    document.querySelectorAll("[data-page]")
  );

  /* ---------- Active route ------------------------------------------------ */

  function currentRoute() {
    var hash = window.location.hash;
    return ROUTES.indexOf(hash) !== -1 ? hash : "#/home";
  }

  function syncActiveRoute() {
    var route = currentRoute();
    var pageName = route.replace("#/", "");

    navLinks.forEach(function (link) {
      if (link.getAttribute("href") === route) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    pages.forEach(function (page) {
      page.hidden = page.getAttribute("data-page") !== pageName;
    });
  }

  window.addEventListener("hashchange", syncActiveRoute);
  syncActiveRoute();

  /* ---------- Journey data ------------------------------------------------ */

  var STORAGE_KEY = "sthir:startedAt";
  var RUNS_KEY = "sthir:runs";
  var DAY_SECONDS = 86400;
  var DAY_MS = 86400000;
  var MAX_RUNS = 30;

  var RANKS = [
    { days: 0, name: "নবীন", en: "Beginner" },
    { days: 3, name: "জাগরণ", en: "Awakening" },
    { days: 7, name: "সুশৃঙ্খল", en: "Disciplined" },
    { days: 14, name: "একাগ্র", en: "Focused" },
    { days: 21, name: "অবিচল", en: "Resilient" },
    { days: 30, name: "যোদ্ধা", en: "Warrior" },
    { days: 45, name: "রক্ষক", en: "Guardian" },
    { days: 60, name: "শীর্ষ", en: "Elite" },
    { days: 90, name: "মাস্টার", en: "Master" },
    { days: 120, name: "কিংবদন্তি", en: "Legend" },
    { days: 180, name: "গ্র্যান্ডমাস্টার", en: "Grandmaster" },
    { days: 365, name: "চ্যাম্পিয়ন", en: "Champion" }
  ];

  var bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  var bnMonths = [
    "জানু", "ফেব", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টে", "অক্টোব", "নভে", "ডিসে"
  ];

  var RESET_REASONS = {
    porn: "পর্নোগ্রাফিক কনটেন্ট দেখেছি",
    facebook: "ফেসবুক / ইনস্টাগ্রামে অনুপযুক্ত কনটেন্ট দেখেছি",
    social: "অন্যান্য সোশ্যাল মিডিয়ায় অনুপযুক্ত কনটেন্ট দেখেছি",
    web: "অন্য ওয়েবসাইট বা অ্যাপে অনুপযুক্ত কনটেন্ট দেখেছি",
    multiple: "একাধিক সূত্রে অনুপযুক্ত কনটেন্ট দেখেছি",
    other: "অন্য কিছু",
    /* Earlier builds saved these codes; keep their labels readable. */
    explicit: "অশ্লীল কনটেন্ট দেখেছি",
    commitment: "নিজের প্রতিশ্রুতি ভেঙেছি",
    fresh: "নতুন করে শুরু করতে চাই"
  };

  var CHECK_ICON =
    '<svg class="step__stateicon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
    '<path d="m5.5 12.5 4.3 4.3 8.7-9" />' +
    "</svg>";

  var LOCK_ICON =
    '<svg class="step__stateicon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" focusable="false">' +
    '<rect x="5" y="10.5" width="14" height="9.5" rx="2" />' +
    '<path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />' +
    "</svg>";

  function toBengali(value) {
    return String(value).replace(/[0-9]/g, function (digit) {
      return bnDigits[Number(digit)];
    });
  }

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function formatDate(timestamp, withYear) {
    var date = new Date(timestamp);
    var text = toBengali(date.getDate()) + " " + bnMonths[date.getMonth()];

    if (withYear) {
      text += " " + toBengali(date.getFullYear());
    }

    return text;
  }



  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return (
        {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
        }[character] || character
      );
    });
  }

  /* Only these two keys are ever written; check-ins stay untouched. */
  function saveStartedAt(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(value));
    } catch (error) {
      /* Private mode / storage blocked: keep counting in memory. */
    }
  }

  function loadStartedAt() {
    var stored = null;

    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      stored = null;
    }

    var value = Number(stored);
    var valid =
      stored !== null && isFinite(value) && value > 0 && value <= Date.now();

    if (!valid) {
      value = Date.now();
      saveStartedAt(value);
    }

    return value;
  }

  function loadRuns() {
    var parsed = [];

    try {
      parsed = JSON.parse(window.localStorage.getItem(RUNS_KEY) || "[]");
    } catch (error) {
      parsed = [];
    }

    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(function (run) {
        return (
          run &&
          isFinite(run.startedAt) &&
          isFinite(run.endedAt) &&
          run.endedAt >= run.startedAt
        );
      })
      .map(function (run) {
        var reason =
          typeof run.reason === "string" && RESET_REASONS[run.reason]
            ? run.reason
            : "";

        return {
          startedAt: Number(run.startedAt),
          endedAt: Number(run.endedAt),
          days:
            typeof run.days === "number" && isFinite(run.days)
              ? Math.max(0, Math.floor(run.days))
              : null,
          rank: typeof run.rank === "string" ? run.rank.slice(0, 40) : "",
          reason: reason,
          note: typeof run.note === "string" ? run.note.slice(0, 300) : ""
        };
      })
      .sort(function (a, b) {
        return b.endedAt - a.endedAt;
      })
      .slice(0, MAX_RUNS);
  }

  function saveRuns() {
    try {
      window.localStorage.setItem(RUNS_KEY, JSON.stringify(runs));
    } catch (error) {
      /* History stays in memory when storage is unavailable. */
    }
  }

  var startedAt = loadStartedAt();
  var runs = loadRuns();

  function rankIndexForDays(days) {
    var index = 0;

    for (var i = 0; i < RANKS.length; i += 1) {
      if (days >= RANKS[i].days) index = i;
    }

    return index;
  }

  /* ---------- Element references ----------------------------------------- */

  var dial = document.querySelector("[data-dial]");
  var daysEl = document.querySelector("[data-days]");
  var rankNameEl = document.querySelector("[data-rank-name]");
  var rankIconEl = document.querySelector("[data-rank-icon]");
  var nextRankLabelEl = document.querySelector("[data-next-rank-label]");
  var nextRankNameEl = document.querySelector("[data-next-rank-name]");
  var nextRankLeftEl = document.querySelector("[data-next-rank-left]");
  var nextRankBar = document.querySelector("[data-next-rank-bar]");
  var nextRankProgress = document.querySelector("[data-next-rank-progress]");
  var secondsRing = document.querySelector("[data-progress-seconds]");
  var rankRing = document.querySelector("[data-progress-rank]");
  var hoursEl = document.querySelector('[data-unit="hours"]');
  var minutesEl = document.querySelector('[data-unit="minutes"]');
  var secondsEl = document.querySelector('[data-unit="seconds"]');
  var resetButton = document.querySelector("[data-timer-reset]");
  var resetDialog = document.getElementById("reset-dialog");
  var resetNote = document.getElementById("reset-note");
  var toastEl = document.querySelector("[data-toast]");
  var toastCloseEl = document.querySelector("[data-toast-close]");
  var toastTimer = null;

  var rankCardNameEl = document.querySelector("[data-rank-current]");
  var rankCardEnEl = document.querySelector("[data-rank-current-en]");
  var rankBadgeSvg = document.querySelector("[data-rank-badge] svg");
  var rankProgressEl = document.querySelector("[data-rank-progress]");
  var rankProgressBarEl = document.querySelector("[data-rank-progress-bar]");
  var rankProgressLabelEl = document.querySelector(
    "[data-rank-progress-label]"
  );
  var rankProgressCountEl = document.querySelector(
    "[data-rank-progress-count]"
  );
  var rankHintEl = document.querySelector("[data-rank-hint]");
  var statDaysEl = document.querySelector("[data-stat-days]");
  var statStartEl = document.querySelector("[data-stat-start]");
  var stepEls = Array.prototype.slice.call(
    document.querySelectorAll("[data-step]")
  );
  var stepsCountEl = document.querySelector("[data-steps-count]");
  var summaryEls = Array.prototype.slice.call(
    document.querySelectorAll("[data-summary]")
  );
  var stageEls = {};

  Array.prototype.forEach.call(
    document.querySelectorAll("[data-stage-role]"),
    function (element) {
      stageEls[element.getAttribute("data-stage-role")] = element;
    }
  );

  var streaksEl = document.querySelector("[data-streaks]");
  var historyFilterEl = document.querySelector("[data-history-filter]");
  var totalResetsEl = document.querySelector("[data-total-resets]");
  var longestStreakEl = document.querySelector("[data-longest-streak]");
  var historyEmptyEl = document.querySelector("[data-history-empty]");
  var historyEmptyTextEl = document.querySelector("[data-history-empty-text]");

  var secondsLength = secondsRing
    ? 2 * Math.PI * secondsRing.r.baseVal.value
    : 0;
  var rankLength = rankRing ? 2 * Math.PI * rankRing.r.baseVal.value : 0;

  if (secondsRing) {
    secondsRing.style.strokeDasharray =
      secondsLength + " " + secondsLength;
  }

  if (rankRing) {
    rankRing.style.strokeDasharray = rankLength + " " + rankLength;
  }

  /* ---------- Home render ------------------------------------------------- */

  function renderHome(elapsed, days) {
    if (!dial || !daysEl) return;

    var hours = Math.floor((elapsed % DAY_SECONDS) / 3600);
    var minutes = Math.floor((elapsed % 3600) / 60);
    var seconds = elapsed % 60;

    daysEl.textContent = toBengali(days);
    hoursEl.textContent = toBengali(pad2(hours));
    minutesEl.textContent = toBengali(pad2(minutes));
    secondsEl.textContent = toBengali(pad2(seconds));

    /* Ring 1: one full turn every 60 seconds. */
    if (secondsRing) {
      secondsRing.style.strokeDashoffset = String(
        secondsLength * (1 - seconds / 60)
      );
    }

    /* Ring 2: progress from the current rank to the next one. */
    var currentIndex = rankIndexForDays(days);
    var currentRank = RANKS[currentIndex];
    var nextRank = RANKS[currentIndex + 1] || null;
    var rankFraction = 1;

    if (nextRank) {
      var tierStart = currentRank.days * DAY_SECONDS;
      var tierEnd = nextRank.days * DAY_SECONDS;

      rankFraction = Math.min(
        1,
        Math.max(0, (elapsed - tierStart) / (tierEnd - tierStart))
      );

      var daysLeft = Math.ceil(
        (nextRank.days * DAY_SECONDS - elapsed) / DAY_SECONDS
      );

      nextRankLabelEl.textContent = "পরের র‍্যাঙ্ক";
      nextRankNameEl.textContent = nextRank.name;
      nextRankLeftEl.textContent = "আর " + toBengali(daysLeft) + " দিন";
      nextRankBar.style.width = Math.round(rankFraction * 100) + "%";

      nextRankProgress.setAttribute(
        "aria-valuemin",
        String(currentRank.days)
      );
      nextRankProgress.setAttribute("aria-valuemax", String(nextRank.days));
      nextRankProgress.setAttribute(
        "aria-valuenow",
        String(Math.min(days, nextRank.days))
      );
      nextRankProgress.setAttribute(
        "aria-label",
        nextRank.name + " পর্যন্ত অগ্রগতি"
      );
    } else {
      nextRankLabelEl.textContent = "সর্বোচ্চ র‍্যাঙ্ক";
      nextRankNameEl.textContent = currentRank.name;
      nextRankLeftEl.textContent = "শীর্ষে আছেন";
      nextRankBar.style.width = "100%";

      nextRankProgress.setAttribute("aria-valuemax", "100");
      nextRankProgress.setAttribute("aria-valuenow", "100");
      nextRankProgress.setAttribute(
        "aria-label",
        "সর্বোচ্চ র‍্যাঙ্কে পৌঁছেছেন"
      );
    }

    if (rankRing) {
      rankRing.style.strokeDashoffset = String(
        rankLength * (1 - rankFraction)
      );
    }

    rankNameEl.textContent = currentRank.name;

    if (rankIconEl) {
      var rankIcon = iconMarkup(currentIndex);

      if (rankIcon && rankIconEl.innerHTML.trim() !== rankIcon) {
        rankIconEl.innerHTML = rankIcon;
      }
    }

    dial.setAttribute(
      "aria-label",
      "শুরু থেকে " +
        toBengali(days) +
        " দিন " +
        toBengali(hours) +
        " ঘণ্টা " +
        toBengali(minutes) +
        " মিনিট " +
        toBengali(seconds) +
        " সেকেন্ড, র‍্যাঙ্ক " +
        currentRank.name
    );
  }

  /* ---------- Rank render ------------------------------------------------ */

  function iconNode(index) {
    var row = stepEls[index];

    return row ? row.querySelector(".step__icon svg") : null;
  }

  function iconMarkup(index) {
    var svg = iconNode(index);

    return svg ? svg.outerHTML : "";
  }

  function setStage(element, rank, tag, state) {
    if (!element) return;

    if (!rank) {
      element.hidden = true;
      return;
    }

    element.hidden = false;
    element.className = "stage stage--" + state;
    element.innerHTML =
      '<span class="stage__tag">' +
      tag +
      '</span><span class="stage__name">' +
      rank.name +
      '</span><span class="stage__meta">' +
      toBengali(rank.days) +
      " দিন</span>";
  }

  function renderStages(index) {
    setStage(stageEls.prev, index > 0 ? RANKS[index - 1] : null, "আগের", "done");
    setStage(stageEls.current, RANKS[index], "এখন", "current");
    setStage(
      stageEls.next,
      RANKS[index + 1] || null,
      "পরের",
      "locked"
    );
  }

  function renderSteps(index) {
    stepEls.forEach(function (element, i) {
      var state =
        i < index ? "done" : i === index ? "current" : "locked";

      element.className = "step step--" + state;

      if (state === "current") {
        element.setAttribute("aria-current", "step");
      } else {
        element.removeAttribute("aria-current");
      }

      var meta = element.querySelector(".step__meta");
      if (!meta) return;

      if (state === "current") {
        meta.className = "step__meta step__meta--now";
        meta.textContent = "এখন";
        return;
      }

      meta.className = "step__meta";

      if (state === "done") {
        meta.innerHTML =
          '<span class="sr-only">আনলক</span>' +
          CHECK_ICON +
          toBengali(RANKS[i].days) +
          " দিন";
      } else {
        meta.innerHTML =
          '<span class="sr-only">লক</span>' +
          LOCK_ICON +
          toBengali(RANKS[i].days) +
          " দিন";
      }
    });
  }

  function renderSummary(index) {
    summaryEls.forEach(function (element) {
      var key = element.getAttribute("data-summary");
      var value = RANKS.length;

      if (key === "unlocked") value = index + 1;
      if (key === "remain") value = RANKS.length - index - 1;

      element.textContent = toBengali(value);
    });

    if (stepsCountEl) {
      stepsCountEl.textContent = toBengali(RANKS.length) + "টি";
    }
  }

  function renderRank(days) {
    if (!rankCardNameEl) return;

    var index = rankIndexForDays(days);
    var current = RANKS[index];
    var next = RANKS[index + 1] || null;

    rankCardNameEl.textContent = current.name;

    if (rankCardEnEl) {
      rankCardEnEl.textContent =
        current.en + " · " + toBengali(current.days) + " দিন";
    }

    if (rankBadgeSvg) {
      var badgeSource = iconNode(index);

      if (badgeSource) rankBadgeSvg.innerHTML = badgeSource.innerHTML;
    }

    if (next) {
      rankProgressLabelEl.textContent = "পরের ধাপ — " + next.name;
      rankProgressCountEl.textContent =
        toBengali(days) + " / " + toBengali(next.days) + " দিন";
      rankProgressBarEl.style.width =
        Math.round(Math.min(1, days / next.days) * 100) + "%";

      rankProgressEl.setAttribute("aria-valuemin", "0");
      rankProgressEl.setAttribute("aria-valuemax", String(next.days));
      rankProgressEl.setAttribute(
        "aria-valuenow",
        String(Math.min(days, next.days))
      );
      rankProgressEl.setAttribute(
        "aria-label",
        next.name + " ধাপের অগ্রগতি"
      );

      rankHintEl.textContent =
        "আর " +
        toBengali(next.days - days) +
        " দিন, তারপর " +
        next.name +
        "।";
    } else {
      rankProgressLabelEl.textContent = "সর্বোচ্চ ধাপ";
      rankProgressCountEl.textContent = toBengali(days) + " দিন";
      rankProgressBarEl.style.width = "100%";

      rankProgressEl.setAttribute("aria-valuemin", "0");
      rankProgressEl.setAttribute("aria-valuemax", "100");
      rankProgressEl.setAttribute("aria-valuenow", "100");
      rankProgressEl.setAttribute(
        "aria-label",
        "সর্বোচ্চ ধাপে পৌঁছেছেন"
      );

      rankHintEl.textContent = "সর্বোচ্চ ধাপে আছেন — অভিনন্দন।";
    }

    if (statDaysEl) statDaysEl.textContent = toBengali(days) + " দিন";

    if (statStartEl) statStartEl.textContent = formatDate(startedAt, true);

    renderStages(index);
    renderSteps(index);
    renderSummary(index);
  }

  /* ---------- History render --------------------------------------------- */

  var HISTORY_FILTERS = { all: true, active: true, reset: true };
  var historyFilter = "all";
  var historyDays = 0;

  function runDays(run) {
    return typeof run.days === "number" && isFinite(run.days)
      ? Math.max(0, Math.floor(run.days))
      : Math.max(0, Math.floor((run.endedAt - run.startedAt) / DAY_MS));
  }

  function historySessions(currentDays) {
    var total = runs.length;
    var sessions = [
      {
        number: total + 1,
        days: currentDays,
        startedAt: startedAt,
        endedAt: null,
        active: true,
        reason: ""
      }
    ];

    runs.forEach(function (run, index) {
      sessions.push({
        number: total - index,
        days: runDays(run),
        startedAt: run.startedAt,
        endedAt: run.endedAt,
        active: false,
        reason: (run.note || "").trim() || RESET_REASONS[run.reason] || ""
      });
    });

    return sessions;
  }

  function durationText(days, active) {
    if (days < 1) return active ? "আজ শুরু" : "১ দিনের কম";

    return toBengali(days) + " দিন";
  }

  function streakDates(session) {
    var thisYear = new Date().getFullYear();
    var startYear = new Date(session.startedAt).getFullYear();
    var endYear = session.endedAt
      ? new Date(session.endedAt).getFullYear()
      : startYear;
    var withYear = startYear !== thisYear || endYear !== thisYear;

    if (session.active) {
      return "শুরু " + formatDate(session.startedAt, withYear);
    }

    return (
      "শুরু " +
      formatDate(session.startedAt, withYear) +
      " · শেষ " +
      formatDate(session.endedAt, withYear)
    );
  }

  function streakMarkup(session) {
    return (
      '<li class="streak' +
      (session.active ? " streak--active" : " streak--reset") +
      '">' +
      '<div class="streak__head">' +
      '<span class="streak__no">স্ট্রিক ' +
      toBengali(session.number) +
      "</span>" +
      '<span class="streak__tag">' +
      (session.active ? "সক্রিয়" : "রিসেট") +
      "</span>" +
      "</div>" +
      '<p class="streak__days">' +
      durationText(session.days, session.active) +
      "</p>" +
      '<p class="streak__meta">' +
      streakDates(session) +
      "</p>" +
      (session.reason
        ? '<p class="streak__reason">কারণ — ' +
          escapeHtml(session.reason) +
          "</p>"
        : "") +
      "</li>"
    );
  }

  function renderHistory(days) {
    if (!streaksEl) return;

    historyDays = days;

    var sessions = historySessions(days);
    var longest = 0;
    var html = "";

    sessions.forEach(function (session) {
      if (session.days > longest) longest = session.days;

      var visible =
        historyFilter === "all" ||
        (historyFilter === "active" && session.active) ||
        (historyFilter === "reset" && !session.active);

      if (visible) html += streakMarkup(session);
    });

    if (totalResetsEl) {
      totalResetsEl.textContent = toBengali(runs.length);
    }

    if (longestStreakEl) {
      longestStreakEl.textContent = toBengali(longest) + " দিন";
    }

    streaksEl.innerHTML = html;
    streaksEl.hidden = !html;

    if (historyEmptyTextEl) {
      historyEmptyTextEl.textContent =
        historyFilter === "reset"
          ? "এখনো কোনো রিসেট হয়নি"
          : "এখনো কোনো হিস্টরি নেই";
    }

    if (historyEmptyEl) historyEmptyEl.hidden = !!html;
  }

  if (historyFilterEl) {
    historyFilterEl.addEventListener("click", function (event) {
      var target = event.target;
      var button =
        target && target.closest ? target.closest("[data-filter]") : null;

      if (!button) return;

      var value = button.getAttribute("data-filter");

      if (!HISTORY_FILTERS[value]) return;

      historyFilter = value;

      Array.prototype.forEach.call(
        historyFilterEl.querySelectorAll("[data-filter]"),
        function (element) {
          element.setAttribute(
            "aria-pressed",
            element === button ? "true" : "false"
          );
        }
      );

      renderHistory(historyDays);
    });
  }

  /* ---------- Reset ------------------------------------------------------- */

  var lastRenderedDay = null;

  function hideToast() {
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }

    if (toastEl) toastEl.hidden = true;
  }

  function showToast() {
    if (!toastEl) return;

    hideToast();
    toastEl.hidden = false;

    toastTimer = window.setTimeout(hideToast, 5200);
  }

  if (toastCloseEl) {
    toastCloseEl.addEventListener("click", hideToast);
  }

  if (resetButton && resetDialog) {
    resetButton.addEventListener("click", function () {
      resetDialog.returnValue = "";

      if (resetNote) resetNote.value = "";

      if (typeof resetDialog.showModal === "function") {
        resetDialog.showModal();
      } else {
        resetDialog.setAttribute("open", "");
      }

      if (dialogBody) dialogBody.scrollTop = 0;

      lockPageScroll();
      syncDialogViewport(true);

      /* Focus the sheet, not the note: opening the keyboard before the user
         taps the field is what made this modal jump on small screens. */
      if (dialogBody) dialogBody.focus();
    });

    resetDialog.addEventListener("close", function () {
      /* Unlock first: a throw in the archive path below must never leave the
         page with overflow:hidden. */
      unlockPageScroll();

      if (resetDialog.returnValue === "reset") {
        var endedAt = Date.now();
        var days = Math.max(
          0,
          Math.floor((endedAt - startedAt) / DAY_MS)
        );
        var rankName = RANKS[rankIndexForDays(days)].name;
        var note = resetNote
          ? resetNote.value.trim().slice(0, 300)
          : "";

        runs.unshift({
          startedAt: startedAt,
          endedAt: endedAt,
          days: days,
          rank: rankName,
          note: note
        });
        runs = runs.slice(0, MAX_RUNS);
        saveRuns();

        startedAt = endedAt;
        saveStartedAt(startedAt);

        lastRenderedDay = null;
        renderAll(true);
        showToast();
      }

      /* Return focus without yanking the page: the trigger is already in
         view, and iOS may have panned the layout while the keyboard was up. */
      try {
        resetButton.focus({ preventScroll: true });
      } catch (error) {
        resetButton.focus();
      }
    });

    /* ---------- Dialog viewport (virtual keyboard) ------------------------ */

    var dialogBody = resetDialog.querySelector(".confirm__body");
    var dialogActions = resetDialog.querySelector(".confirm__actions");
    var viewportState = { height: -1, top: -1, layout: -1 };
    var revealTimer = 0;
    var lockedScrollY = 0;
    var COMPACT_HEIGHT = 248;

    function syncDialogViewport(force) {
      var vv = window.visualViewport;
      var height = Math.round(vv ? vv.height : window.innerHeight);
      var top = Math.round(vv ? vv.offsetTop : 0);
      var layout = Math.round(window.innerHeight);

      if (
        !force &&
        height === viewportState.height &&
        top === viewportState.top &&
        layout === viewportState.layout
      ) {
        return;
      }

      viewportState.height = height;
      viewportState.top = top;
      viewportState.layout = layout;

      var root = document.documentElement;

      root.style.setProperty("--vv-height", height + "px");
      root.style.setProperty("--vv-top", top + "px");
      root.style.setProperty("--vp-height", layout + "px");

      /* Short visual viewport (landscape + keyboard): trim the dialog chrome
         so the note and the action bar never overlap. */
      resetDialog.classList.toggle("is-compact", height <= COMPACT_HEIGHT);
    }

    function queueViewportSync() {
      /* Applying three custom properties is cheaper than a frame of lag.
         The state guard inside makes repeat events no-ops. */
      syncDialogViewport(false);
    }

    /* Scroll only the dialog body, and only by the missing amount. */
    function revealActiveField() {
      if (!dialogBody || !resetDialog.open) return;

      var field = document.activeElement;

      if (!field || field === dialogBody || !resetDialog.contains(field)) {
        return;
      }

      var fieldRect = field.getBoundingClientRect();
      var bodyRect = dialogBody.getBoundingClientRect();
      var actionsRect = dialogActions
        ? dialogActions.getBoundingClientRect()
        : null;
      var topLimit = bodyRect.top + 10;
      var bottomLimit = actionsRect
        ? actionsRect.top - 8
        : bodyRect.bottom - 10;
      var space = bottomLimit - topLimit;
      var target = fieldRect;
      var group = field.closest ? field.closest(".field") : null;
      var delta = 0;

      /* Keep the whole note block (label, box, chips) above the action bar
         when it fits — the chips are a typing aid, not hidden content. */
      if (group) {
        var groupRect = group.getBoundingClientRect();

        if (groupRect.height <= space) target = groupRect;
      }

      if (target.height > space) {
        delta = target.top - topLimit;
      } else if (target.bottom > bottomLimit) {
        delta = target.bottom - bottomLimit;
      } else if (target.top < topLimit) {
        delta = target.top - topLimit;
      }

      if (delta) dialogBody.scrollTop += Math.ceil(delta);

      /* On a very short screen the field can still sit under the action bar;
         scroll the rest of the way rather than leave the caret hidden. */
      if (
        field.getBoundingClientRect().bottom > bottomLimit &&
        dialogBody.scrollTop < dialogBody.scrollHeight - dialogBody.clientHeight
      ) {
        dialogBody.scrollTop = dialogBody.scrollHeight;
      }
    }

    function scheduleReveal(delay) {
      window.clearTimeout(revealTimer);
      revealTimer = window.setTimeout(revealActiveField, delay);
    }

    function onViewportChange() {
      queueViewportSync();

      if (resetDialog.open) scheduleReveal(140);
    }

    resetDialog.addEventListener("focusin", function () {
      scheduleReveal(280);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", onViewportChange);
      window.visualViewport.addEventListener("scroll", onViewportChange);
    }

    window.addEventListener("resize", onViewportChange);

    function lockPageScroll() {
      var doc = document.documentElement;
      var gap = window.innerWidth - doc.clientWidth;

      lockedScrollY = window.scrollY || window.pageYOffset || 0;

      if (gap > 0) doc.style.setProperty("--scrollbar-gap", gap + "px");

      doc.setAttribute("data-dialog-open", "true");
    }

    function unlockPageScroll() {
      var doc = document.documentElement;

      doc.removeAttribute("data-dialog-open");
      doc.style.removeProperty("--scrollbar-gap");

      /* iOS Safari can pan the page to reach a focused field even with the
         body locked; put it back where the user left it. */
      if ((window.scrollY || window.pageYOffset) !== lockedScrollY) {
        window.scrollTo(0, lockedScrollY);
      }
    }

    /* ---------- Note chips -------------------------------------------------- */

    var noteChips = Array.prototype.slice.call(
      document.querySelectorAll("[data-note-chip]")
    );

    noteChips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        if (!resetNote) return;

        var word = chip.getAttribute("data-note-chip") || "";
        var value = resetNote.value;
        var start = resetNote.selectionStart;
        var end = resetNote.selectionEnd;

        if (typeof start !== "number" || typeof end !== "number") {
          start = value.length;
          end = value.length;
        }

        var before = value.slice(0, start);
        var after = value.slice(end);
        var glue = before && !/\s$/.test(before) ? " " : "";
        var inserted = glue + word;
        var next = (before + inserted + after).slice(0, 300);
        var caret = Math.min(start + inserted.length, next.length);

        resetNote.value = next;
        resetNote.focus();

        try {
          resetNote.setSelectionRange(caret, caret);
        } catch (error) {
          /* Older engines without selection support just keep the caret. */
        }
      });
    });
  }

  /* ---------- Clock loop -------------------------------------------------- */

  function renderAll(force) {
    var elapsed = Math.max(
      0,
      Math.floor((Date.now() - startedAt) / 1000)
    );
    var days = Math.floor(elapsed / DAY_SECONDS);

    renderHome(elapsed, days);

    if (force || days !== lastRenderedDay) {
      lastRenderedDay = days;
      renderRank(days);
      renderHistory(days);
    }
  }

  renderAll(true);
  window.setInterval(function () {
    renderAll(false);
  }, 1000);

  /* ---------- Install prompt and offline copy ----------------------------- */

  var installButton = document.querySelector("[data-install]");
  var installText = document.querySelector("[data-install-text]");
  var offlineText = document.querySelector("[data-offline-text]");
  var offlineBadge = document.querySelector("[data-offline-badge]");
  var installPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function updateInstallCard() {
    if (!installText) return;

    if (isStandaloneMode()) {
      installText.textContent =
        "অ্যাপ ইনস্টল করা আছে — হোম স্ক্রিনের আইকন থেকেই খুলুন।";
      if (installButton) installButton.hidden = true;
      return;
    }

    if (installPrompt) {
      installText.textContent =
        "হোম স্ক্রিনে যোগ করলে অ্যাপের মতোই খোলে — ঠিকানা বার ছাড়া, ইন্টারনেট ছাড়াও।";
      if (installButton) installButton.hidden = false;
      return;
    }

    if (installButton) installButton.hidden = true;
    installText.textContent =
      "ব্রাউজারের মেনু থেকে “হোম স্ক্রিনে যোগ করুন” বা “Install app” বেছে নিন।";
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    installPrompt = event;
    updateInstallCard();
  });

  window.addEventListener("appinstalled", function () {
    installPrompt = null;
    updateInstallCard();
  });

  if (installButton) {
    installButton.addEventListener("click", function () {
      if (!installPrompt) return;

      installPrompt.prompt();
      installPrompt.userChoice.then(function () {
        installPrompt = null;
        updateInstallCard();
      });
    });
  }

  updateInstallCard();

  if (
    "serviceWorker" in navigator &&
    window.location.protocol.indexOf("http") === 0
  ) {
    window.addEventListener("load", function () {
      navigator.serviceWorker
        .register("./sw.js")
        .then(function () {
          if (offlineText) {
            offlineText.textContent =
              "অ্যাপের ফাইলগুলো এই ডিভাইসে জমা আছে — ইন্টারনেট ছাড়াও খুলবে।";
          }
          if (offlineBadge) offlineBadge.hidden = false;
        })
        .catch(function () {
          if (offlineText) {
            offlineText.textContent =
              "এই ব্রাউজারে অফলাইন কপি চালু করা গেল না।";
          }
        });
    });
  } else if (offlineText) {
    offlineText.textContent =
      "অফলাইন কপি তখনই কাজ করে, যখন অ্যাপটি ওয়েব সার্ভার থেকে খোলা হয়।";
  }

  /* ---------- Tap ripple --------------------------------------------------- */

  var RIPPLE_SELECTOR =
    ".btn, .iconbtn, .pillbtn, .brand, .navitem, .resetbtn, .toast__close, .chip, .filterbtn, .sos-choice, .sos__exit, .sos-skip";
  var rippleReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  function rippleLayer(host) {
    var layer = host.querySelector(".ripple-layer");

    if (!layer) {
      layer = document.createElement("span");
      layer.className = "ripple-layer";
      layer.setAttribute("aria-hidden", "true");
      host.appendChild(layer);
    }

    return layer;
  }

  function spawnRipple(host, clientX, clientY) {
    if (!host || rippleReducedMotion.matches) return;
    if (host.disabled || host.getAttribute("aria-disabled") === "true") return;

    var layer = rippleLayer(host);
    var rect = layer.getBoundingClientRect();
    var x = clientX - rect.left;
    var y = clientY - rect.top;

    if (typeof clientX !== "number") {
      x = rect.width / 2;
      y = rect.height / 2;
    }

    var radius = Math.max(
      Math.sqrt(x * x + y * y),
      Math.sqrt((rect.width - x) * (rect.width - x) + y * y),
      Math.sqrt(x * x + (rect.height - y) * (rect.height - y)),
      Math.sqrt(
        (rect.width - x) * (rect.width - x) +
          (rect.height - y) * (rect.height - y)
      )
    );

    var ink = document.createElement("span");
    ink.className = "ripple";
    ink.style.width = radius * 2 + "px";
    ink.style.height = radius * 2 + "px";
    ink.style.left = x - radius + "px";
    ink.style.top = y - radius + "px";

    layer.appendChild(ink);

    ink.addEventListener("animationend", function () {
      ink.remove();
    });

    /* Safety net: remove even if the animation never reports back. */
    window.setTimeout(function () {
      if (ink.parentNode) ink.parentNode.removeChild(ink);
    }, 700);
  }

  function rippleHost(event) {
    var node = event.target;

    if (!node || !node.closest) return null;

    return node.closest(RIPPLE_SELECTOR);
  }

  document.addEventListener(
    "pointerdown",
    function (event) {
      if (event.button && event.button !== 0) return;

      var host = rippleHost(event);

      if (host) spawnRipple(host, event.clientX, event.clientY);
    },
    { passive: true }
  );

  /* Keyboard activation gets a ripple from the centre. */
  document.addEventListener("keydown", function (event) {
    if (event.repeat) return;
    if (event.key !== "Enter" && event.key !== " ") return;

    var host = rippleHost(event);

    if (host) spawnRipple(host);
  });

  /* ---------- SOS flow ----------------------------------------------------- */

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
  var timerRingEl = document.querySelector("[data-timer-dots]");
  var timerDots = [];
  var breathStarted = false;

  if (timerRingEl) {
    var SVG_NS = "http://www.w3.org/2000/svg";

    for (var timerDotIndex = 0; timerDotIndex < 60; timerDotIndex += 1) {
      var timerDotAngle = ((timerDotIndex * 6) - 90) * (Math.PI / 180);
      var timerDot = document.createElementNS(SVG_NS, "circle");

      timerDot.setAttribute(
        "cx",
        (100 + 88 * Math.cos(timerDotAngle)).toFixed(2)
      );
      timerDot.setAttribute(
        "cy",
        (100 + 88 * Math.sin(timerDotAngle)).toFixed(2)
      );
      timerDot.setAttribute("r", "2.6");
      timerDot.setAttribute("class", "tmr__dot");
      timerRingEl.appendChild(timerDot);
      timerDots.push(timerDot);
    }
  }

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
    { label: "শ্বাস নিন", seconds: 4, scale: 1 },
    { label: "ধরে রাখুন", seconds: 4, scale: 1 },
    { label: "ছাড়ুন", seconds: 6, scale: 0.72 }
  ];

  var SOS_GROUND = [
    "৫টি জিনিস দেখুন",
    "৪টি জিনিস স্পর্শ করুন",
    "৩টি শব্দ শুনুন",
    "২টি গন্ধ খুঁজুন",
    "১টি স্বাদ মনে করুন"
  ];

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
    breatheLabel.textContent = "প্রস্তুত";
    breatheCount.textContent = "";
    breatheRound.textContent = "৩ রাউন্ড · ৪২ সেকেন্ড";
  }

  function prepareBreathe() {
    breathStarted = false;
    resetBreatheVisual();

    if (sosNextBtn) sosNextBtn.textContent = "শ্বাস শুরু করুন";
  }

  function clearTimerDots() {
    timerDots.forEach(function (dot) {
      dot.classList.remove("is-on");
    });
  }

  function beginBreathing() {
    var phase = 0;
    var round = 1;
    var left = SOS_BREATH[0].seconds;

    breatheRound.textContent = "রাউন্ড ১ / ৩";

    function paintPhase() {
      var current = SOS_BREATH[phase];

      breatheLabel.textContent = current.label;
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
          breatheLabel.textContent = "হয়ে গেছে";
          breatheCount.textContent = "";
          breatheRound.textContent = "৩ রাউন্ড শেষ";
          return;
        }

        breatheRound.textContent = "রাউন্ড " + toBengali(round) + " / ৩";
      }

      left = SOS_BREATH[phase].seconds;
      paintPhase();
    }, 1000);

    sosTimers.push(id);
  }

  function startBreathe() {
    if (!breatheCircle || breathStarted) return;

    breathStarted = true;
    sosNextBtn.textContent = "পরের ধাপ";
    breatheLabel.textContent = "প্রস্তুত হোন";
    breatheCount.textContent = "৩";
    breatheRound.textContent = "শ্বাস শুরু হচ্ছে";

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
    var elapsed = 0;

    clearTimerDots();
    sosTimerEl.classList.remove("is-done");
    sosTimerNote.textContent = "বাকি সময়";

    function paint() {
      sosTimerEl.textContent =
        toBengali(pad2(Math.floor(left / 60))) +
        ":" +
        toBengali(pad2(left % 60));
    }

    paint();

    var id = window.setInterval(function () {
      left -= 1;
      elapsed += 1;

      if (timerDots[elapsed - 1]) {
        timerDots[elapsed - 1].classList.add("is-on");
      }

      paint();

      if (left > 0) return;

      window.clearInterval(id);
      sosTimerEl.classList.add("is-done");
      sosTimerNote.textContent = "সময় শেষ";
    }, 1000);

    sosTimers.push(id);
  }

  function resetRecite() {
    sosReciteCount = 0;

    if (!sosReciteCountEl) return;

    sosReciteCountEl.textContent = "০ / ৩";
    sosReciteBtn.classList.remove("is-done");
  }

  function startGrounding() {
    if (!groundNumEl) return;

    var index = 0;
    var left = 15;

    function showPrompt(resetBar) {
      groundNumEl.textContent = toBengali(5 - index);
      groundTextEl.textContent = SOS_GROUND[index];
      groundMetaEl.textContent = toBengali(index + 1) + " / ৫";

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
        groundTextEl.textContent = "পাঁচটি ধাপ শেষ";
        groundMetaEl.textContent = "শেষ";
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

    sosNextBtn.textContent = step === SOS_TOTAL ? "শেষ করুন" : "পরের ধাপ";

    paintSosDots(step);
    sosStatusEl.textContent = "ধাপ " + toBengali(step) + " / ৫";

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
      sosTimerEl.textContent = "০১:০০";
      sosTimerEl.classList.remove("is-done");
      sosTimerNote.textContent = "বাকি সময়";
    }

    if (groundNumEl) {
      groundNumEl.textContent = "৫";
      groundTextEl.textContent = SOS_GROUND[0];
      groundMetaEl.textContent = "১ / ৫";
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

    sosNextBtn.textContent = "পরের ধাপ";
    paintSosDots(0);
    resetSosVisuals();
  }

  if (sosIntroEl && sosRunEl) {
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
      sosReciteCountEl.textContent = toBengali(sosReciteCount) + " / ৩";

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

  /* ---------- Screen hide / privacy mode --------------------------------- */

  var privacyButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-privacy-toggle]")
  );

  function setPrivacy(isOn) {
    document.documentElement.setAttribute(
      "data-privacy",
      isOn ? "on" : "off"
    );

    var label = isOn ? "স্ক্রিন দেখান" : "স্ক্রিন লুকান";

    privacyButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", String(isOn));
      button.setAttribute("aria-label", label);
      button.setAttribute("title", label);

      var hiddenIcon = button.querySelector('[data-icon="off"]');
      var shownIcon = button.querySelector('[data-icon="on"]');

      if (hiddenIcon) hiddenIcon.hidden = isOn;
      if (shownIcon) shownIcon.hidden = !isOn;
    });
  }

  privacyButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var isOn = button.getAttribute("aria-pressed") !== "true";
      setPrivacy(isOn);
    });
  });

  setPrivacy(false);
})();
