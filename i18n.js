/* ==========================================================================
   সবর — language and number formatting
   - Bengali is the source language; English strings live here
   - static markup is translated by walking text nodes and attributes, so the
     HTML stays readable and no per-element key attributes are needed
   - dynamic strings go through t() / days() / num()
   ========================================================================== */

"use strict";

var BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
var BN_MONTHS = [
  "জানু", "ফেব", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টে", "অক্টোব", "নভে", "ডিসে"
];
var EN_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

/* Bengali source text -> English, for text nodes and static attributes.
   Keys are compared with zero-width joiners removed. */
var STATIC_EN = {
  "মূল কনটেন্টে যান": "Skip to main content",
  "হোম": "Home",
  "র‍্যাঙ্ক": "Rank",
  "হিস্টরি": "History",
  "সেটিংস": "Settings",
  "আপনার স্ট্রিক": "Your streak",
  "চলমান স্ট্রিক": "Current streak",
  "আজকের কথা": "Today's line",
  "যে আনন্দ কয়েক মুহূর্তের, তার জন্য নিজের দীর্ঘমেয়াদি শান্তি বিসর্জন দিও না।": "Don't trade your long-term peace for a joy that lasts a few minutes.",
  "দিন": "days",
  "নবীন": "Beginner",
  "জাগরণ": "Awakening",
  "সুশৃঙ্খল": "Disciplined",
  "একাগ্র": "Focused",
  "অবিচল": "Resilient",
  "যোদ্ধা": "Warrior",
  "রক্ষক": "Guardian",
  "শীর্ষ": "Elite",
  "মাস্টার": "Master",
  "কিংবদন্তি": "Legend",
  "গ্র্যান্ডমাস্টার": "Grandmaster",
  "চ্যাম্পিয়ন": "Champion",
  "পরের র‍্যাঙ্ক": "Next rank",
  "০ দিন": "0 days",
  "শুরু": "Start",
  "পথের ধাপ": "Path stages",
  "আগের": "Previous",
  "এখন": "Now",
  "পরের": "Next",
  "৩ দিন": "3 days",
  "৭ দিন": "7 days",
  "১৪ দিন": "14 days",
  "২১ দিন": "21 days",
  "৩০ দিন": "30 days",
  "৪৫ দিন": "45 days",
  "৬০ দিন": "60 days",
  "৯০ দিন": "90 days",
  "১২০ দিন": "120 days",
  "১৮০ দিন": "180 days",
  "৩৬৫ দিন": "365 days",
  "সব ধাপ": "All stages",
  "১২টি": "12",
  "লক": "Locked",
  "সর্বোচ্চ": "Top",
  "আনলক": "Unlocked",
  "বাকি": "Left",
  "মোট": "Total",
  "এক দিন বাদ পড়লে কিছু হারায় না। আবার শুরু করলেই হবে।": "Missing a day loses nothing. Just start again.",
  "আপনার প্রতিটি স্ট্রিকের হিসাব ও অগ্রগতি।": "Every streak, its days and progress.",
  "মোট রিসেট": "Total resets",
  "দীর্ঘতম স্ট্রিক": "Longest streak",
  "সব": "All",
  "সক্রিয়": "Active",
  "এখনো কোনো হিস্টরি নেই": "No history yet",
  "ইনস্টল, অফলাইন ও ডেটা — সব এক জায়গায়।": "Install, offline copy and data — all here.",
  "ফোনে ইনস্টল করুন": "Install on your phone",
  "হোম স্ক্রিনে যোগ করলে অ্যাপের মতোই খোলে — ঠিকানা বার ছাড়া, ইন্টারনেট ছাড়াও।": "Add it to your home screen to open it like an app — no address bar, even offline.",
  "ইনস্টল করুন": "Install",
  "অফলাইন কপি": "Offline copy",
  "অ্যাপের ফাইলগুলো এই ডিভাইসে জমা হচ্ছে…": "Saving the app files on this device…",
  "প্রস্তুত": "Ready",
  "আপনার ডেটা": "Your data",
  "দিনের হিসাব, র‍্যাঙ্ক আর পুরো হিস্টরি শুধু এই ডিভাইসের ব্রাউজারে জমা থাকে। কোনো সার্ভারে যায় না। ব্রাউজার ডেটা ক্লিয়ার করলে বা অ্যাপ মুছে ফেললে সেগুলোও মুছে যাবে।": "Day count, rank and full history are kept only in this device's browser. Nothing goes to a server. Clearing browser data or removing the app will erase them too.",
  "হিস্টরি মুছুন": "Clear history",
  "সব হিস্টরি মুছুন": "Clear all history",
  "সব হিস্টরি মুছবেন?": "Clear all history?",
  "পুরোনো স্ট্রিকগুলো তারিখ ও কারণসহ এই ডিভাইস থেকে মুছে যাবে। এটি আর ফিরিয়ে আনা যাবে না।": "Saved streaks, with their dates and reasons, will be removed from this device. This can't be undone.",
  "হিস্টরি মুছলে কী হয়": "What clearing history does",
  "হিস্টরি মুছলে শুধু জমে থাকা পুরোনো স্ট্রিকগুলো, তাদের তারিখ আর কারণ মুছে যায়। চলমান স্ট্রিক চলতেই থাকে। একবার মুছে ফেললে সেটি আর ফিরিয়ে আনা যায় না।": "Clearing history removes only the saved streaks, along with their dates and reasons. Your current streak keeps running. Once removed, they can't be brought back.",
  "কীভাবে কাজ করে": "How it works",
  "কাউন্টার কীভাবে চলে": "How the counter works",
  "কাউন্টার আপনার শুরুর সময় ধরে হিসাব রাখে। অ্যাপ বন্ধ থাকলেও সময় এগোয়, আবার খুললেই সঠিক দিন দেখবে। ইন্টারনেট বা অ্যাকাউন্টের দরকার নেই।": "The counter counts from your start time. Time keeps moving while the app is closed, and the right day shows when you return. No internet or account needed.",
  "র‍্যাঙ্ক কীভাবে বাড়ে": "How ranks grow",
  "নির্দিষ্ট সংখ্যক দিন পূর্ণ হলে নতুন র‍্যাঙ্ক আনলক হয় — মোট ১২টি ধাপ। কোন ধাপে আছেন আর পরের ধাপে পৌঁছাতে কত দিন বাকি, তা": "A new rank unlocks after a set number of days — 12 stages in all. To see your current stage and how many days remain, open the",
  "পেজে দেখা যায়।": " page.",
  "রিসেট করলে কী হয়": "What happens on reset",
  "পুরোনো স্ট্রিক মুছে যায় না। মোট দিন, র‍্যাঙ্ক, তারিখ আর কারণ নিয়ে সেটি": "Your old streak is not deleted. It is saved in",
  "তে জমা থাকে, আর কাউন্টার নতুন করে শূন্য থেকে শুরু হয়।": " with its total days, rank, dates and reason; the counter then starts again from zero.",
  "সবর · সংস্করণ ১.০ · সব ডেটা আপনার ফোনে": "Sabr · version 1.0 · all data on your phone",
  "SOS — উত্তেজনা এলে শান্ত হওয়ার গাইড": "SOS — a guide to calm down when urges hit",
  "এক মুহূর্ত থামুন": "Pause for a moment",
  "উত্তেজনা এলে শরীর আর মন একসাথে দ্রুত হয়ে ওঠে। পাঁচটি ছোট ধাপে নিজেকে থামান — একবারে একটা কাজ।": "When an urge hits, body and mind speed up together. Stop yourself in five small steps — one thing at a time.",
  "৩ মিনিট · যেকোনো সময় বন্ধ · স্ট্রিক অক্ষত": "3 minutes · stop anytime · streak stays intact",
  "শুরু করুন": "Start",
  "ধাপ ১ / ৫": "Step 1 / 5",
  "বন্ধ": "Close",
  "থামুন": "Stop",
  "ফোনটা নিচে রাখুন। বৃত্ত বড় হলে শ্বাস নিন, ছোট হলে ছাড়ুন।": "Put the phone down. Breathe in as the circle grows, out as it shrinks.",
  "৩ রাউন্ড · ৪২ সেকেন্ড": "3 rounds · 42 seconds",
  "শরীর": "Body",
  "শরীর নাড়ালে মনের গতি কমে। একটা একটা করে করুন।": "Moving the body slows the mind. Do them one at a time.",
  "উঠে দাঁড়ান": "Stand up",
  "ঘরে ২০ কদম হাঁটুন": "Walk 20 steps around the room",
  "এক গ্লাস পানি পান করুন": "Drink a glass of water",
  "ঠান্ডা পানি দিয়ে মুখ ধুয়ে নিন": "Wash your face with cold water",
  "০১:০০": "01:00",
  "বাকি সময়": "Time left",
  "মুখ ও দোয়া": "Face and dua",
  "আস্তে করে তিনবার পড়ুন।": "Recite it slowly three times.",
  "“হে আমার রব, শয়তানের কুমন্ত্রণা থেকে আপনার আশ্রয় চাই।”": "“My Lord, I seek refuge in You from the whisperings of Satan.”",
  "পড়েছি": "Recited",
  "০ / ৩": "0 / 3",
  "দোয়া এড়িয়ে যান": "Skip the dua",
  "মন সরান": "Shift your mind",
  "চোখ-কান-হাতকে কাজে লাগান। প্রতিটি ধাপে ১৫ সেকেন্ড।": "Use your eyes, ears and hands. 15 seconds for each step.",
  "৫": "5",
  "৫টি জিনিস দেখুন": "Notice 5 things",
  "১ / ৫": "1 / 5",
  "৪টি জিনিস স্পর্শ করুন": "Touch 4 things",
  "৩টি শব্দ শুনুন": "Hear 3 sounds",
  "২টি গন্ধ খুঁজুন": "Find 2 smells",
  "১টি স্বাদ মনে করুন": "Recall 1 taste",
  "একটা কাজ করুন": "Do one small thing",
  "এখনই ছোট একটা কাজ করুন — মনের পুরোনো পথটা ভাঙবে।": "Do one small task right now — it breaks the old mental path.",
  "ফোনটা অন্য ঘরে রেখে আসব": "I'll leave my phone in another room",
  "কাউকে ফোন করে বলব": "I'll call someone and tell them",
  "৫ মিনিটের জন্য বাইরে হাঁটব": "I'll walk outside for 5 minutes",
  "পরের ধাপ": "Next step",
  "উত্তেজনা কমেছে?": "Has the urge eased?",
  "একটা ধাপ শেষ করাই যথেষ্ট। বাকিটা সময় নেবে।": "Finishing one step is enough. The rest takes time.",
  "হ্যাঁ, ভালো আছি": "Yes, I'm okay",
  "না, আবার শুরু": "No, start again",
  "কাউন্ট রিসেট করবেন?": "Reset the count?",
  "আপনার বর্তমান স্ট্রিক শূন্যে নেমে যাবে। এই পরিবর্তন আর ফিরিয়ে নেওয়া যাবে না।": "Your current streak will drop to zero. This can't be undone.",
  "স্ট্রিক ভাঙার কারণ": "Why the streak broke",
  "ঐচ্ছিক": "Optional",
  "দ্রুত যোগ": "Quick add",
  "পর্ন": "Porn",
  "ফেসবুক": "Facebook",
  "ইনস্টাগ্রাম": "Instagram",
  "সোশ্যাল": "Social",
  "ওয়েব": "Web",
  "বাতিল": "Cancel",
  "রিসেট করে শুরু করুন": "Reset and start over",
  "একটি নতুন শুরু": "A fresh start",
  "আজ থেকেই নতুন যাত্রা শুরু হলো।": "A new journey starts today.",
  "শুরুর সময়": "Start time",
  "যেদিন থেকে হিসাব শুরু হবে, সেই তারিখ ও সময় বেছে নিন।": "Choose the date and time the count should start from.",
  "শুরুর সময় বদলান": "Change start time",
  "তারিখ ও সময়": "Date and time",
  "সংরক্ষণ করুন": "Save",
  "ভাষা": "Language",
  "অ্যাপের ভাষা বদলান।": "Change the app language.",
  "থিম": "Theme",
  "আলো ও অন্ধকার মোড।": "Light and dark mode.",
  "সিস্টেম": "System",
  "লাইট": "Light",
  "ডার্ক": "Dark",
  "বদলান": "Change",
  "বাংলা": "Bangla",
  "সবর": "Sabr",
  "ঘণ্টা": "hrs",
  "মিনিট": "min",
  "সেকেন্ড": "sec",
  "রিসেট": "Reset",
  "পদযাত্রা": "Journey",
  "প্রতিদিনের ছোট অভ্যাসেই ধাপ বাড়ে।": "Small daily habits move you up.",
  "আপনার র্যাঙ্ক": "Your rank",
  "মোট দিন": "Total days",
  "সবর — হোমে ফিরুন": "Sabr — back to home",
  "স্ক্রিন লুকান": "Hide screen",
  "স্ক্রিন দেখান": "Show screen",
  "SOS — উত্তেজনা এলে শান্ত হওয়ার ধাপ": "SOS — steps to calm down when urges hit",
  "প্রধান নেভিগেশন": "Main navigation",
  "দিনের সময়": "Time of day",
  "ধাপের সারসংক্ষেপ": "Stage summary",
  "হিস্টরি ফিল্টার": "History filters",
  "এখনকার কাজ": "Current task",
  "স্ট্রিক ভাঙার কারণ লিখুন...": "Write why the streak broke...",
  "দ্রুত শব্দ যোগ করুন": "Add a quick word",
  "বার্তা বন্ধ করুন": "Close message",
  "রাব্বি আউযুবিকা মিন হামাযাতিশ শায়াতীন": "Rabbi a‘ūdhu bika min hamazāti sh-shayāṭīn",
  "শুরু থেকে ০ দিন ০ ঘণ্টা ০ মিনিট ০ সেকেন্ড": "Since start: 0 days, 0 hours, 0 minutes, 0 seconds",
  "পরের র‍্যাঙ্ক পর্যন্ত অগ্রগতি": "Progress to the next rank",
  "জাগরণ ধাপের অগ্রগতি": "Progress to Awakening",
  "০ / ৩ দিন": "0 / 3 days",
  "আর ৩ দিন": "3 days left",
  "শুরু আজ": "Started today"
};

var DICT = {
  bn: {
    appTitle: "সবর — পরিষ্কার দিনের হিসাব",
    nextRank: "পরের র‍্যাঙ্ক",
    topRank: "সর্বোচ্চ র‍্যাঙ্ক",
    atTop: "শীর্ষে আছেন",
    rankProgressAria: "{rank} পর্যন্ত অগ্রগতি",
    topRankAria: "সর্বোচ্চ র‍্যাঙ্কে পৌঁছেছেন",
    stagePrev: "আগের",
    stageNow: "এখন",
    stageNext: "পরের",
    now: "এখন",
    unlocked: "আনলক",
    locked: "লক",
    stepsCount: "{n}টি",
    nextStage: "পরের ধাপ — {rank}",
    progressCount: "{a} / {b}",
    stageProgressAria: "{rank} ধাপের অগ্রগতি",
    daysThenRank: "আর {n}, তারপর {rank}।",
    topStage: "সর্বোচ্চ ধাপ",
    topStageAria: "সর্বোচ্চ ধাপে পৌঁছেছেন",
    topStageHint: "সর্বোচ্চ ধাপে আছেন — অভিনন্দন।",
    startedToday: "আজ শুরু",
    underDay: "১ দিনের কম",
    streakNo: "স্ট্রিক {n}",
    active: "সক্রিয়",
    reset: "রিসেট",
    reason: "কারণ — {note}",
    startedOn: "শুরু {date}",
    startedEnded: "শুরু {start} · শেষ {end}",
    noResets: "এখনো কোনো রিসেট হয়নি",
    noHistory: "এখনো কোনো হিস্টরি নেই",
    installStandalone: "অ্যাপ ইনস্টল করা আছে — হোম স্ক্রিনের আইকন থেকেই খুলুন।",
    installPrompt: "হোম স্ক্রিনে যোগ করলে অ্যাপের মতোই খোলে — ঠিকানা বার ছাড়া, ইন্টারনেট ছাড়াও।",
    installManual: "ব্রাউজারের মেনু থেকে “হোম স্ক্রিনে যোগ করুন” বা “Install app” বেছে নিন।",
    offlineReady: "অ্যাপের ফাইলগুলো এই ডিভাইসে জমা আছে — ইন্টারনেট ছাড়াও খুলবে।",
    offlineFailed: "এই ব্রাউজারে অফলাইন কপি চালু করা গেল না।",
    offlineNeedsHttp: "অফলাইন কপি তখনই কাজ করে, যখন অ্যাপটি ওয়েব সার্ভার থেকে খোলা হয়।",
    showScreen: "স্ক্রিন দেখান",
    hideScreen: "স্ক্রিন লুকান",
    startUpdatedTitle: "শুরুর সময় বদলানো হয়েছে",
    startUpdatedText: "কাউন্টার এখন নতুন সময় থেকে হিসাব করবে।",
    freshStartTitle: "একটি নতুন শুরু",
    freshStartText: "আজ থেকেই নতুন যাত্রা শুরু হলো।",
    startPick: "তারিখ ও সময় বেছে নিন।",
    startInvalid: "সঠিক তারিখ ও সময় দিন।",
    startFuture: "ভবিষ্যতের সময় দেওয়া যাবে না।",
    startBeforeReset: "শেষ রিসেটের আগে শুরু করা যাবে না।",
    startTooOld: "২০০০ সালের আগের সময় দেওয়া যাবে না।",
    clearDialogText: "এই ডিভাইস থেকে {n} মুছে যাবে — তারিখ, কারণ আর নোটসহ। চলমান স্ট্রিক আগের মতোই চলবে। এটি আর ফিরিয়ে আনা যাবে না।",
    clearDoneTitle: "হিস্টরি মুছে ফেলা হয়েছে",
    clearDoneText: "চলমান স্ট্রিক আগের মতোই চলছে।",
    ready: "প্রস্তুত",
    roundPlan: "৩ রাউন্ড · ৪২ সেকেন্ড",
    startBreath: "শ্বাস শুরু করুন",
    nextStep: "পরের ধাপ",
    finish: "শেষ করুন",
    readyLead: "প্রস্তুত হোন",
    breathStarting: "শ্বাস শুরু হচ্ছে",
    breatheIn: "শ্বাস নিন",
    hold: "ধরে রাখুন",
    breatheOut: "ছাড়ুন",
    doneBreath: "হয়ে গেছে",
    round: "রাউন্ড {n} / ৩",
    roundsDone: "৩ রাউন্ড শেষ",
    timeLeft: "বাকি সময়",
    timeUp: "সময় শেষ",
    reciteCount: "{n} / ৩",
    groundDone: "পাঁচটি ধাপ শেষ",
    done: "শেষ",
    stepStatus: "ধাপ {n} / ৫",
    stepOf: "{n} / ৫",
    ground1: "৫টি জিনিস দেখুন",
    ground2: "৪টি জিনিস স্পর্শ করুন",
    ground3: "৩টি শব্দ শুনুন",
    ground4: "২টি গন্ধ খুঁজুন",
    ground5: "১টি স্বাদ মনে করুন"
  },
  en: {
    appTitle: "Sabr — a clean-day counter",
    nextRank: "Next rank",
    topRank: "Top rank",
    atTop: "You're at the top",
    rankProgressAria: "Progress to {rank}",
    topRankAria: "You've reached the top rank",
    stagePrev: "Previous",
    stageNow: "Now",
    stageNext: "Next",
    now: "Now",
    unlocked: "Unlocked",
    locked: "Locked",
    stepsCount: "{n} stages",
    nextStage: "Next stage — {rank}",
    progressCount: "{a} / {b}",
    stageProgressAria: "Progress to {rank}",
    daysThenRank: "{n} to {rank}.",
    topStage: "Top stage",
    topStageAria: "You've reached the top stage",
    topStageHint: "You're at the top stage — congratulations.",
    startedToday: "Started today",
    underDay: "Less than a day",
    streakNo: "Streak {n}",
    active: "Active",
    reset: "Reset",
    reason: "Reason — {note}",
    startedOn: "Started {date}",
    startedEnded: "Started {start} · Ended {end}",
    noResets: "No resets yet",
    noHistory: "No history yet",
    installStandalone: "Installed — open it from the home-screen icon.",
    installPrompt: "Add it to your home screen to open it like an app — no address bar, even offline.",
    installManual: "Use your browser menu and choose “Add to Home screen” or “Install app”.",
    offlineReady: "App files are saved on this device — it opens offline too.",
    offlineFailed: "Offline copy couldn't be enabled in this browser.",
    offlineNeedsHttp: "Offline copy works when the app is served over http(s).",
    showScreen: "Show screen",
    hideScreen: "Hide screen",
    startUpdatedTitle: "Start time updated",
    startUpdatedText: "The counter now counts from the new time.",
    freshStartTitle: "A fresh start",
    freshStartText: "A new journey starts today.",
    startPick: "Pick a date and time.",
    startInvalid: "Enter a valid date and time.",
    startFuture: "The start can't be in the future.",
    startBeforeReset: "The start can't be before the last reset.",
    startTooOld: "The start can't be before 2000.",
    clearDialogText: "This deletes {n} from this device, along with the dates, reasons and notes. Your current streak keeps running. This can't be undone.",
    clearDoneTitle: "History cleared",
    clearDoneText: "Your current streak is still running.",
    ready: "Ready",
    roundPlan: "3 rounds · 42 seconds",
    startBreath: "Start breathing",
    nextStep: "Next step",
    finish: "Finish",
    readyLead: "Get ready",
    breathStarting: "Breathing starts",
    breatheIn: "Breathe in",
    hold: "Hold",
    breatheOut: "Breathe out",
    doneBreath: "Done",
    round: "Round {n} / 3",
    roundsDone: "3 rounds done",
    timeLeft: "Time left",
    timeUp: "Time's up",
    reciteCount: "{n} / 3",
    groundDone: "All five steps done",
    done: "Done",
    stepStatus: "Step {n} / 5",
    stepOf: "{n} / 5",
    ground1: "Notice 5 things",
    ground2: "Touch 4 things",
    ground3: "Hear 3 sounds",
    ground4: "Find 2 smells",
    ground5: "Recall 1 taste"
  }
};

var lang = "bn";
var textOriginals = new WeakMap();
var attrOriginals = new WeakMap();

/* One line a day under the home counter — written for this app, no invented
   attribution. Direct, second person; short enough to stay one breath. */
var QUOTES = [
  {
    bn: "যে আনন্দ কয়েক মুহূর্তের, তার জন্য নিজের দীর্ঘমেয়াদি শান্তি বিসর্জন দিও না।",
    en: "Don't trade your long-term peace for a joy that lasts a few minutes."
  },
  {
    bn: "আজকের কয়েক মিনিটের ধৈর্য কাল তোমাকে নিজের ওপর গর্ব করার সুযোগ দিতে পারে।",
    en: "A few minutes of patience today can give you a reason to be proud tomorrow."
  },
  {
    bn: "তুমি দুর্বল নও — তুমি শুধু এমন এক অভ্যাসের সঙ্গে লড়ছ, যা তোমাকে বারবার নিজের কাছেই হারিয়ে দেয়।",
    en: "You're not weak. You're fighting a habit that keeps making you lose to yourself."
  },
  {
    bn: "নিজের কাছে দেওয়া প্রতিশ্রুতি রক্ষা করাই আত্মসম্মানের প্রথম ধাপ।",
    en: "Keeping the promise you made to yourself is the first step to self-respect."
  },
  {
    bn: "সব ইচ্ছা পূরণ করতে হয় না — কিছু ইচ্ছাকে জয় করতে হয়।",
    en: "Not every urge has to be fulfilled. Some have to be beaten."
  },
  {
    bn: "তোমার ভবিষ্যৎ বদলাবে সেদিন, যেদিন তুমি মুহূর্তের ইচ্ছার চেয়ে নিজের সিদ্ধান্তকে বেশি গুরুত্ব দেবে।",
    en: "Your future changes the day you value your decision more than the urge of the moment."
  },
  {
    bn: "একাকী মুহূর্তে নেওয়া সিদ্ধান্তই তোমার চরিত্র গড়ে দেয়।",
    en: "The decisions you make when no one is watching are the ones that shape you."
  },
  {
    bn: "একবার ‘না’ বললে বুঝবে — ইচ্ছাটা তোমার চেয়ে বড় নয়।",
    en: "Say no once, and you'll see: the urge is not bigger than you."
  },
  {
    bn: "তুমি আজ যা বেছে নিচ্ছ, কাল সেটাই তোমার স্বাভাবিক হয়ে উঠবে।",
    en: "What you choose today will feel normal tomorrow."
  },
  {
    bn: "নিজের ওপর ভরসা ফেরে ছোট ছোট সিদ্ধান্তে, বড় বড় প্রতিশ্রুতিতে নয়।",
    en: "Self-trust is rebuilt by small decisions, not grand promises."
  }
];

function normalizeSpace(value) {
  return String(value).replace(/\s+/g, " ").trim();
}

function keyOf(value) {
  return normalizeSpace(value).replace(/\u200d/g, "");
}

/* Object keys keep their zero-width joiners; lookups strip them. Build a
   lookup table once so every entry is reachable by its clean form. */
var STATIC_LOOKUP = {};

Object.keys(STATIC_EN).forEach(function (key) {
  STATIC_LOOKUP[keyOf(key)] = STATIC_EN[key];
});

export function getLang() {
  return lang;
}

export function isEnglish() {
  return lang === "en";
}

export function num(value) {
  var text = String(value);

  if (lang === "en") return text;

  return text.replace(/[0-9]/g, function (digit) {
    return BN_DIGITS[Number(digit)];
  });
}

export function pad2(value) {
  return Number(value) < 10 ? "0" + Number(value) : String(value);
}

export function t(key, params) {
  var table = DICT[lang] || DICT.bn;
  var value = table[key];

  if (value === undefined) {
    value =
      lang === "en" && STATIC_LOOKUP[keyOf(key)] !== undefined
        ? STATIC_LOOKUP[keyOf(key)]
        : key;
  }

  if (params) {
    value = value.replace(/\{(\w+)\}/g, function (match, name) {
      return params[name] !== undefined ? params[name] : match;
    });
  }

  return value;
}

export function days(value) {
  var count = Math.max(0, Math.floor(value));

  if (lang === "en") {
    return count + (count === 1 ? " day" : " days");
  }

  return num(count) + " দিন";
}

/* Full sentence for the dial's aria-label, keeping singular units right. */
export function elapsedLabel(dayCount, hours, minutes, seconds) {
  var time = [hours, minutes, seconds];
  var words = ["hour", "minute", "second"];

  if (lang === "en") {
    var parts = time.map(function (value, index) {
      return value + " " + words[index] + (value === 1 ? "" : "s");
    });

    return "Since start: " + days(dayCount) + ", " + parts.join(", ") + ". Rank: ";
  }

  return (
    "শুরু থেকে " + days(dayCount) + ", " +
    num(hours) + " ঘণ্টা, " +
    num(minutes) + " মিনিট, " +
    num(seconds) + " সেকেন্ড, র‍্যাঙ্ক "
  );
}

export function daysLeft(value) {
  var count = Math.max(0, Math.floor(value));

  if (lang === "en") {
    return count + (count === 1 ? " day left" : " days left");
  }

  return "আর " + num(count) + " দিন";
}

export function dayUnit(value) {
  if (lang === "en") return Math.floor(value) === 1 ? "day" : "days";

  return "দিন";
}

/* "3 saved streaks" / "৩টি পুরোনো স্ট্রিক" — the noun travels with the
   number so sentences can stay in the dictionary. */
export function streakCount(value) {
  var count = Math.max(0, Math.floor(value));

  if (lang === "en") {
    return count + (count === 1 ? " saved streak" : " saved streaks");
  }

  return num(count) + "টি পুরোনো স্ট্রিক";
}

/* Stable for a whole local day, so the line changes at midnight and not on
   every reload. The mixed-radix key sidesteps DST-length days. */
export function quoteOfDay() {
  var now = new Date();
  var index =
    (now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate()) %
    QUOTES.length;
  var quote = QUOTES[index];

  return quote[lang] || quote.bn;
}

export function rankName(rank) {
  if (!rank) return "";
  return lang === "en" ? rank.en : rank.name;
}

export function rankAlt(rank) {
  if (!rank) return "";
  return lang === "en" ? rank.name : rank.en;
}

export function monthName(index) {
  return (lang === "en" ? EN_MONTHS : BN_MONTHS)[index];
}

function translateTextNode(node) {
  var entry = textOriginals.get(node);
  var current = node.nodeValue;

  if (!entry || (current !== entry.raw && current !== entry.translated)) {
    var leading = current.match(/^\s*/)[0];
    var trailing = current.match(/\s*$/)[0];
    var core = current.slice(leading.length, current.length - trailing.length);
    var translated = STATIC_LOOKUP[keyOf(core)];

    if (translated === undefined) return;

    entry = {
      raw: current,
      translated: leading + translated + trailing
    };
    textOriginals.set(node, entry);
  }

  if (lang === "en") {
    node.nodeValue = entry.translated;
  } else if (node.nodeValue === entry.translated) {
    node.nodeValue = entry.raw;
  }
}

function translateAttributes(scope) {
  var nodes = scope.querySelectorAll("[aria-label], [placeholder], [title]");

  Array.prototype.forEach.call(nodes, function (element) {
    var store = attrOriginals.get(element);

    if (!store) {
      store = {};
      attrOriginals.set(element, store);
    }

    ["aria-label", "placeholder", "title"].forEach(function (attribute) {
      if (!element.hasAttribute(attribute)) return;

      var current = element.getAttribute(attribute);
      var entry = store[attribute];

      if (!entry || (current !== entry.raw && current !== entry.translated)) {
        var translated = STATIC_LOOKUP[keyOf(current)];

        if (translated === undefined) return;

        entry = { raw: current, translated: translated };
        store[attribute] = entry;
      }

      if (lang === "en") {
        element.setAttribute(attribute, entry.translated);
      } else if (element.getAttribute(attribute) === entry.translated) {
        element.setAttribute(attribute, entry.raw);
      }
    });
  });
}

export function applyStaticTranslations(root) {
  var scope = root || document.body;

  if (!scope) return;

  var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
    acceptNode: function (node) {
      var parent = node.parentElement;

      if (!parent) return NodeFilter.FILTER_REJECT;

      if (
        parent.closest(
          "script, style, textarea, [data-i18n-skip]"
        )
      ) {
        return NodeFilter.FILTER_REJECT;
      }

      return NodeFilter.FILTER_ACCEPT;
    }
  });

  var nodes = [];

  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach(translateTextNode);
  translateAttributes(scope);
}

export function setLang(next) {
  lang = next === "en" ? "en" : "bn";

  try {
    window.localStorage.setItem("sthir:lang", lang);
  } catch (error) {
    /* Private mode: language still changes for this session. */
  }

  document.documentElement.lang = lang;
  applyStaticTranslations(document.body);
}

export function initI18n() {
  var stored = null;

  try {
    stored = window.localStorage.getItem("sthir:lang");
  } catch (error) {
    stored = null;
  }

  lang = stored === "en" ? "en" : "bn";
  document.documentElement.lang = lang;
  applyStaticTranslations(document.body);
}

export function formatMonthDay(date) {
  return num(date.getDate()) + " " + monthName(date.getMonth());
}
