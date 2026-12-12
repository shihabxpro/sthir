/* ==========================================================================
   সবর — navigation shell, home counter, rank and history
   - the SOS flow lives in sos.js and is mounted from here
   - hash routes keep aria-current="page" in sync
   - the eye-off button toggles a private (blurred) screen
   - home dial, rank page and history all read the same startedAt timestamp
   ========================================================================== */

import { initSos } from "./sos.js";
import {
  initI18n,
  setLang,
  getLang,
  t,
  num,
  pad2,
  days as daysText,
  daysLeft,
  dayUnit,
  rankName,
  rankAlt,
  monthName,
  elapsedLabel,
  streakCount,
  quoteOfDay
} from "./i18n.js";

(function () {
  "use strict";

  initI18n();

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

  var REASONS = {
    bn: {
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
    },
    en: {
      porn: "Saw pornographic content",
      facebook: "Saw unsuitable content on Facebook / Instagram",
      social: "Saw unsuitable content on other social media",
      web: "Saw unsuitable content on another website or app",
      multiple: "Saw unsuitable content from several sources",
      other: "Something else",
      explicit: "Saw explicit content",
      commitment: "Broke my own commitment",
      fresh: "Wanted a fresh start"
    }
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
    return num(value);
  }

  function formatDate(timestamp, withYear) {
    var date = new Date(timestamp);
    var text = num(date.getDate()) + " " + monthName(date.getMonth());

    if (withYear) {
      text += " " + num(date.getFullYear());
    }

    return text;
  }

  function reasonLabel(code) {
    var table = REASONS[getLang()] || REASONS.bn;

    return Object.prototype.hasOwnProperty.call(table, code)
      ? table[code]
      : "";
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
        var knownReason =
          typeof run.reason === "string" &&
          (Object.prototype.hasOwnProperty.call(REASONS.bn, run.reason) ||
            Object.prototype.hasOwnProperty.call(REASONS.en, run.reason));
        var reason = knownReason ? run.reason : "";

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
  var dayUnitEl = document.querySelector("[data-day-unit]");
  var rankNameEl = document.querySelector("[data-rank-name]");
  var rankIconEl = document.querySelector("[data-rank-icon]");
  var nextRankLabelEl = document.querySelector("[data-next-rank-label]");
  var nextRankNameEl = document.querySelector("[data-next-rank-name]");
  var nextRankLeftEl = document.querySelector("[data-next-rank-left]");
  var nextRankBar = document.querySelector("[data-next-rank-bar]");
  var nextRankProgress = document.querySelector("[data-next-rank-progress]");
  var secondDotsEl = document.querySelector("[data-second-dots]");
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

  var quoteTextEl = document.querySelector("[data-quote-text]");
  var clearButton = document.querySelector("[data-clear-history]");
  var clearDialog = document.getElementById("clear-dialog");
  var clearSummaryEl = document.querySelector("[data-clear-summary]");
  var clearDialogTextEl = document.querySelector(
    "[data-clear-dialog-text]"
  );

  /* 60 dots, one per second of the current minute. */
  var secondDots = [];
  var lastPaintedSecond = -1;

  if (secondDotsEl) {
    for (var secondDotIndex = 0; secondDotIndex < 60; secondDotIndex += 1) {
      var secondDotAngle =
        ((secondDotIndex * 6) - 90) * (Math.PI / 180);
      var secondDot = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "circle"
      );

      secondDot.setAttribute(
        "cx",
        (140 + 124 * Math.cos(secondDotAngle)).toFixed(2)
      );
      secondDot.setAttribute(
        "cy",
        (140 + 124 * Math.sin(secondDotAngle)).toFixed(2)
      );
      secondDot.setAttribute("r", "2.4");
      secondDot.setAttribute("class", "dial__sec");
      secondDotsEl.appendChild(secondDot);
      secondDots.push(secondDot);
    }
  }

  var rankLength = rankRing ? 2 * Math.PI * rankRing.r.baseVal.value : 0;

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

    /* Ring 1: one dot fills per second, clockwise from the top. */
    if (seconds !== lastPaintedSecond) {
      for (
        var secondIndex = 0;
        secondIndex < secondDots.length;
        secondIndex += 1
      ) {
        secondDots[secondIndex].classList.toggle(
          "is-on",
          secondIndex <= seconds
        );
      }

      lastPaintedSecond = seconds;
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

      var daysRemaining = Math.ceil(
        (nextRank.days * DAY_SECONDS - elapsed) / DAY_SECONDS
      );

      nextRankLabelEl.textContent = t("nextRank");
      nextRankNameEl.textContent = rankName(nextRank);
      nextRankLeftEl.textContent = daysLeft(daysRemaining);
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
        t("rankProgressAria", { rank: rankName(nextRank) })
      );
    } else {
      nextRankLabelEl.textContent = t("topRank");
      nextRankNameEl.textContent = rankName(currentRank);
      nextRankLeftEl.textContent = t("atTop");
      nextRankBar.style.width = "100%";

      nextRankProgress.setAttribute("aria-valuemax", "100");
      nextRankProgress.setAttribute("aria-valuenow", "100");
      nextRankProgress.setAttribute("aria-label", t("topRankAria"));
    }

    if (rankRing) {
      rankRing.style.strokeDashoffset = String(
        rankLength * (1 - rankFraction)
      );
    }

    rankNameEl.textContent = rankName(currentRank);

    if (dayUnitEl) dayUnitEl.textContent = dayUnit(days);

    if (rankIconEl) {
      var rankIcon = iconMarkup(currentIndex);

      if (rankIcon && rankIconEl.innerHTML.trim() !== rankIcon) {
        rankIconEl.innerHTML = rankIcon;
      }
    }

    dial.setAttribute(
      "aria-label",
      elapsedLabel(days, hours, minutes, seconds) + rankName(currentRank)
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
      rankName(rank) +
      '</span><span class="stage__meta">' +
      daysText(rank.days) +
      "</span>";
  }

  function renderStages(index) {
    setStage(
      stageEls.prev,
      index > 0 ? RANKS[index - 1] : null,
      t("stagePrev"),
      "done"
    );
    setStage(stageEls.current, RANKS[index], t("stageNow"), "current");
    setStage(
      stageEls.next,
      RANKS[index + 1] || null,
      t("stageNext"),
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
        meta.textContent = t("now");
        return;
      }

      meta.className = "step__meta";

      if (state === "done") {
        meta.innerHTML =
          '<span class="sr-only">' +
          t("unlocked") +
          "</span>" +
          CHECK_ICON +
          daysText(RANKS[i].days);
      } else {
        meta.innerHTML =
          '<span class="sr-only">' +
          t("locked") +
          "</span>" +
          LOCK_ICON +
          daysText(RANKS[i].days);
      }
    });
  }

  function renderStepNames() {
    stepEls.forEach(function (element, index) {
      var name = element.querySelector(".step__name");
      var alt = element.querySelector(".step__en");
      var rank = RANKS[index];

      if (!rank) return;
      if (name) name.textContent = rankName(rank);
      if (alt) alt.textContent = rankAlt(rank);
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
      stepsCountEl.textContent = t("stepsCount", { n: num(RANKS.length) });
    }
  }

  function renderRank(days) {
    if (!rankCardNameEl) return;

    var index = rankIndexForDays(days);
    var current = RANKS[index];
    var next = RANKS[index + 1] || null;

    rankCardNameEl.textContent = rankName(current);

    if (rankCardEnEl) {
      rankCardEnEl.textContent = rankAlt(current);
    }

    if (rankBadgeSvg) {
      var badgeSource = iconNode(index);

      if (badgeSource) rankBadgeSvg.innerHTML = badgeSource.innerHTML;
    }

    if (next) {
      rankProgressLabelEl.textContent = t("nextStage", {
        rank: rankName(next)
      });
      rankProgressCountEl.textContent = t("progressCount", {
        a: num(days),
        b: daysText(next.days)
      });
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
        t("stageProgressAria", { rank: rankName(next) })
      );

      rankHintEl.textContent = t("daysThenRank", {
        n: daysText(next.days - days),
        rank: rankName(next)
      });
    } else {
      rankProgressLabelEl.textContent = t("topStage");
      rankProgressCountEl.textContent = daysText(days);
      rankProgressBarEl.style.width = "100%";

      rankProgressEl.setAttribute("aria-valuemin", "0");
      rankProgressEl.setAttribute("aria-valuemax", "100");
      rankProgressEl.setAttribute("aria-valuenow", "100");
      rankProgressEl.setAttribute("aria-label", t("topStageAria"));

      rankHintEl.textContent = t("topStageHint");
    }

    if (statDaysEl) statDaysEl.textContent = daysText(days);

    if (statStartEl) statStartEl.textContent = formatDate(startedAt, true);

    renderStepNames();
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
        reason: (run.note || "").trim() || reasonLabel(run.reason)
      });
    });

    return sessions;
  }

  function durationText(count, active) {
    if (count < 1) return active ? t("startedToday") : t("underDay");

    return daysText(count);
  }

  function streakDates(session) {
    var thisYear = new Date().getFullYear();
    var startYear = new Date(session.startedAt).getFullYear();
    var endYear = session.endedAt
      ? new Date(session.endedAt).getFullYear()
      : startYear;
    var withYear = startYear !== thisYear || endYear !== thisYear;

    if (session.active) {
      return t("startedOn", {
        date: formatDate(session.startedAt, withYear)
      });
    }

    return t("startedEnded", {
      start: formatDate(session.startedAt, withYear),
      end: formatDate(session.endedAt, withYear)
    });
  }

  function streakMarkup(session) {
    return (
      '<li class="streak' +
      (session.active ? " streak--active" : " streak--reset") +
      '">' +
      '<div class="streak__head">' +
      '<span class="streak__no">' +
      t("streakNo", { n: num(session.number) }) +
      "</span>" +
      '<span class="streak__tag">' +
      (session.active ? t("active") : t("reset")) +
      "</span>" +
      "</div>" +
      '<p class="streak__days">' +
      durationText(session.days, session.active) +
      "</p>" +
      '<p class="streak__meta">' +
      streakDates(session) +
      "</p>" +
      (session.reason
        ? '<p class="streak__reason" data-i18n-skip>' +
          escapeHtml(t("reason", { note: session.reason })) +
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
      longestStreakEl.textContent = daysText(longest);
    }

    streaksEl.innerHTML = html;
    streaksEl.hidden = !html;

    if (historyEmptyTextEl) {
      historyEmptyTextEl.textContent =
        historyFilter === "reset" ? t("noResets") : t("noHistory");
    }

    if (historyEmptyEl) historyEmptyEl.hidden = !!html;
  }

  var lastQuoteKey = "";

  function renderQuote(force) {
    if (!quoteTextEl) return;

    var today = new Date();
    var key =
      today.getFullYear() + "-" + today.getMonth() + "-" + today.getDate();

    if (!force && key === lastQuoteKey) return;

    lastQuoteKey = key;
    quoteTextEl.textContent = quoteOfDay();
  }

  /* Settings card state: the button is useless with an empty archive. */
  function updateHistoryCard() {
    var count = runs.length;

    if (clearButton) clearButton.disabled = count === 0;

    if (clearSummaryEl) {
      clearSummaryEl.textContent = count
        ? t("clearSummary", { n: streakCount(count) })
        : t("clearSummaryEmpty");
    }

    if (clearDialogTextEl) {
      clearDialogTextEl.textContent = t("clearDialogText", {
        n: streakCount(count)
      });
    }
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

  function showToast(title, text) {
    if (!toastEl) return;

    var toastTitleEl = toastEl.querySelector(".toast__title");
    var toastTextEl = toastEl.querySelector(".toast__text");

    if (toastTitleEl) {
      toastTitleEl.textContent = title || t("freshStartTitle");
    }

    if (toastTextEl) {
      toastTextEl.textContent = text || t("freshStartText");
    }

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
        var archivedRank = RANKS[rankIndexForDays(days)].name;
        var note = resetNote
          ? resetNote.value.trim().slice(0, 300)
          : "";

        runs.unshift({
          startedAt: startedAt,
          endedAt: endedAt,
          days: days,
          rank: archivedRank,
          note: note
        });
        runs = runs.slice(0, MAX_RUNS);
        saveRuns();
        updateHistoryCard();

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

        /* Use the visible label so the inserted word follows the app
           language; the attribute only covers older markup. */
        var word =
          (chip.textContent || "").trim() ||
          chip.getAttribute("data-note-chip") ||
          "";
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
    renderQuote(false);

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
  var offlineState = "pending";

  function updateOfflineCard() {
    if (!offlineText) return;

    if (offlineState === "ready") {
      offlineText.textContent = t("offlineReady");
      if (offlineBadge) offlineBadge.hidden = false;
      return;
    }

    if (offlineState === "failed") {
      offlineText.textContent = t("offlineFailed");
      return;
    }

    if (offlineState === "insecure") {
      offlineText.textContent = t("offlineNeedsHttp");
    }
  }

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function updateInstallCard() {
    if (!installText) return;

    if (isStandaloneMode()) {
      installText.textContent = t("installStandalone");
      if (installButton) installButton.hidden = true;
      return;
    }

    if (installPrompt) {
      installText.textContent = t("installPrompt");
      if (installButton) installButton.hidden = false;
      return;
    }

    if (installButton) installButton.hidden = true;
    installText.textContent = t("installManual");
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
          offlineState = "ready";
          updateOfflineCard();
        })
        .catch(function () {
          offlineState = "failed";
          updateOfflineCard();
        });
    });
  } else {
    offlineState = "insecure";
    updateOfflineCard();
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

  initSos({ toBengali: toBengali, pad2: pad2 });

  /* ---------- Screen hide / privacy mode --------------------------------- */

  var privacyButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-privacy-toggle]")
  );

  var privacyOn = false;

  function setPrivacy(isOn) {
    privacyOn = isOn;
    document.documentElement.setAttribute(
      "data-privacy",
      isOn ? "on" : "off"
    );

    var label = isOn ? t("showScreen") : t("hideScreen");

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

  /* ---------- Start time --------------------------------------------------- */

  var startSummaryEl = document.querySelector("[data-start-summary]");
  var startDialog = document.getElementById("start-dialog");
  var startInput = document.getElementById("start-input");
  var startErrorEl = document.querySelector("[data-start-error]");
  var startForm = document.getElementById("start-form");
  var editStartButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-edit-start]")
  );
  var startTrigger = null;
  var pendingStart = 0;
  var MIN_START = new Date(2000, 0, 1).getTime();

  function padClock(value) {
    return num(pad2(value));
  }

  function formatClock(timestamp) {
    var date = new Date(timestamp);

    return padClock(date.getHours()) + ":" + padClock(date.getMinutes());
  }

  function formatDateTime(timestamp) {
    return formatDate(timestamp, true) + ", " + formatClock(timestamp);
  }

  function toDateTimeLocal(timestamp) {
    var date = new Date(timestamp);

    return (
      date.getFullYear() +
      "-" +
      pad2(date.getMonth() + 1) +
      "-" +
      pad2(date.getDate()) +
      "T" +
      pad2(date.getHours()) +
      ":" +
      pad2(date.getMinutes())
    );
  }

  function earliestStart() {
    return runs.length ? Math.max(MIN_START, runs[0].endedAt) : MIN_START;
  }

  function updateStartSummary() {
    if (!startSummaryEl) return;

    startSummaryEl.textContent = t("startedOn", {
      date: formatDateTime(startedAt)
    });
  }

  function showStartError(message) {
    if (!startErrorEl) return;

    startErrorEl.textContent = message || "";
    startErrorEl.hidden = !message;

    if (startInput) {
      if (message) {
        startInput.setAttribute("aria-invalid", "true");
      } else {
        startInput.removeAttribute("aria-invalid");
      }
    }
  }

  function openStartDialog(trigger) {
    if (!startDialog || !startInput) return;

    var now = Date.now();
    var earliest = earliestStart();
    var value = Math.min(now, Math.max(earliest, startedAt));

    startTrigger = trigger || null;
    pendingStart = 0;
    startDialog.returnValue = "";
    showStartError("");

    startInput.min = toDateTimeLocal(earliest);
    startInput.max = toDateTimeLocal(now);
    startInput.value = toDateTimeLocal(value);

    if (typeof startDialog.showModal === "function") {
      startDialog.showModal();
    } else {
      startDialog.setAttribute("open", "");
    }

    var body = startDialog.querySelector(".confirm__body");

    if (body) {
      try {
        body.focus({ preventScroll: true });
      } catch (error) {
        body.focus();
      }
    }
  }

  if (startForm && startDialog) {
    startForm.addEventListener("submit", function (event) {
      var submitter = event.submitter;

      if (submitter && submitter.value === "cancel") return;

      var raw = startInput ? startInput.value : "";

      if (!raw) {
        event.preventDefault();
        showStartError(t("startPick"));
        return;
      }

      var chosen = new Date(raw).getTime();
      var now = Date.now();

      if (!isFinite(chosen)) {
        event.preventDefault();
        showStartError(t("startInvalid"));
        return;
      }

      if (chosen > now) {
        event.preventDefault();
        showStartError(t("startFuture"));
        return;
      }

      if (chosen < MIN_START) {
        event.preventDefault();
        showStartError(t("startTooOld"));
        return;
      }

      if (chosen < earliestStart()) {
        event.preventDefault();
        showStartError(t("startBeforeReset"));
        return;
      }

      pendingStart = chosen;
      startDialog.returnValue = "save";
    });

    startDialog.addEventListener("close", function () {
      if (startDialog.returnValue === "save" && pendingStart) {
        startedAt = pendingStart;
        saveStartedAt(startedAt);
        lastRenderedDay = null;
        renderAll(true);
        updateStartSummary();
        showToast(t("startUpdatedTitle"), t("startUpdatedText"));
      }

      pendingStart = 0;

      if (startTrigger && startTrigger.focus) {
        try {
          startTrigger.focus({ preventScroll: true });
        } catch (error) {
          startTrigger.focus();
        }
      }

      startTrigger = null;
    });
  }

  if (startInput) {
    startInput.addEventListener("input", function () {
      if (startErrorEl && !startErrorEl.hidden) showStartError("");
    });
  }

  editStartButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      openStartDialog(button);
    });
  });

  updateStartSummary();

  /* ---------- Clear history ------------------------------------------------ */

  var clearTrigger = null;

  function openClearDialog(trigger) {
    if (!clearDialog || !clearButton || clearButton.disabled) return;

    clearTrigger = trigger || null;
    clearDialog.returnValue = "";
    updateHistoryCard();

    if (typeof clearDialog.showModal === "function") {
      clearDialog.showModal();
    } else {
      clearDialog.setAttribute("open", "");
    }

    var body = clearDialog.querySelector(".confirm__body");

    if (body) {
      try {
        body.focus({ preventScroll: true });
      } catch (error) {
        body.focus();
      }
    }
  }

  if (clearButton && clearDialog) {
    clearButton.addEventListener("click", function () {
      openClearDialog(clearButton);
    });

    clearDialog.addEventListener("close", function () {
      /* This dialog has no fields, so the page was never locked; only the
         archive changes. The running streak keeps its startedAt. */
      if (clearDialog.returnValue === "clear") {
        runs = [];
        saveRuns();
        updateHistoryCard();
        lastRenderedDay = null;
        renderAll(true);
        showToast(t("clearDoneTitle"), t("clearDoneText"));
      }

      if (clearTrigger && clearTrigger.focus) {
        try {
          clearTrigger.focus({ preventScroll: true });
        } catch (error) {
          clearTrigger.focus();
        }
      }

      clearTrigger = null;
    });
  }

  updateHistoryCard();

  /* ---------- Theme -------------------------------------------------------- */

  var THEME_KEY = "sthir:theme";
  var THEME_BG_LIGHT = "#f3f0e8";
  var THEME_BG_DARK = "#121715";
  var themeButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-theme-choice]")
  );
  var themeMedia = window.matchMedia("(prefers-color-scheme: dark)");
  var themeChoice = "system";
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  try {
    var storedTheme = window.localStorage.getItem(THEME_KEY);

    if (
      storedTheme === "light" ||
      storedTheme === "dark" ||
      storedTheme === "system"
    ) {
      themeChoice = storedTheme;
    }
  } catch (error) {
    themeChoice = "system";
  }

  function resolvedTheme(choice) {
    if (choice === "dark") return "dark";
    if (choice === "light") return "light";

    return themeMedia.matches ? "dark" : "light";
  }

  function updateThemeButtons() {
    themeButtons.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("data-theme-choice") === themeChoice
          ? "true"
          : "false"
      );
    });
  }

  function applyTheme(choice, persist) {
    themeChoice = choice;

    var resolved = resolvedTheme(choice);

    document.documentElement.setAttribute("data-theme", resolved);
    updateThemeButtons();

    if (themeMeta) {
      themeMeta.setAttribute(
        "content",
        resolved === "dark" ? THEME_BG_DARK : THEME_BG_LIGHT
      );
    }

    if (!persist) return;

    try {
      window.localStorage.setItem(THEME_KEY, choice);
    } catch (error) {
      /* Private mode: the choice stays for this session. */
    }
  }

  themeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      applyTheme(button.getAttribute("data-theme-choice"), true);
    });
  });

  function onSystemThemeChange() {
    if (themeChoice === "system") applyTheme("system", false);
  }

  if (typeof themeMedia.addEventListener === "function") {
    themeMedia.addEventListener("change", onSystemThemeChange);
  } else if (typeof themeMedia.addListener === "function") {
    themeMedia.addListener(onSystemThemeChange);
  }

  applyTheme(themeChoice, false);

  /* ---------- Language ---------------------------------------------------- */

  var langButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-lang-choice]")
  );

  function updateLangButtons() {
    langButtons.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        button.getAttribute("data-lang-choice") === getLang()
          ? "true"
          : "false"
      );
    });
  }

  function changeLanguage(next) {
    if (next !== "bn" && next !== "en") return;
    if (next === getLang()) return;

    setLang(next);
    document.title = t("appTitle");
    updateLangButtons();
    updateStartSummary();
    updateInstallCard();
    updateOfflineCard();
    setPrivacy(privacyOn);
    hideToast();
    updateHistoryCard();
    renderQuote(true);
    lastRenderedDay = null;
    renderAll(true);
  }

  langButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      changeLanguage(button.getAttribute("data-lang-choice"));
    });
  });

  document.title = t("appTitle");
  updateLangButtons();
})();
