/* Bloom Study v1: Subject > Chapter > Flashcards > Quiz (multi-chapter) + Pomodoro + riwayat + progres.
   Modul mandiri, dibuka dari kartu "Study" di halaman Myself. Data: localStorage "bloom_study"
   (otomatis ikut Backup/Restore Bloom karena berawalan "bloom_"). */
(function () {
  "use strict";
  if (window.BloomStudy) return;

  var KEY = "bloom_study";
  var DAYN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var ICONS = ["📐", "🧮", "⚗️", "🧬", "📚", "🌍", "🏛️", "💻", "🎨", "🎵", "⚽", "🔬", "📝", "🧠", "🗣️", "🌙", "🍎", "✏️", "🔭", "🌱"];
  var COLORS = { pink: "var(--pink)", sky: "var(--sky)", mint: "var(--mint)", peach: "var(--peach)", yellow: "var(--yellow)", lav: "#D9CCF7" };
  var COVERS = {
    none: "", dots: "radial-gradient(rgba(60,40,70,.18) 1.5px, transparent 2px) 0 0 / 14px 14px",
    stripes: "repeating-linear-gradient(45deg, rgba(255,255,255,.35) 0 8px, transparent 8px 16px)",
    grid: "linear-gradient(rgba(60,40,70,.13) 1px, transparent 1px) 0 0 / 16px 16px, linear-gradient(90deg, rgba(60,40,70,.13) 1px, transparent 1px) 0 0 / 16px 16px",
    checker: "conic-gradient(rgba(255,255,255,.35) 25%, transparent 0 50%, rgba(255,255,255,.35) 0 75%, transparent 0) 0 0 / 24px 24px",
    glow: "radial-gradient(circle at 85% 20%, rgba(255,255,255,.65), transparent 55%)"
  };
  var RATINGS = [["again", "Again", "Not yet"], ["hard", "Hard", "Tough"], ["good", "Good", "Got it"], ["easy", "Easy", "Mastered"]];

  // ===================== Utilitas =====================
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dayStart(ts) { var d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function add(e, kids) {
    if (kids == null) return;
    if (!Array.isArray(kids)) kids = [kids];
    kids.forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    });
  }
  function h(tag, a, kids) {
    var e = document.createElement(tag), val;
    if (a) for (var k in a) {
      var v = a[k];
      if (v == null || v === false) continue;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k === "style") e.style.cssText = v;
      else if (k === "value") val = v;
      else if (k === "checked") e.checked = !!v;
      else if (k === "disabled") e.disabled = !!v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    add(e, kids);
    if (val !== undefined) e.value = val;
    return e;
  }
  function fmtDur(ms) {
    var m = Math.round(ms / 60000);
    if (m < 1) return ms >= 1000 ? Math.max(1, Math.round(ms / 1000)) + "s" : "0m";
    if (m < 60) return m + "m";
    var hh = Math.floor(m / 60), mm = m % 60;
    return hh + "h" + (mm ? " " + mm + "m" : "");
  }
  function fmtClock(ms) { var s = Math.ceil(ms / 1000); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function fmtDate(ts) { var d = new Date(ts); return d.getDate() + " " + MONN[d.getMonth()] + " " + d.getFullYear(); }
  function fmtTime(ts) { var d = new Date(ts); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function ago(ts) {
    if (!ts) return "Never";
    var s = (Date.now() - ts) / 1000;
    if (s < 60) return "Just now";
    if (s < 3600) return Math.floor(s / 60) + "m ago";
    if (s < 86400) return Math.floor(s / 3600) + "h ago";
    if (s < 86400 * 7) return Math.floor(s / 86400) + "d ago";
    return fmtDate(ts);
  }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function norm(s) { return String(s || "").trim().toLowerCase().replace(/\s+/g, " "); }

  // ===================== Data =====================
  var D;
  function defaults() {
    return {
      v: 1, subjects: [], chapters: [], cards: [], quizzes: [], pomos: [], fcs: [],
      settings: { focus: 25, short: 5, long: 15, every: 4, autoBreak: false, autoFocus: false, notify: false },
      timer: null, last: null
    };
  }
  function load() {
    var d;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
    var def = defaults();
    if (!d || typeof d !== "object") d = def;
    Object.keys(def).forEach(function (k) { if (d[k] === undefined) d[k] = def[k]; });
    Object.keys(def.settings).forEach(function (k) { if (d.settings[k] === undefined) d.settings[k] = def.settings[k]; });
    ["subjects", "chapters", "cards", "quizzes", "pomos", "fcs"].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    return d;
  }
  var warnedFull = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(D)); }
    catch (e) {
      if (!warnedFull) { warnedFull = true; alert("Phone storage is full. Make a backup and free some space."); }
    }
    refreshCard();
  }
  D = load();

  // ----- Akses data -----
  function subj(id) { for (var i = 0; i < D.subjects.length; i++) if (D.subjects[i].id === id) return D.subjects[i]; return null; }
  function chap(id) { for (var i = 0; i < D.chapters.length; i++) if (D.chapters[i].id === id) return D.chapters[i]; return null; }
  function card(id) { for (var i = 0; i < D.cards.length; i++) if (D.cards[i].id === id) return D.cards[i]; return null; }
  function subjectsSorted() { return D.subjects.slice().sort(function (a, b) { return a.order - b.order; }); }
  function chaptersOf(sid) {
    return D.chapters.filter(function (c) { return c.subjectId === sid; }).sort(function (a, b) { return a.order - b.order; });
  }
  function cardsOfChapter(cid) { return D.cards.filter(function (c) { return c.chapterId === cid; }); }
  function cardsOfSubject(sid) { return D.cards.filter(function (c) { return c.subjectId === sid; }); }
  function nextOrder(list) { var m = 0; list.forEach(function (x) { if (x.order > m) m = x.order; }); return m + 1; }
  function statusOf(c) { return c.status || "new"; }
  function mastery(cards) {
    var o = { total: cards.length, mastered: 0, reviewing: 0, learning: 0, "new": 0 };
    cards.forEach(function (c) { o[statusOf(c)]++; });
    o.pct = o.total ? Math.round((o.mastered / o.total) * 100) : 0;
    return o;
  }
  function chLabel(c) { return "Chapter " + c.number + " — " + c.name; }
  function touchSubject(id) { var s = subj(id); if (s) s.lastStudied = Date.now(); }
  function subjName(id, snap) { var s = subj(id); return s ? s.name : (snap || (id ? "Deleted subject" : "General Study")); }
  function chapNames(ids, snap) {
    var out = [];
    (ids || []).forEach(function (id, i) { var c = chap(id); out.push(c ? chLabel(c) : ((snap && snap[i]) || "Deleted chapter")); });
    return out;
  }

  // ----- Penguasaan kartu -----
  function applyRating(c, r) {
    var now = Date.now(), prev = statusOf(c);
    c.reviews = c.reviews || [];
    c.reviews.push({ t: now, r: r });
    var s = c.streak || 0;
    if (r === "again") s = 0;
    else if (r === "hard") s = Math.max(0, s - 1);
    else if (r === "good") s += 1;
    else s = Math.max(s + 2, 3);
    c.streak = s;
    c.status = s >= 3 ? "mastered" : s >= 1 ? "reviewing" : "learning";
    if (c.status === "mastered" && prev !== "mastered") c.masteredAt = now;
    if (c.status !== "mastered") delete c.masteredAt;
  }
  var PRI = { learning: 0, "new": 1, reviewing: 2, mastered: 3 };
  function byPriority(a, b) { return PRI[statusOf(a)] - PRI[statusOf(b)]; }

  // ----- Waktu belajar (gabungan interval, tidak dihitung ganda) -----
  function studyIntervals() {
    var iv = [];
    D.pomos.forEach(function (p) {
      if (p.type === "focus" && p.actualMs >= 60000) iv.push([p.completedAt - p.actualMs, p.completedAt]);
    });
    D.fcs.forEach(function (f) { if (f.activeMs > 0) iv.push([f.created - f.activeMs, f.created]); });
    D.quizzes.forEach(function (q) { if (q.durationMs > 0) iv.push([q.created - q.durationMs, q.created]); });
    return iv;
  }
  function unionMs(iv, from, to) {
    var a = [];
    iv.forEach(function (i) {
      var s = Math.max(i[0], from), e = Math.min(i[1], to);
      if (e > s) a.push([s, e]);
    });
    a.sort(function (x, y) { return x[0] - y[0]; });
    var tot = 0, cs = null, ce = null;
    a.forEach(function (i) {
      if (cs === null) { cs = i[0]; ce = i[1]; }
      else if (i[0] <= ce) { if (i[1] > ce) ce = i[1]; }
      else { tot += ce - cs; cs = i[0]; ce = i[1]; }
    });
    if (cs !== null) tot += ce - cs;
    return tot;
  }
  function studyMs(from, to) { return unionMs(studyIntervals(), from, to); }
  function todayRange() { var s = dayStart(Date.now()); return [s, s + 86400000]; }

  // ===================== Pomodoro (timestamp, tetap akurat) =====================
  function phaseMs(p) { var s = D.settings; return (p === "focus" ? s.focus : p === "short" ? s.short : s.long) * 60000; }
  function tmInit() {
    if (!D.timer) { D.timer = { phase: "focus", state: "idle", total: phaseMs("focus"), remaining: phaseMs("focus"), acc: 0, cycle: 0, subjectId: "", chapterId: "" }; }
    return D.timer;
  }
  tmInit();
  function tmLeft() { var t = D.timer; return t.state === "running" ? Math.max(0, t.endAt - Date.now()) : t.remaining; }
  function tmActual() { var t = D.timer; return t.acc + (t.state === "running" ? Date.now() - t.runStart : 0); }
  function tmStart() {
    var t = D.timer, now = Date.now();
    if (t.state === "idle") { t.total = phaseMs(t.phase); t.remaining = t.total; t.acc = 0; t.sessStart = now; }
    t.endAt = now + t.remaining; t.runStart = now; t.state = "running";
    save();
  }
  function tmPause() {
    var t = D.timer, now = Date.now();
    if (t.state !== "running") return;
    t.remaining = Math.max(0, t.endAt - now); t.acc += now - t.runStart; t.state = "paused";
    save();
  }
  function tmRecord(status, endTs) {
    var t = D.timer, actual = status === "completed" ? t.total : Math.min(tmActual(), t.total);
    if (status !== "completed" && actual < 60000) return;
    D.pomos.push({
      id: uid(), subjectId: t.subjectId || "", chapterId: t.chapterId || "", type: t.phase,
      duration: Math.round(t.total / 60000), actualMs: actual, startedAt: t.sessStart || (endTs - actual),
      completedAt: endTs, status: status, subjectName: subjName(t.subjectId, ""),
      chapterName: t.chapterId ? chapNames([t.chapterId])[0] : ""
    });
    if (t.phase === "focus") touchSubject(t.subjectId);
  }
  function tmNext(countCycle) {
    var t = D.timer;
    if (t.phase === "focus") {
      if (countCycle) t.cycle = (t.cycle || 0) + 1;
      t.phase = (countCycle && t.cycle % Math.max(1, D.settings.every) === 0) ? "long" : "short";
    } else t.phase = "focus";
    t.state = "idle"; t.total = phaseMs(t.phase); t.remaining = t.total; t.acc = 0;
  }
  function tmComplete(endTs) {
    var t = D.timer, wasFocus = t.phase === "focus";
    tmRecord("completed", endTs);
    tmNext(wasFocus);
    var auto = wasFocus ? D.settings.autoBreak : D.settings.autoFocus;
    if (auto) tmStart(); else save();
    notifyDone(wasFocus);
  }
  function tmSkip() { var t = D.timer; tmRecord("skipped", Date.now()); tmNext(false); save(); }
  function tmReset() {
    var t = D.timer;
    tmRecord("stopped", Date.now());
    t.state = "idle"; t.total = phaseMs(t.phase); t.remaining = t.total; t.acc = 0;
    save();
  }
  function tmTick() {
    var t = D.timer;
    if (t && t.state === "running" && Date.now() >= t.endAt) { tmComplete(t.endAt); return true; }
    return false;
  }
  function beep() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = new AC(), o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = 880; g.gain.value = 0.12;
      o.connect(g); g.connect(ac.destination); o.start();
      setTimeout(function () { o.frequency.value = 660; }, 180);
      setTimeout(function () { o.stop(); ac.close(); }, 420);
    } catch (e) {}
  }
  function notifyDone(wasFocus) {
    var msg = wasFocus ? "Focus session done. Time for a break 🌿" : "Break is over. Ready to focus? 🌱";
    toast(msg);
    beep();
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
    if (D.settings.notify && window.Notification && Notification.permission === "granted") {
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
          navigator.serviceWorker.getRegistration().then(function (r) {
            if (r && r.showNotification) r.showNotification("Bloom Study", { body: msg, icon: "icon-192.png" });
            else new Notification("Bloom Study", { body: msg });
          });
        } else new Notification("Bloom Study", { body: msg });
      } catch (e) {}
    }
  }

  // ===================== Gaya =====================
  var CSS = `
    .st-root { position: fixed; inset: 0; z-index: 45; display: flex; flex-direction: column; color: var(--text);
      background-color: var(--bg); background-image: radial-gradient(var(--dot, rgba(120,100,160,.25)) 1.4px, transparent 1.5px); background-size: 20px 20px;
      font-family: "Nunito", system-ui, sans-serif; }
    .st-root[hidden] { display: none; }
    .st-top { display: flex; align-items: center; gap: 10px; padding: calc(env(safe-area-inset-top, 0px) + 8px) 12px 8px; }
    .st-top h1 { flex: 1; margin: 0; font-family: "Fredoka", sans-serif; font-size: 1.3rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .st-ib { width: 38px; height: 38px; flex: none; border: 2.5px solid var(--ink); border-radius: 12px; background: var(--surface); color: var(--text);
      box-shadow: 0 2px 0 var(--ink); font-size: 1.1rem; padding: 0; font-family: inherit; }
    .st-mini { border: 2.5px solid var(--ink); border-radius: 999px; background: var(--peach); color: #3B2A45; padding: 4px 10px;
      font-family: "Fredoka", sans-serif; font-weight: 700; font-size: .85rem; box-shadow: 0 2px 0 var(--ink); }
    .st-main { flex: 1; min-height: 0; overflow-y: auto; padding: 4px 14px 24px; width: 100%; max-width: 560px; margin: 0 auto; -webkit-overflow-scrolling: touch; }
    .st-nav { display: flex; background: var(--surface); border-top: 3px solid var(--ink); padding: 4px 2px calc(env(safe-area-inset-bottom, 0px) + 6px); }
    .st-nav button { flex: 1; background: none; border: none; color: var(--text-2); font-family: "Fredoka", sans-serif; font-size: .6rem; font-weight: 500;
      display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 3px 0; }
    .st-nav button span { font-size: 1.2rem; line-height: 1.1; filter: grayscale(.6); }
    .st-nav button.on { color: var(--primary); font-weight: 700; }
    .st-nav button.on span { filter: none; }
    .st-card { background: var(--surface); border: 2.5px solid var(--ink); border-radius: 18px; box-shadow: 0 3px 0 var(--ink); padding: 12px 14px; margin-bottom: 12px; }
    .st-card.tap { cursor: pointer; }
    .st-card h2 { margin: 0 0 6px; font-family: "Fredoka", sans-serif; font-size: 1.02rem; }
    .st-sub { color: var(--text-2); font-size: .82rem; margin: 0; }
    .st-h1 { font-family: "Fredoka", sans-serif; font-size: 1.7rem; font-weight: 700; margin: 4px 0 0; line-height: 1.1; }
    .st-row { display: flex; align-items: center; gap: 8px; }
    .st-wrap { display: flex; flex-wrap: wrap; gap: 6px; }
    .st-grow { flex: 1; min-width: 0; }
    .st-grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 12px; }
    .st-grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .st-stat { border: 2.5px solid var(--ink); border-radius: 14px; box-shadow: 0 2px 0 var(--ink); padding: 6px 4px; text-align: center; color: #3B2A45; }
    .st-stat b { display: block; font-family: "Fredoka", sans-serif; font-size: 1.15rem; line-height: 1.2; }
    .st-stat span { font-size: .62rem; font-weight: 800; }
    .st-btn { border: 2.5px solid var(--ink); background: var(--peach); color: #3B2A45; border-radius: 14px; box-shadow: 0 3px 0 var(--ink);
      padding: 10px 14px; font-family: "Fredoka", sans-serif; font-weight: 700; font-size: .98rem; }
    .st-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--ink); }
    .st-btn.soft { background: var(--surface); color: var(--text); }
    .st-btn.mint { background: var(--mint); }
    .st-btn.sky { background: var(--sky); }
    .st-btn.pink { background: var(--pink); }
    .st-btn.full { width: 100%; }
    .st-btn.sm { padding: 5px 10px; font-size: .8rem; border-radius: 11px; box-shadow: 0 2px 0 var(--ink); }
    .st-btn.danger { background: #FFD9DE; color: #B23A4A; }
    .st-btn[disabled] { opacity: .45; }
    .st-chip { border: 2.5px solid var(--ink); background: var(--surface); color: var(--text); border-radius: 999px; padding: 4px 12px;
      font-family: "Fredoka", sans-serif; font-weight: 600; font-size: .82rem; box-shadow: 0 2px 0 var(--ink); }
    .st-chip.on { background: var(--primary); color: #fff; }
    .st-in { width: 100%; border: 2.5px solid var(--ink); background: var(--light-sage, #EDE7FB); color: var(--text); border-radius: 12px; padding: 10px;
      font-size: 1rem; font-family: inherit; }
    textarea.st-in { min-height: 84px; resize: vertical; }
    .st-lab { display: block; margin: 10px 0 4px; font-size: .78rem; font-weight: 800; color: var(--text-2); }
    .st-bar { height: 11px; border: 2.5px solid var(--ink); border-radius: 8px; background: var(--surface); overflow: hidden; }
    .st-bar i { display: block; height: 100%; background: var(--peach); transition: width .4s; }
    .st-ic { width: 44px; height: 44px; flex: none; border: 2.5px solid var(--ink); border-radius: 13px; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; }
    .st-title { font-weight: 800; word-break: break-word; }
    .st-empty { text-align: center; color: var(--text-2); padding: 18px 8px; font-weight: 700; }
    .st-empty b { display: block; font-size: 2rem; margin-bottom: 4px; }
    .st-sec { display: flex; justify-content: space-between; align-items: center; margin: 14px 0 8px; }
    .st-sec h2 { margin: 0; font-family: "Fredoka", sans-serif; font-size: 1.05rem; }
    .st-badge { display: inline-block; border: 2px solid var(--ink); border-radius: 999px; padding: 0 8px; font-size: .65rem; font-weight: 800; color: #3B2A45; }
    .st-badge.new { background: #E6E1F2; } .st-badge.learning { background: #FFD9DE; } .st-badge.reviewing { background: var(--yellow); } .st-badge.mastered { background: var(--mint); }
    .st-li { display: flex; gap: 10px; align-items: center; padding: 9px 0; border-top: 2px dashed var(--light-sage, #EDE7FB); }
    .st-li:first-child { border-top: none; }
    .st-ov { position: absolute; inset: 0; z-index: 20; background: rgba(40,20,60,.45); display: flex; align-items: flex-end; justify-content: center; }
    .st-sheet { width: 100%; max-width: 560px; background: var(--surface); border: 3px solid var(--ink); border-bottom: none; border-radius: 22px 22px 0 0;
      padding: 14px 16px 22px; max-height: 88vh; overflow-y: auto; }
    .st-sheet h2 { margin: 0 0 4px; font-family: "Fredoka", sans-serif; }
    .st-toast { position: absolute; left: 50%; top: 56px; transform: translateX(-50%); z-index: 30; background: var(--ink); color: #fff; padding: 8px 16px;
      border-radius: 999px; font-weight: 800; font-size: .85rem; max-width: 90%; text-align: center; pointer-events: none; }
    .st-ck { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 2px dashed var(--light-sage, #EDE7FB); }
    .st-ck:first-child { border-top: none; }
    .st-box { width: 26px; height: 26px; flex: none; border: 2.5px solid var(--ink); border-radius: 8px; background: var(--surface); color: var(--ink); padding: 0; font-size: .95rem; line-height: 1; }
    .st-box.on { background: var(--mint); }
    .st-fc { perspective: 1100px; margin: 8px 0 12px; }
    .st-fc-in { position: relative; min-height: 240px; transition: transform .55s cubic-bezier(.3,.7,.3,1); transform-style: preserve-3d; }
    .st-fc.flip .st-fc-in { transform: rotateY(180deg); }
    .st-face { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; border: 3px solid var(--ink); border-radius: 22px;
      box-shadow: 0 4px 0 var(--ink); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 18px; text-align: center; overflow: auto; background: var(--surface); }
    .st-face.back { transform: rotateY(180deg); background: var(--mint); color: #3B2A45; }
    .st-face .q { font-family: "Fredoka", sans-serif; font-size: 1.35rem; font-weight: 600; word-break: break-word; white-space: pre-wrap; }
    .st-face .f { margin-top: 10px; font-family: ui-monospace, Menlo, monospace; background: rgba(0,0,0,.06); padding: 6px 10px; border-radius: 10px; font-size: 1.05rem; }
    .st-face .e { margin-top: 10px; font-size: .85rem; opacity: .8; }
    .st-face .tag { position: absolute; top: 10px; left: 14px; font-size: .65rem; font-weight: 800; letter-spacing: .06em; opacity: .6; }
    .st-rate { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
    .st-rate button { padding: 8px 2px; border: 2.5px solid var(--ink); border-radius: 13px; box-shadow: 0 2px 0 var(--ink); color: #3B2A45;
      font-family: "Fredoka", sans-serif; font-weight: 700; font-size: .85rem; line-height: 1.15; }
    .st-rate button small { display: block; font-family: "Nunito", sans-serif; font-weight: 700; font-size: .6rem; opacity: .75; }
    .st-opt { display: block; width: 100%; text-align: left; margin-bottom: 8px; padding: 11px 12px; border: 2.5px solid var(--ink); border-radius: 14px; background: var(--surface);
      color: var(--text); box-shadow: 0 2px 0 var(--ink); font-family: inherit; font-size: .98rem; font-weight: 700; word-break: break-word; }
    .st-opt.sel { background: var(--sky); color: #3B2A45; }
    .st-opt.ok { background: var(--mint); color: #3B2A45; }
    .st-opt.bad { background: #FFC9D0; color: #3B2A45; }
    .st-fb { padding: 10px 12px; border: 2.5px solid var(--ink); border-radius: 14px; font-weight: 800; margin: 8px 0; color: #3B2A45; }
    .st-fb.ok { background: var(--mint); } .st-fb.bad { background: #FFC9D0; }
    .st-ring { display: block; margin: 6px auto 4px; width: 240px; max-width: 70vw; }
    .st-ring .tt { font-family: "Fredoka", sans-serif; font-weight: 700; fill: var(--text); }
    .st-chart { display: flex; align-items: flex-end; gap: 2px; height: 90px; padding-top: 6px; }
    .st-chart div { flex: 1; min-width: 2px; background: var(--primary); border-radius: 3px 3px 0 0; min-height: 2px; position: relative; }
    .st-axis { display: flex; justify-content: space-between; font-size: .62rem; color: var(--text-2); font-weight: 700; margin-top: 3px; }
    .st-big { font-family: "Fredoka", sans-serif; font-size: 2.4rem; font-weight: 700; text-align: center; line-height: 1; }
    .st-res { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
    .st-hide { display: none !important; }
  `;
  var styleEl = document.createElement("style");
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  // ===================== Kerangka =====================
  var root = null, topTitle, topBack, topMini, main, navEl, toastEl, toastT = null;
  var nav = { tab: "home", stack: [] };
  var TABS = [["home", "🏠", "Home"], ["subjects", "📚", "Subjects"], ["cards", "🗂️", "Cards"], ["quiz", "📝", "Quiz"], ["pomo", "🍅", "Pomodoro"], ["history", "🕒", "History"]];
  var isOpen = false, pushed = false, ignorePop = 0;
  var F = null;   // sesi flashcard
  var Q = null;   // sesi quiz
  var qset = null; // pengaturan quiz terakhir

  function toast(msg) {
    var host = root || document.body;
    if (!toastEl || toastEl.parentNode !== host) { toastEl = h("div", { class: "st-toast" }); host.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.style.display = "block";
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.style.display = "none"; }, 2000);
  }

  function build() {
    root = h("div", { class: "st-root", hidden: true });
    topBack = h("button", { class: "st-ib", "aria-label": "Back", onclick: function () { back(); } }, "✕");
    topTitle = h("h1", { text: "Study" });
    topMini = h("button", { class: "st-mini st-hide", onclick: function () { setTab("pomo"); } }, "");
    var top = h("div", { class: "st-top" }, [topBack, topTitle, topMini]);
    main = h("div", { class: "st-main" });
    navEl = h("div", { class: "st-nav" });
    TABS.forEach(function (t) {
      navEl.appendChild(h("button", { "data-tab": t[0], onclick: function () { guardLeave(function () { setTab(t[0]); }); } }, [h("span", { text: t[1] }), t[2]]));
    });
    root.appendChild(top); root.appendChild(main); root.appendChild(navEl);
    document.body.appendChild(root);
  }

  function curView() { return nav.stack.length ? nav.stack[nav.stack.length - 1] : { v: nav.tab }; }
  function setTab(t) { nav.tab = t; nav.stack = []; render(); }
  function go(v, p) { var o = p || {}; o.v = v; nav.stack.push(o); render(); }
  function replaceView(v, p) { var o = p || {}; o.v = v; nav.stack[nav.stack.length ? nav.stack.length - 1 : 0] = o; render(); }
  function back() {
    var cv = curView();
    if (cv.v === "flash") { endFlash(function () { popOrClose(); }); return; }
    if (cv.v === "quizrun") { if (!confirm("Leave this quiz? Your progress in it will not be saved.")) return; Q = null; }
    popOrClose();
  }
  function popOrClose() { if (nav.stack.length) { nav.stack.pop(); render(); } else closeStudy(); }
  function guardLeave(fn) {
    var cv = curView();
    if (cv.v === "quizrun") { if (!confirm("Leave this quiz? Your progress in it will not be saved.")) return; Q = null; fn(); }
    else if (cv.v === "flash") endFlash(fn);
    else fn();
  }

  function openStudy(tab, params) {
    if (!root) build();
    isOpen = true;
    root.hidden = false;
    if (tab) { nav.tab = tab; nav.stack = params ? [params] : []; }
    if (!pushed) { try { history.pushState({ bloomStudy: 1 }, ""); pushed = true; } catch (e) {} }
    render();
  }
  function closeStudy() {
    if (!root) return;
    if (F) { saveFlash(); }
    isOpen = false; root.hidden = true;
    if (pushed) { pushed = false; ignorePop++; try { history.back(); } catch (e) { ignorePop = 0; } }
    refreshCard();
  }
  window.addEventListener("popstate", function () {
    if (ignorePop > 0) { ignorePop--; return; }
    if (!isOpen) return;
    pushed = false;
    var cv = curView();
    if (cv.v === "quizrun") {
      try { history.pushState({ bloomStudy: 1 }, ""); pushed = true; } catch (e) {}
      if (confirm("Leave this quiz? Your progress in it will not be saved.")) { Q = null; popOrClose(); }
      return;
    }
    if (cv.v === "flash") { endFlash(function () { afterPopState(); }); return; }
    afterPopState();
  });
  function afterPopState() {
    if (nav.stack.length) {
      nav.stack.pop();
      try { history.pushState({ bloomStudy: 1 }, ""); pushed = true; } catch (e) {}
      render();
    } else {
      if (F) saveFlash();
      isOpen = false; root.hidden = true; refreshCard();
    }
  }

  var VIEWS = {};
  var TITLES = { home: "Study", subjects: "Subjects", cards: "Flashcards", quiz: "Quiz", pomo: "Pomodoro", history: "History" };
  function render(keep) {
    if (!root) return;
    var cv = curView(), sc = keep ? main.scrollTop : 0;
    main.innerHTML = "";
    var focus = cv.v === "flash" || cv.v === "quizrun";
    navEl.style.display = focus ? "none" : "";
    Array.prototype.forEach.call(navEl.children, function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === nav.tab); });
    topBack.textContent = nav.stack.length || focus ? "‹" : "✕";
    topTitle.textContent = (cv.title || TITLES[cv.v] || "Study");
    var fn = VIEWS[cv.v];
    if (fn) fn(cv, main);
    updMini();
    main.scrollTop = sc;
  }
  function updMini() {
    if (!topMini) return;
    var t = D.timer, show = t && (t.state === "running" || t.state === "paused") && curView().v !== "pomo";
    topMini.classList.toggle("st-hide", !show);
    if (show) topMini.textContent = (t.phase === "focus" ? "🍅 " : "☕ ") + fmtClock(tmLeft());
  }

  // ===================== Komponen =====================
  function modal(title, body, onClose) {
    var ov = h("div", { class: "st-ov" });
    var sheet = h("div", { class: "st-sheet" }, [h("h2", { text: title }), body]);
    ov.appendChild(sheet);
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); if (onClose) onClose(); }
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    (root || document.body).appendChild(ov);
    return { close: close, sheet: sheet };
  }
  function field(label, input) { return h("div", null, [h("label", { class: "st-lab", text: label }), input]); }
  function bar(pct) { var i = h("i"); i.style.width = pct + "%"; return h("div", { class: "st-bar" }, i); }
  function stat(label, value, color) {
    var s = h("div", { class: "st-stat" }, [h("b", { text: String(value) }), h("span", { text: label })]);
    s.style.background = color;
    return s;
  }
  function empty(icon, text) { return h("div", { class: "st-empty" }, [h("b", { text: icon }), text]); }
  function icoBox(s) {
    var b = h("div", { class: "st-ic", text: s.icon || "📚" });
    b.style.background = COLORS[s.color] || COLORS.lav;
    if (COVERS[s.cover]) b.style.backgroundImage = COVERS[s.cover];
    return b;
  }
  function selectOf(opts, val, onchange) {
    var s = h("select", { class: "st-in" }, opts.map(function (o) { return h("option", { value: o[0], text: o[1] }); }));
    s.value = val == null ? "" : val;
    if (onchange) s.addEventListener("change", function () { onchange(s.value); });
    return s;
  }
  function chips(items, val, onpick) {
    var row = h("div", { class: "st-wrap" });
    items.forEach(function (it) {
      row.appendChild(h("button", { class: "st-chip" + (String(it[0]) === String(val) ? " on" : ""), onclick: function () { onpick(it[0]); } }, it[1]));
    });
    return row;
  }
  // pemilih Chapter dengan checkbox (multi-chapter)
  function chapterPicker(sid, sel, onChange) {
    var box = h("div");
    function draw() {
      box.innerHTML = "";
      var list = chaptersOf(sid);
      if (!list.length) { box.appendChild(h("p", { class: "st-sub", text: "This subject has no chapters yet." })); return; }
      var ctl = h("div", { class: "st-wrap", style: "margin-bottom:6px" }, [
        h("button", { class: "st-btn sm soft", onclick: function () { sel.length = 0; list.forEach(function (c) { sel.push(c.id); }); draw(); onChange(); } }, "Select All"),
        h("button", { class: "st-btn sm soft", onclick: function () { sel.length = 0; draw(); onChange(); } }, "Deselect All")
      ]);
      box.appendChild(ctl);
      list.forEach(function (c) {
        var on = sel.indexOf(c.id) !== -1, n = cardsOfChapter(c.id).length;
        box.appendChild(h("div", { class: "st-ck" }, [
          h("button", { class: "st-box" + (on ? " on" : ""), "aria-label": "Toggle " + c.name, onclick: function () {
            var i = sel.indexOf(c.id); if (i === -1) sel.push(c.id); else sel.splice(i, 1);
            draw(); onChange();
          } }, on ? "✓" : ""),
          h("div", { class: "st-grow" }, [h("div", { class: "st-title", text: chLabel(c) }), h("div", { class: "st-sub", text: plural(n, "card") })])
        ]));
      });
    }
    draw();
    return box;
  }

  // ===================== Kartu ringkasan di Myself =====================
  var cardEl = null;
  function findMyselfCard() {
    var my = document.getElementById("page-myself");
    if (!my) return null;
    var nodes = my.querySelectorAll("h1,h2,h3,h4,b,strong,span,div,p");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.children.length > 1) continue;
      var t = (n.textContent || "").trim();
      if (t.length <= 12 && /(^|\s)study$/i.test(t)) {
        var c = n.closest("section, article, .card, [class*='card']");
        if (c && c !== my && !c.classList.contains("st-mycard")) return c;
      }
    }
    return null;
  }
  function mountCard() {
    var my = document.getElementById("page-myself");
    if (!my) return;
    cardEl = h("section", { class: "card c-mint st-mycard", style: "grid-column:1/-1;cursor:pointer;margin-bottom:14px;position:relative", role: "button", tabindex: "0",
      onclick: function () { openStudy("home"); } });
    var old = findMyselfCard();
    if (old) { old.style.display = "none"; old.setAttribute("data-st-old", "1"); old.parentNode.insertBefore(cardEl, old.nextSibling); }
    else my.appendChild(cardEl);
    refreshCard();
  }
  function refreshCard() {
    if (!cardEl) return;
    var all = mastery(D.cards), t = D.timer, run = t && (t.state === "running" || t.state === "paused");
    cardEl.innerHTML = "";
    var line;
    if (!D.subjects.length) line = "Create your first subject and start learning ♡";
    else line = plural(D.subjects.length, "subject") + " · " + plural(D.cards.length, "flashcard") + " · " + all.pct + "% mastered";
    var pr = h("div", { style: "height:14px;border:3px solid var(--ink);border-radius:10px;background:var(--surface);overflow:hidden;margin-top:8px" });
    var fill = h("i", { style: "display:block;height:100%;background:var(--peach);width:" + all.pct + "%" });
    pr.appendChild(fill);
    cardEl.appendChild(h("div", { style: "display:flex;align-items:center;justify-content:space-between;font-family:'Fredoka',sans-serif;font-weight:700;font-size:1.25rem" }, [h("span", { text: "🎓 Study" }), h("span", { text: "→" })]));
    cardEl.appendChild(h("div", { style: "margin-top:6px;font-weight:800;color:var(--on,#3B2A45)", text: line }));
    if (run) cardEl.appendChild(h("div", { style: "margin-top:4px;font-weight:800;font-size:.85rem", text: (t.phase === "focus" ? "🍅 Focus " : "☕ Break ") + fmtClock(tmLeft()) + (t.state === "paused" ? " (paused)" : "") }));
    cardEl.appendChild(pr);
  }

  // ===================== HOME =====================
  VIEWS.home = function (v, el) {
    var d = new Date(), hr = d.getHours(), nm = "";
    try { nm = localStorage.getItem("bloom_name") || ""; } catch (e) {}
    var greet = (hr < 11 ? "Good morning" : hr < 15 ? "Good afternoon" : hr < 18 ? "Good evening" : "Good night") + (nm ? ", " + nm : "") + " 🌱";
    el.appendChild(h("div", { class: "st-card", style: "background:var(--mint);color:#3B2A45" }, [
      h("div", { class: "st-sub", style: "color:#3B2A45;opacity:.7", text: DAYN[d.getDay()] + ", " + d.getDate() + " " + MONN[d.getMonth()] + " " + d.getFullYear() }),
      h("div", { class: "st-h1", text: "Study" }),
      h("p", { class: "st-sub", style: "color:#3B2A45", text: "My Personal Learning Space" }),
      h("p", { style: "margin:6px 0 10px;font-weight:800", text: greet + " A little progress every day." }),
      h("button", { class: "st-btn", onclick: function () { subjectForm(); } }, "+ Add Subject")
    ]));
    var done = D.pomos.filter(function (p) { return p.type === "focus" && p.status === "completed"; }).length;
    el.appendChild(h("div", { class: "st-grid3" }, [
      stat("Subjects", D.subjects.length, "var(--pink)"), stat("Chapters", D.chapters.length, "var(--sky)"), stat("Flashcards", D.cards.length, "var(--yellow)"),
      stat("Quizzes done", D.quizzes.length, "var(--peach)"), stat("Study time", fmtDur(studyMs(0, Date.now() + 1)), "var(--mint)"), stat("Pomodoros", done, "#D9CCF7")
    ]));

    el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Continue Learning" })));
    var subs = subjectsSorted().sort(function (a, b) { return (b.lastStudied || 0) - (a.lastStudied || 0); }).slice(0, 3);
    if (!subs.length) el.appendChild(h("div", { class: "st-card" }, empty("📚", "No subjects yet. Tap + Add Subject to begin.")));
    subs.forEach(function (s) { el.appendChild(subjectCard(s, true)); });

    var tr = todayRange(), tp = D.pomos.filter(function (p) { return p.type === "focus" && p.status === "completed" && p.completedAt >= tr[0] && p.completedAt < tr[1]; }).length;
    var seen = {};
    D.cards.forEach(function (c) { (c.reviews || []).forEach(function (r) { if (r.t >= tr[0] && r.t < tr[1]) seen[c.id] = 1; }); });
    var tq = D.quizzes.filter(function (q) { return q.created >= tr[0] && q.created < tr[1]; }).length;
    el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Today's Study" })));
    el.appendChild(h("div", { class: "st-card" }, h("div", { class: "st-grid2" }, [
      stat("Study time today", fmtDur(studyMs(tr[0], tr[1])), "var(--sky)"), stat("Pomodoro sessions", tp, "var(--pink)"),
      stat("Cards studied", Object.keys(seen).length, "var(--yellow)"), stat("Quizzes taken", tq, "var(--mint)")
    ])));

    el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Quick Access" })));
    el.appendChild(h("div", { class: "st-grid2", style: "margin-bottom:12px" }, [
      h("button", { class: "st-btn pink", onclick: function () { quickPomo(); } }, "🍅 Start Pomodoro"),
      h("button", { class: "st-btn mint", onclick: function () { reviewModal(); } }, "🗂️ Review Flashcards"),
      h("button", { class: "st-btn sky", onclick: function () { setTab("quiz"); } }, "📝 Start Quiz"),
      h("button", { class: "st-btn", onclick: function () { subjectForm(); } }, "➕ Add Subject"),
      h("button", { class: "st-btn soft", style: "grid-column:1/-1", onclick: function () { continueLast(); } }, "▶ Continue Last Session")
    ]));
  };
  function quickPomo() {
    var t = tmInit();
    if (t.state === "idle") { t.phase = "focus"; t.total = phaseMs("focus"); t.remaining = t.total; if (!t.subjectId && D.last && D.last.subjectId) t.subjectId = D.last.subjectId; tmStart(); toast("Focus started 🍅"); }
    setTab("pomo");
  }
  function continueLast() {
    var l = D.last;
    if (l && l.subjectId && subj(l.subjectId)) {
      var ids = (l.chapterIds || []).filter(function (id) { return chap(id); });
      if (!ids.length) ids = chaptersOf(l.subjectId).map(function (c) { return c.id; });
      var list = cardsForReview(l.subjectId, ids, true, true);
      if (list.length) { startFlash(l.subjectId, ids, list); return; }
    }
    toast("Nothing to continue yet. Pick a subject first.");
    setTab("subjects");
  }

  // ===================== SUBJECTS =====================
  function subjectCard(s, compact) {
    var cs = cardsOfSubject(s.id), m = mastery(cs), qn = D.quizzes.filter(function (q) { return q.subjectId === s.id; }).length;
    var chs = chaptersOf(s.id);
    var box = h("div", { class: "st-card tap", onclick: function () { nav.tab = nav.tab === "home" ? "home" : "subjects"; go("subject", { id: s.id, title: s.name }); } });
    var cover = COVERS[s.cover];
    if (cover) { box.style.backgroundImage = cover; box.style.backgroundColor = "var(--surface)"; }
    var head = h("div", { class: "st-row" }, [
      icoBox(s),
      h("div", { class: "st-grow" }, [
        h("div", { class: "st-title", text: s.name }),
        h("div", { class: "st-sub", text: plural(chs.length, "chapter") + " · " + plural(cs.length, "card") + (compact ? "" : " · " + plural(qn, "quiz")) })
      ]),
      h("div", { class: "st-title", text: m.pct + "%" })
    ]);
    box.appendChild(head);
    box.appendChild(h("div", { style: "margin-top:8px" }, bar(m.pct)));
    box.appendChild(h("div", { class: "st-sub", style: "margin-top:4px", text: "Last studied: " + ago(s.lastStudied) }));
    if (!compact) {
      var list = subjectsSorted(), i = list.indexOf(s);
      var acts = h("div", { class: "st-wrap", style: "margin-top:8px" }, [
        h("button", { class: "st-btn sm soft", disabled: i === 0, "aria-label": "Move up", onclick: function (e) { e.stopPropagation(); moveOrder(list, i, -1); } }, "▲"),
        h("button", { class: "st-btn sm soft", disabled: i === list.length - 1, "aria-label": "Move down", onclick: function (e) { e.stopPropagation(); moveOrder(list, i, 1); } }, "▼"),
        h("button", { class: "st-btn sm soft", onclick: function (e) { e.stopPropagation(); subjectForm(s); } }, "✎ Edit"),
        h("button", { class: "st-btn sm danger", onclick: async function (e) { e.stopPropagation(); await deleteSubject(s); } }, "🗑")
      ]);
      box.appendChild(acts);
    }
    return box;
  }
  function moveOrder(list, i, dir) {
    var j = i + dir;
    if (j < 0 || j >= list.length) return;
    var a = list[i], b = list[j], t = a.order; a.order = b.order; b.order = t;
    if (a.order === b.order) { a.order = j + 1; b.order = i + 1; }
    save(); render(true);
  }
  VIEWS.subjects = function (v, el) {
    var q = v.q || "";
    var inp = h("input", { class: "st-in", type: "search", placeholder: "Search subjects, chapters, flashcards…", value: q });
    inp.addEventListener("input", function () { v.q = inp.value; renderResults(); });
    var resBox = h("div");
    el.appendChild(h("div", { class: "st-row", style: "margin-bottom:10px" }, [h("div", { class: "st-grow" }, inp),
      h("button", { class: "st-btn", onclick: function () { subjectForm(); } }, "+ Add")]));
    el.appendChild(resBox);
    function renderResults() {
      resBox.innerHTML = "";
      var term = norm(inp.value);
      var list = subjectsSorted();
      if (!D.subjects.length) { resBox.appendChild(h("div", { class: "st-card" }, empty("📚", "Create a subject like Math, Physics, or English."))); return; }
      if (!term) { list.forEach(function (s) { resBox.appendChild(subjectCard(s, false)); }); return; }
      var ms = list.filter(function (s) { return norm(s.name + " " + (s.desc || "")).indexOf(term) !== -1; });
      var mc = D.chapters.filter(function (c) { return norm(c.name + " " + (c.desc || "") + " " + (c.notes || "")).indexOf(term) !== -1; });
      var mk = D.cards.filter(function (c) { return norm(c.front + " " + c.back + " " + (c.formula || "") + " " + (c.example || "")).indexOf(term) !== -1; });
      if (!ms.length && !mc.length && !mk.length) { resBox.appendChild(empty("🔍", "No matches for “" + inp.value.trim() + "”.")); return; }
      if (ms.length) { resBox.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Subjects" }))); ms.forEach(function (s) { resBox.appendChild(subjectCard(s, true)); }); }
      if (mc.length) {
        resBox.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Chapters" })));
        var cc = h("div", { class: "st-card" });
        mc.slice(0, 20).forEach(function (c) {
          cc.appendChild(h("div", { class: "st-li", onclick: function () { go("chapter", { id: c.id, title: c.name }); } }, [h("div", { class: "st-grow" }, [h("div", { class: "st-title", text: chLabel(c) }), h("div", { class: "st-sub", text: subjName(c.subjectId) })])]));
        });
        resBox.appendChild(cc);
      }
      if (mk.length) {
        resBox.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Flashcards" })));
        var kc = h("div", { class: "st-card" });
        mk.slice(0, 20).forEach(function (c) {
          var ch = chap(c.chapterId);
          kc.appendChild(h("div", { class: "st-li", onclick: function () { if (ch) go("chapter", { id: ch.id, title: ch.name }); } }, [h("div", { class: "st-grow" }, [h("div", { class: "st-title", text: c.front }), h("div", { class: "st-sub", text: c.back.slice(0, 80) + " · " + subjName(c.subjectId) })])]));
        });
        resBox.appendChild(kc);
      }
    }
    renderResults();
  };

  function subjectForm(s) {
    var edit = !!s, st = { icon: s ? s.icon : "📚", color: s ? s.color : "mint", cover: s ? s.cover : "none" };
    var name = h("input", { class: "st-in", type: "text", maxlength: "40", placeholder: "e.g. Mathematics", value: s ? s.name : "" });
    var desc = h("textarea", { class: "st-in", placeholder: "Optional", value: s ? s.desc || "" : "" });
    var iconRow = h("div", { class: "st-wrap" }), colRow = h("div", { class: "st-wrap" }), covRow = h("div", { class: "st-wrap" });
    function drawPick() {
      iconRow.innerHTML = ""; colRow.innerHTML = ""; covRow.innerHTML = "";
      ICONS.forEach(function (i) { iconRow.appendChild(h("button", { class: "st-chip" + (st.icon === i ? " on" : ""), style: "font-size:1.1rem;padding:2px 8px", onclick: function () { st.icon = i; drawPick(); } }, i)); });
      Object.keys(COLORS).forEach(function (k) {
        var b = h("button", { class: "st-ib", "aria-label": k, style: "width:34px;height:34px;background:" + COLORS[k] + (st.color === k ? ";outline:3px solid var(--primary)" : ""), onclick: function () { st.color = k; drawPick(); } }, st.color === k ? "✓" : "");
        colRow.appendChild(b);
      });
      Object.keys(COVERS).forEach(function (k) { covRow.appendChild(h("button", { class: "st-chip" + (st.cover === k ? " on" : ""), onclick: function () { st.cover = k; drawPick(); } }, k === "none" ? "No cover" : k)); });
    }
    drawPick();
    var body = h("div", null, [field("Subject name (required)", name), field("Description", desc), field("Icon", iconRow), field("Accent color", colRow), field("Cover pattern", covRow)]);
    var m;
    body.appendChild(h("div", { class: "st-row", style: "margin-top:16px" }, [
      h("button", { class: "st-btn st-grow", onclick: function () {
        var n = name.value.trim();
        if (!n) { name.focus(); toast("Please enter a subject name"); return; }
        if (edit) { s.name = n; s.desc = desc.value.trim(); s.icon = st.icon; s.color = st.color; s.cover = st.cover; toast("Subject updated ✓"); }
        else { D.subjects.push({ id: uid(), name: n, desc: desc.value.trim(), icon: st.icon, color: st.color, cover: st.cover, created: Date.now(), order: nextOrder(D.subjects) }); toast("Subject added ✓"); }
        save(); m.close(); render(true);
      } }, "Save"),
      h("button", { class: "st-btn soft", onclick: function () { m.close(); } }, "Cancel")
    ]));
    m = modal(edit ? "Edit subject" : "New subject", body);
    setTimeout(function () { name.focus(); }, 50);
  }
  async function deleteSubject(s) {
    var nc = chaptersOf(s.id).length, nk = cardsOfSubject(s.id).length;
    if (!(await bloomConfirm("Subject ini beserta " + plural(nc, "chapter") + " dan " + plural(nk, "flashcard") + " akan dihapus. Riwayat belajarmu tetap tersimpan.", { title: "Hapus subject?" }))) return;
    D.cards = D.cards.filter(function (c) { return c.subjectId !== s.id; });
    D.chapters = D.chapters.filter(function (c) { return c.subjectId !== s.id; });
    D.subjects = D.subjects.filter(function (x) { return x.id !== s.id; });
    if (D.timer && D.timer.subjectId === s.id) { D.timer.subjectId = ""; D.timer.chapterId = ""; }
    if (D.last && D.last.subjectId === s.id) D.last = null;
    save(); toast("Subject deleted");
    nav.stack = nav.stack.filter(function (x) { return !(x.id === s.id); });
    render();
  }

  // ===================== SUBJECT DETAIL =====================
  VIEWS.subject = function (v, el) {
    var s = subj(v.id);
    if (!s) { nav.stack.pop(); render(); return; }
    var cs = cardsOfSubject(s.id), m = mastery(cs), qs = D.quizzes.filter(function (q) { return q.subjectId === s.id; });
    var avg = qs.length ? Math.round(qs.reduce(function (a, q) { return a + q.score; }, 0) / qs.length) + "%" : "–";
    var tms = unionMs(studyIntervalsFor(s.id), 0, Date.now() + 1);
    var head = h("div", { class: "st-card" }, [
      h("div", { class: "st-row" }, [icoBox(s), h("div", { class: "st-grow" }, [h("div", { class: "st-title", style: "font-size:1.2rem", text: s.name }), s.desc ? h("div", { class: "st-sub", text: s.desc }) : null]),
        h("button", { class: "st-btn sm soft", onclick: function () { subjectForm(s); } }, "✎")]),
      h("div", { style: "margin-top:8px" }, bar(m.pct)),
      h("div", { class: "st-sub", style: "margin-top:4px", text: m.pct + "% mastered" })
    ]);
    if (COVERS[s.cover]) { head.style.backgroundImage = COVERS[s.cover]; }
    el.appendChild(head);
    el.appendChild(h("div", { class: "st-grid3" }, [
      stat("Chapters", chaptersOf(s.id).length, "var(--pink)"), stat("Flashcards", m.total, "var(--sky)"), stat("Mastered", m.mastered, "var(--mint)"),
      stat("Learning", m.learning + m.reviewing, "var(--yellow)"), stat("Quizzes", qs.length + " · " + avg, "var(--peach)"), stat("Study time", fmtDur(tms), "#D9CCF7")
    ]));
    el.appendChild(h("div", { class: "st-grid2", style: "margin-bottom:12px" }, [
      h("button", { class: "st-btn sky", onclick: function () { qset = qset || {}; qset.subjectId = s.id; qset.chapterIds = []; nav.tab = "quiz"; nav.stack = []; render(); } }, "📝 Start Quiz"),
      h("button", { class: "st-btn mint", onclick: function () { reviewModal(s.id); } }, "🗂️ Study Cards"),
      h("button", { class: "st-btn pink", onclick: function () { var t = tmInit(); if (t.state === "idle") { t.subjectId = s.id; t.chapterId = ""; save(); } else toast("Timer is already running"); setTab("pomo"); } }, "🍅 Pomodoro"),
      h("button", { class: "st-btn", onclick: function () { chapterForm(s); } }, "+ Add Chapter")
    ]));
    el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Chapters" })));
    var chs = chaptersOf(s.id);
    if (!chs.length) el.appendChild(h("div", { class: "st-card" }, empty("📖", "No chapters yet. Add one to organize your flashcards.")));
    chs.forEach(function (c, i) {
      var cm = mastery(cardsOfChapter(c.id));
      var box = h("div", { class: "st-card tap", onclick: function () { go("chapter", { id: c.id, title: c.name }); } }, [
        h("div", { class: "st-row" }, [h("div", { class: "st-grow" }, [h("div", { class: "st-title", text: chLabel(c) }), h("div", { class: "st-sub", text: plural(cm.total, "card") + " · " + cm.mastered + " mastered" })]), h("div", { class: "st-title", text: cm.pct + "%" })]),
        h("div", { style: "margin-top:6px" }, bar(cm.pct)),
        h("div", { class: "st-wrap", style: "margin-top:8px" }, [
          h("button", { class: "st-btn sm soft", disabled: i === 0, "aria-label": "Move up", onclick: function (e) { e.stopPropagation(); moveOrder(chs, i, -1); } }, "▲"),
          h("button", { class: "st-btn sm soft", disabled: i === chs.length - 1, "aria-label": "Move down", onclick: function (e) { e.stopPropagation(); moveOrder(chs, i, 1); } }, "▼"),
          h("button", { class: "st-btn sm soft", onclick: function (e) { e.stopPropagation(); chapterForm(s, c); } }, "✎ Edit"),
          h("button", { class: "st-btn sm danger", onclick: async function (e) { e.stopPropagation(); await deleteChapter(c); } }, "🗑")
        ])
      ]);
      el.appendChild(box);
    });
    el.appendChild(h("button", { class: "st-btn danger full", style: "margin-top:8px", onclick: async function () { await deleteSubject(s); } }, "Delete subject"));
  };
  function studyIntervalsFor(sid) {
    var iv = [];
    D.pomos.forEach(function (p) { if (p.type === "focus" && p.subjectId === sid && p.actualMs >= 60000) iv.push([p.completedAt - p.actualMs, p.completedAt]); });
    D.fcs.forEach(function (f) { if (f.subjectId === sid && f.activeMs > 0) iv.push([f.created - f.activeMs, f.created]); });
    D.quizzes.forEach(function (q) { if (q.subjectId === sid && q.durationMs > 0) iv.push([q.created - q.durationMs, q.created]); });
    return iv;
  }

  // ===================== CHAPTER =====================
  function chapterForm(s, c) {
    var edit = !!c, list = chaptersOf(s.id);
    var nextNum = list.reduce(function (m, x) { return Math.max(m, parseInt(x.number, 10) || 0); }, 0) + 1;
    var name = h("input", { class: "st-in", type: "text", maxlength: "60", placeholder: "e.g. Quadratic Equations", value: c ? c.name : "" });
    var num = h("input", { class: "st-in", type: "number", inputmode: "numeric", min: "0", value: c ? c.number : nextNum });
    var desc = h("textarea", { class: "st-in", placeholder: "Optional", value: c ? c.desc || "" : "" });
    var notes = h("textarea", { class: "st-in", style: "min-height:110px", placeholder: "Optional study notes for this chapter", value: c ? c.notes || "" : "" });
    var body = h("div", null, [field("Chapter name (required)", name), field("Chapter number", num), field("Description", desc), field("Notes", notes)]);
    var m;
    body.appendChild(h("div", { class: "st-row", style: "margin-top:16px" }, [
      h("button", { class: "st-btn st-grow", onclick: function () {
        var n = name.value.trim();
        if (!n) { name.focus(); toast("Please enter a chapter name"); return; }
        var nn = parseInt(num.value, 10); if (isNaN(nn)) nn = nextNum;
        if (edit) { c.name = n; c.number = nn; c.desc = desc.value.trim(); c.notes = notes.value.trim(); toast("Chapter updated ✓"); }
        else { D.chapters.push({ id: uid(), subjectId: s.id, name: n, number: nn, desc: desc.value.trim(), notes: notes.value.trim(), order: nextOrder(list) }); toast("Chapter added ✓"); }
        save(); m.close(); render(true);
      } }, "Save"),
      h("button", { class: "st-btn soft", onclick: function () { m.close(); } }, "Cancel")
    ]));
    m = modal(edit ? "Edit chapter" : "New chapter", body);
    setTimeout(function () { name.focus(); }, 50);
  }
  async function deleteChapter(c) {
    var n = cardsOfChapter(c.id).length;
    if (!(await bloomConfirm("Chapter ini beserta " + plural(n, "flashcard") + " akan dihapus. Subject dan riwayat belajarmu tetap tersimpan.", { title: "Hapus chapter?" }))) return;
    D.cards = D.cards.filter(function (k) { return k.chapterId !== c.id; });
    D.chapters = D.chapters.filter(function (x) { return x.id !== c.id; });
    if (D.timer && D.timer.chapterId === c.id) D.timer.chapterId = "";
    save(); toast("Chapter deleted");
    nav.stack = nav.stack.filter(function (x) { return !(x.v === "chapter" && x.id === c.id); });
    render();
  }
  VIEWS.chapter = function (v, el) {
    var c = chap(v.id);
    if (!c) { nav.stack.pop(); render(); return; }
    var s = subj(c.subjectId), cs = cardsOfChapter(c.id), m = mastery(cs);
    el.appendChild(h("div", { class: "st-card" }, [
      h("div", { class: "st-sub", text: s ? s.name : "" }),
      h("div", { class: "st-title", style: "font-size:1.2rem", text: chLabel(c) }),
      c.desc ? h("p", { class: "st-sub", style: "margin:4px 0", text: c.desc }) : null,
      c.notes ? h("div", { style: "margin-top:8px;padding:8px 10px;background:var(--light-sage,#EDE7FB);border-radius:12px;white-space:pre-wrap;font-size:.9rem", text: c.notes }) : null,
      h("div", { style: "margin-top:10px" }, bar(m.pct)),
      h("div", { class: "st-sub", style: "margin-top:4px", text: m.pct + "% mastered" })
    ]));
    el.appendChild(h("div", { class: "st-grid3" }, [
      stat("Total cards", m.total, "var(--sky)"), stat("Mastered", m.mastered, "var(--mint)"), stat("To learn", m.total - m.mastered, "var(--yellow)")
    ]));
    el.appendChild(h("div", { class: "st-grid2", style: "margin-bottom:12px" }, [
      h("button", { class: "st-btn", onclick: function () { cardForm(null, { subjectId: c.subjectId, chapterId: c.id }); } }, "+ Add Flashcard"),
      h("button", { class: "st-btn soft", onclick: function () { bulkForm({ subjectId: c.subjectId, chapterId: c.id }); } }, "+ Bulk add"),
      h("button", { class: "st-btn mint", disabled: !cs.length, onclick: function () { startFlash(c.subjectId, [c.id], cardsForReview(c.subjectId, [c.id], true, true)); } }, "🗂️ Study Flashcards"),
      h("button", { class: "st-btn sky", onclick: function () { qset = { subjectId: c.subjectId, chapterIds: [c.id] }; nav.tab = "quiz"; nav.stack = []; render(); } }, "📝 Test This Chapter"),
      h("button", { class: "st-btn soft", onclick: function () { chapterForm(s, c); } }, "✎ Edit chapter"),
      h("button", { class: "st-btn danger", onclick: async function () { await deleteChapter(c); } }, "🗑 Delete chapter")
    ]));
    el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Flashcards" })));
    var q = v.q || "";
    var inp = h("input", { class: "st-in", type: "search", placeholder: "Search this chapter…", value: q, style: "margin-bottom:8px" });
    var box = h("div", { class: "st-card" });
    inp.addEventListener("input", function () { v.q = inp.value; drawList(); });
    el.appendChild(inp); el.appendChild(box);
    function drawList() {
      box.innerHTML = "";
      var t = norm(inp.value), list = cs.filter(function (k) { return !t || norm(k.front + " " + k.back).indexOf(t) !== -1; });
      if (!list.length) { box.appendChild(empty("🗂️", cs.length ? "No cards match." : "No flashcards yet. Tap + Add Flashcard.")); return; }
      list.forEach(function (k) { box.appendChild(cardRow(k)); });
    }
    drawList();
  };
  function cardRow(k) {
    var st = statusOf(k);
    return h("div", { class: "st-li", style: "align-items:flex-start" }, [
      h("div", { class: "st-grow" }, [
        h("div", { class: "st-title", text: k.front }),
        h("div", { class: "st-sub", text: k.back.length > 110 ? k.back.slice(0, 110) + "…" : k.back }),
        h("div", { class: "st-wrap", style: "margin-top:6px;align-items:center" }, [
          h("span", { class: "st-badge " + st, text: st }),
          h("button", { class: "st-btn sm soft", onclick: function () { cardForm(k); } }, "✎"),
          h("button", { class: "st-btn sm soft", "aria-label": "Duplicate", onclick: function () { dupCard(k); } }, "⧉"),
          h("button", { class: "st-btn sm soft", "aria-label": "Move", onclick: function () { moveCardForm(k); } }, "➜"),
          h("button", { class: "st-btn sm danger", "aria-label": "Delete", onclick: async function () { if (await bloomConfirm("Flashcard ini akan dihapus.", { title: "Hapus flashcard?" })) { D.cards = D.cards.filter(function (x) { return x.id !== k.id; }); save(); toast("Flashcard deleted"); render(true); } } }, "🗑")
        ])
      ])
    ]);
  }
  function dupCard(k) {
    D.cards.push({ id: uid(), subjectId: k.subjectId, chapterId: k.chapterId, front: k.front, back: k.back, formula: k.formula || "", example: k.example || "", created: Date.now(), status: "new", streak: 0, reviews: [] });
    save(); toast("Duplicated ✓"); render(true);
  }
  function chapterOptions(withBlank) {
    var opts = withBlank ? [["", "Select chapter…"]] : [];
    subjectsSorted().forEach(function (s) { chaptersOf(s.id).forEach(function (c) { opts.push([c.id, s.name + " › " + chLabel(c)]); }); });
    return opts;
  }
  function moveCardForm(k) {
    var opts = chapterOptions(false);
    if (opts.length < 2) { toast("Create another chapter first"); return; }
    var sel = selectOf(opts, k.chapterId), m;
    var body = h("div", null, [field("Move to chapter", sel), h("div", { class: "st-row", style: "margin-top:14px" }, [
      h("button", { class: "st-btn st-grow", onclick: function () {
        var c = chap(sel.value); if (!c) return;
        k.chapterId = c.id; k.subjectId = c.subjectId; save(); m.close(); toast("Card moved ✓"); render(true);
      } }, "Move"), h("button", { class: "st-btn soft", onclick: function () { m.close(); } }, "Cancel")])]);
    m = modal("Move flashcard", body);
  }

  // ===================== FLASHCARD: form =====================
  function cardForm(k, pre) {
    if (!D.chapters.length) { toast("Create a subject and a chapter first"); return; }
    var edit = !!k, st = { sid: k ? k.subjectId : (pre && pre.subjectId) || (D.last && D.last.subjectId) || "", cid: k ? k.chapterId : (pre && pre.chapterId) || "" };
    if (!subj(st.sid)) st.sid = subjectsSorted()[0].id;
    var subSel = selectOf(subjectsSorted().map(function (s) { return [s.id, s.name]; }), st.sid);
    var chSel = h("select", { class: "st-in" });
    function fillCh() {
      chSel.innerHTML = "";
      var list = chaptersOf(subSel.value);
      if (!list.length) chSel.appendChild(h("option", { value: "", text: "No chapters in this subject" }));
      list.forEach(function (c) { chSel.appendChild(h("option", { value: c.id, text: chLabel(c) })); });
      chSel.value = list.some(function (c) { return c.id === st.cid; }) ? st.cid : (list[0] ? list[0].id : "");
    }
    subSel.addEventListener("change", function () { st.cid = ""; fillCh(); });
    fillCh();
    var front = h("textarea", { class: "st-in", placeholder: "Question or term", value: k ? k.front : "" });
    var back = h("textarea", { class: "st-in", placeholder: "Answer or explanation", value: k ? k.back : "" });
    var formula = h("input", { class: "st-in", type: "text", placeholder: "Optional, e.g. ΣF = m × a", value: k ? k.formula || "" : "" });
    var example = h("textarea", { class: "st-in", style: "min-height:56px", placeholder: "Optional example", value: k ? k.example || "" : "" });
    var m, body = h("div", null, [field("Subject", subSel), field("Chapter", chSel), field("Front (question / term)", front), field("Back (answer / explanation)", back), field("Formula (optional)", formula), field("Example (optional)", example)]);
    function saveIt(again) {
      var f = front.value.trim(), b = back.value.trim();
      if (!chSel.value) { toast("Please choose a chapter"); return false; }
      if (!f || !b) { toast("Front and back are required"); return false; }
      var c = chap(chSel.value);
      if (edit) { k.front = f; k.back = b; k.formula = formula.value.trim(); k.example = example.value.trim(); k.chapterId = c.id; k.subjectId = c.subjectId; toast("Flashcard updated ✓"); }
      else { D.cards.push({ id: uid(), subjectId: c.subjectId, chapterId: c.id, front: f, back: b, formula: formula.value.trim(), example: example.value.trim(), created: Date.now(), status: "new", streak: 0, reviews: [] }); toast("Flashcard added ✓"); }
      st.sid = c.subjectId; st.cid = c.id;
      save();
      return true;
    }
    var btns = [h("button", { class: "st-btn st-grow", onclick: function () { if (saveIt()) { m.close(); render(true); } } }, "Save")];
    if (!edit) btns.push(h("button", { class: "st-btn mint", onclick: function () { if (saveIt()) { front.value = ""; back.value = ""; formula.value = ""; example.value = ""; front.focus(); render(true); } } }, "Save & next"));
    btns.push(h("button", { class: "st-btn soft", onclick: function () { m.close(); } }, "Cancel"));
    body.appendChild(h("div", { class: "st-row", style: "margin-top:16px" }, btns));
    m = modal(edit ? "Edit flashcard" : "New flashcard", body);
    setTimeout(function () { front.focus(); }, 50);
  }
  function parseBulk(text) {
    var ok = [], bad = 0;
    text.split(/\r?\n/).forEach(function (line) {
      if (!line.trim()) return;
      var parts = line.indexOf("::") !== -1 ? line.split("::") : line.indexOf("|") !== -1 ? line.split("|") : line.split("\t");
      parts = parts.map(function (p) { return p.trim(); });
      if (parts.length < 2 || !parts[0] || !parts[1]) { bad++; return; }
      ok.push({ front: parts[0], back: parts[1], example: parts[2] || "" });
    });
    return { ok: ok, bad: bad };
  }
  function bulkForm(pre) {
    if (!D.chapters.length) { toast("Create a subject and a chapter first"); return; }
    var sid = (pre && pre.subjectId) || subjectsSorted()[0].id, cid = (pre && pre.chapterId) || "";
    var subSel = selectOf(subjectsSorted().map(function (s) { return [s.id, s.name]; }), sid);
    var chSel = h("select", { class: "st-in" });
    function fillCh() {
      chSel.innerHTML = "";
      var list = chaptersOf(subSel.value);
      if (!list.length) chSel.appendChild(h("option", { value: "", text: "No chapters in this subject" }));
      list.forEach(function (c) { chSel.appendChild(h("option", { value: c.id, text: chLabel(c) })); });
      chSel.value = list.some(function (c) { return c.id === cid; }) ? cid : (list[0] ? list[0].id : "");
    }
    subSel.addEventListener("change", function () { cid = ""; fillCh(); }); fillCh();
    var ta = h("textarea", { class: "st-in", style: "min-height:150px", placeholder: "One card per line:\nfront :: back\nWhat is Newton's 1st law? :: An object keeps its motion unless a net force acts." });
    var info = h("p", { class: "st-sub", text: "0 cards ready" });
    ta.addEventListener("input", function () { var p = parseBulk(ta.value); info.textContent = plural(p.ok.length, "card") + " ready" + (p.bad ? " · " + plural(p.bad, "line") + " skipped (needs “front :: back”)" : ""); });
    var m, body = h("div", null, [field("Subject", subSel), field("Chapter", chSel), field("Cards (front :: back)", ta), info,
      h("div", { class: "st-row", style: "margin-top:14px" }, [
        h("button", { class: "st-btn st-grow", onclick: function () {
          var p = parseBulk(ta.value);
          if (!chSel.value) { toast("Please choose a chapter"); return; }
          if (!p.ok.length) { toast("Nothing to add yet"); return; }
          var c = chap(chSel.value);
          p.ok.forEach(function (x) { D.cards.push({ id: uid(), subjectId: c.subjectId, chapterId: c.id, front: x.front, back: x.back, formula: "", example: x.example, created: Date.now(), status: "new", streak: 0, reviews: [] }); });
          save(); m.close(); toast(plural(p.ok.length, "card") + " added ✓"); render(true);
        } }, "Add all"), h("button", { class: "st-btn soft", onclick: function () { m.close(); } }, "Cancel")])]);
    m = modal("Bulk add flashcards", body);
  }

  // ===================== FLASHCARD: browser =====================
  VIEWS.cards = function (v, el) {
    v.f = v.f || { q: "", sid: "", cid: "", st: "" };
    var f = v.f;
    var qin = h("input", { class: "st-in", type: "search", placeholder: "Search questions & answers…", value: f.q });
    var sSel = selectOf([["", "All subjects"]].concat(subjectsSorted().map(function (s) { return [s.id, s.name]; })), f.sid);
    var cSel = h("select", { class: "st-in" });
    var stSel = selectOf([["", "Any status"], ["new", "New"], ["learning", "Learning"], ["reviewing", "Reviewing"], ["mastered", "Mastered"]], f.st);
    function fillC() {
      cSel.innerHTML = "";
      cSel.appendChild(h("option", { value: "", text: "All chapters" }));
      var list = f.sid ? chaptersOf(f.sid) : D.chapters.slice().sort(function (a, b) { return a.order - b.order; });
      list.forEach(function (c) { cSel.appendChild(h("option", { value: c.id, text: (f.sid ? "" : subjName(c.subjectId) + " › ") + chLabel(c) })); });
      cSel.value = list.some(function (c) { return c.id === f.cid; }) ? f.cid : "";
      f.cid = cSel.value;
    }
    fillC();
    var box = h("div", { class: "st-card" }), cnt = h("p", { class: "st-sub", style: "margin:0 0 6px" });
    var shown = 40;
    function draw() {
      box.innerHTML = "";
      var t = norm(f.q);
      var list = D.cards.filter(function (c) {
        return (!f.sid || c.subjectId === f.sid) && (!f.cid || c.chapterId === f.cid) && (!f.st || statusOf(c) === f.st) &&
          (!t || norm(c.front + " " + c.back + " " + (c.formula || "") + " " + (c.example || "")).indexOf(t) !== -1);
      });
      cnt.textContent = plural(list.length, "flashcard") + " found";
      if (!list.length) { box.appendChild(empty("🗂️", D.cards.length ? "No cards match these filters." : "No flashcards yet. Tap + Add to create one.")); return; }
      list.slice(0, shown).forEach(function (k) {
        var row = cardRow(k);
        var tag = h("div", { class: "st-sub", text: subjName(k.subjectId) + " › " + (chap(k.chapterId) ? chLabel(chap(k.chapterId)) : "") });
        row.querySelector(".st-grow").insertBefore(tag, row.querySelector(".st-grow").children[1]);
        box.appendChild(row);
      });
      if (list.length > shown) box.appendChild(h("button", { class: "st-btn soft full", style: "margin-top:8px", onclick: function () { shown += 40; draw(); } }, "Show more"));
    }
    qin.addEventListener("input", function () { f.q = qin.value; shown = 40; draw(); });
    sSel.addEventListener("change", function () { f.sid = sSel.value; f.cid = ""; fillC(); shown = 40; draw(); });
    cSel.addEventListener("change", function () { f.cid = cSel.value; shown = 40; draw(); });
    stSel.addEventListener("change", function () { f.st = stSel.value; shown = 40; draw(); });
    el.appendChild(h("div", { class: "st-grid2", style: "margin-bottom:10px" }, [
      h("button", { class: "st-btn", onclick: function () { cardForm(null, { subjectId: f.sid, chapterId: f.cid }); } }, "+ Add Flashcard"),
      h("button", { class: "st-btn soft", onclick: function () { bulkForm({ subjectId: f.sid, chapterId: f.cid }); } }, "+ Bulk add"),
      h("button", { class: "st-btn mint", style: "grid-column:1/-1", onclick: function () { reviewModal(f.sid, f.cid ? [f.cid] : null); } }, "🗂️ Review flashcards (multi-chapter)")
    ]));
    el.appendChild(h("div", { style: "margin-bottom:8px" }, qin));
    el.appendChild(h("div", { class: "st-grid2", style: "margin-bottom:8px" }, [sSel, cSel]));
    el.appendChild(h("div", { style: "margin-bottom:10px" }, stSel));
    el.appendChild(cnt); el.appendChild(box);
    draw();
  };

  // ===================== FLASHCARD: sesi belajar =====================
  function cardsForReview(sid, chapterIds, prioritize, includeMastered) {
    var list = D.cards.filter(function (c) { return c.subjectId === sid && chapterIds.indexOf(c.chapterId) !== -1 && (includeMastered || statusOf(c) !== "mastered"); });
    if (prioritize) {
      var order = {}; chaptersOf(sid).forEach(function (c, i) { order[c.id] = i; });
      list = shuffle(list).sort(function (a, b) { return byPriority(a, b) || order[a.chapterId] - order[b.chapterId]; });
    } else {
      var o2 = {}; chaptersOf(sid).forEach(function (c, i) { o2[c.id] = i; });
      list.sort(function (a, b) { return o2[a.chapterId] - o2[b.chapterId] || a.created - b.created; });
    }
    return list;
  }
  function reviewModal(sid, preChapters) {
    if (!D.subjects.length) { toast("Create a subject and add flashcards first"); setTab("subjects"); return; }
    var st = { sid: (sid && subj(sid)) ? sid : ((D.last && subj(D.last.subjectId)) ? D.last.subjectId : subjectsSorted()[0].id), sel: [], prio: true, mast: true };
    st.sel = preChapters && preChapters.length ? preChapters.slice() : chaptersOf(st.sid).map(function (c) { return c.id; });
    var m, body = h("div"), info = h("p", { class: "st-sub" });
    function count() { return cardsForReview(st.sid, st.sel, st.prio, st.mast).length; }
    function draw() {
      body.innerHTML = "";
      body.appendChild(field("Subject", selectOf(subjectsSorted().map(function (s) { return [s.id, s.name]; }), st.sid, function (v) { st.sid = v; st.sel = chaptersOf(v).map(function (c) { return c.id; }); draw(); })));
      body.appendChild(h("label", { class: "st-lab", text: "Chapters (pick one or many)" }));
      body.appendChild(chapterPicker(st.sid, st.sel, function () { upd(); }));
      body.appendChild(h("div", { class: "st-wrap", style: "margin-top:8px" }, [
        h("button", { class: "st-chip" + (st.prio ? " on" : ""), onclick: function () { st.prio = !st.prio; draw(); } }, "Weak cards first"),
        h("button", { class: "st-chip" + (st.mast ? " on" : ""), onclick: function () { st.mast = !st.mast; draw(); } }, "Include mastered")
      ]));
      body.appendChild(info);
      body.appendChild(h("div", { class: "st-row", style: "margin-top:12px" }, [
        h("button", { class: "st-btn mint st-grow", onclick: function () {
          var list = cardsForReview(st.sid, st.sel, st.prio, st.mast);
          if (!list.length) { toast(st.sel.length ? "No cards to review in these chapters" : "Pick at least one chapter"); return; }
          m.close(); startFlash(st.sid, st.sel.slice(), list);
        } }, "Start review"), h("button", { class: "st-btn soft", onclick: function () { m.close(); } }, "Cancel")]));
      upd();
    }
    function upd() { info.textContent = plural(count(), "card") + " will be reviewed (from " + plural(st.sel.length, "chapter") + ")"; }
    m = modal("Review flashcards", body);
    draw();
  }
  function startFlash(sid, chapterIds, list) {
    if (!list.length) { toast("No flashcards to study yet"); return; }
    F = { sid: sid, chapterIds: chapterIds, ids: list.map(function (c) { return c.id; }), i: 0, flip: false, rated: 0, ratings: { again: 0, hard: 0, good: 0, easy: 0 }, start: Date.now(), last: Date.now(), active: 0, done: false };
    D.last = { subjectId: sid, chapterIds: chapterIds.slice() };
    touchSubject(sid); save();
    nav.stack.push({ v: "flash", title: subjName(sid) });
    openStudy();
  }
  function activity(S) { var n = Date.now(), gap = n - S.last; S.active += Math.min(gap, 90000); S.last = n; }
  function saveFlash() {
    if (!F) return;
    if (F.rated > 0 && !F.saved) {
      F.saved = true;
      D.fcs.push({ id: uid(), subjectId: F.sid, chapterIds: F.chapterIds.slice(), count: F.rated, ratings: F.ratings, activeMs: F.active, created: Date.now(), subjectName: subjName(F.sid), chapterNames: chapNames(F.chapterIds) });
      touchSubject(F.sid); save();
    }
    F = null;
  }
  function endFlash(next) { saveFlash(); if (next) next(); }
  VIEWS.flash = function (v, el) {
    if (!F) { nav.stack.pop(); render(); return; }
    if (F.done) { flashSummary(el); return; }
    var k = card(F.ids[F.i]);
    if (!k) { F.ids.splice(F.i, 1); if (!F.ids.length) { F.done = true; } else if (F.i >= F.ids.length) F.i = F.ids.length - 1; render(); return; }
    var c = chap(k.chapterId);
    el.appendChild(h("div", { class: "st-row", style: "margin:6px 0" }, [
      h("div", { class: "st-grow" }, [h("div", { class: "st-sub", text: (c ? chLabel(c) : "") }), bar(Math.round(((F.i) / F.ids.length) * 100))]),
      h("div", { class: "st-title", text: (F.i + 1) + "/" + F.ids.length })
    ]));
    var front = h("div", { class: "st-face" }, [h("div", { class: "tag", text: "QUESTION" }), h("div", { class: "q", text: k.front }), k.formula ? h("div", { class: "f", text: k.formula }) : null]);
    var backf = h("div", { class: "st-face back" }, [h("div", { class: "tag", text: "ANSWER" }), h("div", { class: "q", text: k.back }), k.example ? h("div", { class: "e", text: "e.g. " + k.example }) : null]);
    var wrap = h("div", { class: "st-fc" + (F.flip ? " flip" : "") }, h("div", { class: "st-fc-in" }, [front, backf]));
    wrap.addEventListener("click", function () { activity(F); F.flip = !F.flip; wrap.classList.toggle("flip", F.flip); rateRow.classList.toggle("st-hide", !F.flip); hint.classList.toggle("st-hide", F.flip); });
    el.appendChild(wrap);
    var hint = h("p", { class: "st-sub", style: "text-align:center" + (F.flip ? ";display:none" : ""), text: "Tap the card to flip" });
    var rateRow = h("div", { class: "st-rate" + (F.flip ? "" : " st-hide") }, RATINGS.map(function (r, i) {
      var b = h("button", { style: "background:" + ["#FFC9D0", "var(--peach)", "var(--yellow)", "var(--mint)"][i], onclick: function () { rateCard(k, r[0]); } }, [r[1], h("small", { text: r[2] })]);
      return b;
    }));
    el.appendChild(hint); el.appendChild(rateRow);
    el.appendChild(h("div", { class: "st-grid2", style: "margin-top:14px" }, [
      h("button", { class: "st-btn soft", disabled: F.i === 0, onclick: function () { activity(F); F.i--; F.flip = false; render(); } }, "‹ Previous"),
      h("button", { class: "st-btn soft", disabled: F.i >= F.ids.length - 1, onclick: function () { activity(F); F.i++; F.flip = false; render(); } }, "Next ›"),
      h("button", { class: "st-btn soft", onclick: function () {
        var rest = shuffle(F.ids.slice(F.i + 1)); F.ids = F.ids.slice(0, F.i + 1).concat(rest); toast("Remaining cards shuffled"); },
      }, "🔀 Shuffle"),
      h("button", { class: "st-btn soft", onclick: function () { back(); } }, "☰ Back to list")
    ]));
  };
  function rateCard(k, r) {
    activity(F);
    applyRating(k, r);
    F.rated++; F.ratings[r]++;
    save();
    if (F.i >= F.ids.length - 1) { F.done = true; } else { F.i++; }
    F.flip = false;
    render();
  }
  function flashSummary(el) {
    var tot = F.rated, m = mastery(F.ids.map(card).filter(Boolean));
    el.appendChild(h("div", { class: "st-card", style: "text-align:center;background:var(--mint);color:#3B2A45" }, [
      h("div", { style: "font-size:2.2rem", text: "🎉" }), h("div", { class: "st-h1", text: "Session complete" }),
      h("p", { class: "st-sub", style: "color:#3B2A45", text: plural(tot, "card") + " reviewed · " + fmtDur(F.active) })
    ]));
    el.appendChild(h("div", { class: "st-res" }, [stat("Again", F.ratings.again, "#FFC9D0"), stat("Hard", F.ratings.hard, "var(--peach)"), stat("Good", F.ratings.good, "var(--yellow)")]));
    el.appendChild(h("div", { class: "st-card" }, [h("div", { class: "st-row" }, [h("div", { class: "st-grow st-title", text: "Mastered in this deck" }), h("div", { class: "st-title", text: m.mastered + "/" + m.total })]), h("div", { style: "margin-top:6px" }, bar(m.pct))]));
    el.appendChild(h("div", { class: "st-grid2" }, [
      h("button", { class: "st-btn mint", onclick: function () {
        var sid = F.sid, ids = F.chapterIds.slice(); saveFlash();
        var list = cardsForReview(sid, ids, true, true);
        nav.stack.pop(); startFlash(sid, ids, list);
      } }, "↻ Review again"),
      h("button", { class: "st-btn soft", onclick: function () { back(); } }, "Done")
    ]));
  }

  // ===================== QUIZ =====================
  function qdefaults() { return { subjectId: "", chapterIds: [], count: 10, mode: "mixed", order: "random", diff: "mixed" }; }
  VIEWS.quiz = function (v, el) {
    qset = Object.assign(qdefaults(), qset || {});
    var S = qset;
    if (!subj(S.subjectId)) { S.subjectId = (D.last && subj(D.last.subjectId)) ? D.last.subjectId : (D.subjects[0] ? subjectsSorted()[0].id : ""); S.chapterIds = []; }
    S.chapterIds = S.chapterIds.filter(function (id) { var c = chap(id); return c && c.subjectId === S.subjectId; });
    if (!D.subjects.length) { el.appendChild(h("div", { class: "st-card" }, empty("📝", "Create a subject and some flashcards, then come back to take a quiz."))); return; }
    var cardCount = h("p", { class: "st-sub" });
    function avail() { return D.cards.filter(function (c) { return c.subjectId === S.subjectId && S.chapterIds.indexOf(c.chapterId) !== -1; }).length; }
    function updCount() {
      var a = avail();
      cardCount.textContent = a + " flashcards in the selected chapters" + (S.count !== "all" && S.count > a && a > 0 ? " — fewer than the " + S.count + " you asked for" : "");
      startBtn.disabled = !a;
    }
    el.appendChild(h("div", { class: "st-card" }, [
      h("h2", { text: "1 · Subject" }),
      selectOf(subjectsSorted().map(function (s) { return [s.id, s.name]; }), S.subjectId, function (val) { S.subjectId = val; S.chapterIds = []; render(true); })
    ]));
    var pick = chapterPicker(S.subjectId, S.chapterIds, updCount);
    el.appendChild(h("div", { class: "st-card" }, [h("h2", { text: "2 · Chapters (choose one or many)" }), pick, cardCount]));
    function opt(label, key, items) {
      return h("div", null, [h("label", { class: "st-lab", text: label }), chips(items, S[key], function (val) { S[key] = val; render(true); })]);
    }
    el.appendChild(h("div", { class: "st-card" }, [
      h("h2", { text: "3 · Settings" }),
      opt("Number of questions", "count", [[5, "5"], [10, "10"], [15, "15"], [20, "20"], ["all", "All"]]),
      opt("Type", "mode", [["recall", "Flashcard Recall"], ["mc", "Multiple Choice"], ["tf", "True / False"], ["mixed", "Mixed"]]),
      opt("Order", "order", [["random", "Random"], ["chapter", "By chapter"], ["weak", "Weak cards first"]]),
      opt("Difficulty", "diff", [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["mixed", "Mixed"]]),
      h("p", { class: "st-sub", style: "margin-top:8px", text: "Difficulty changes how many choices Multiple Choice shows and how tricky the wrong answers are. It does not affect Flashcard Recall." })
    ]));
    var startBtn = h("button", { class: "st-btn full", onclick: function () { startQuiz(); } }, "Start Quiz");
    el.appendChild(startBtn);
    updCount();
    var recent = D.quizzes.slice(-3).reverse();
    if (recent.length) {
      el.appendChild(h("div", { class: "st-sec" }, [h("h2", { text: "Recent quizzes" }), h("button", { class: "st-btn sm soft", onclick: function () { setTab("history"); } }, "History")]));
      var rc = h("div", { class: "st-card" });
      recent.forEach(function (q) { rc.appendChild(quizRow(q)); });
      el.appendChild(rc);
    }
  };
  function quizRow(q) {
    return h("div", { class: "st-li", onclick: function () { go("quizres", { id: q.id, title: "Quiz result" }); }, style: "cursor:pointer" }, [
      h("div", { class: "st-grow" }, [h("div", { class: "st-title", text: subjName(q.subjectId, q.subjectName) + " quiz" }), h("div", { class: "st-sub", text: chapNames(q.chapterIds, q.chapterNames).join(" + ") + " · " + fmtDate(q.created) })]),
      h("div", { class: "st-title", text: q.score + "%" })
    ]);
  }
  function itemChapterOrder(sid) { var o = {}; chaptersOf(sid).forEach(function (c, i) { o[c.id] = i; }); return o; }
  function pickCards(S, n) {
    var order = itemChapterOrder(S.subjectId);
    var groups = {};
    D.cards.forEach(function (c) { if (c.subjectId === S.subjectId && S.chapterIds.indexOf(c.chapterId) !== -1) (groups[c.chapterId] = groups[c.chapterId] || []).push(c); });
    var keys = Object.keys(groups).sort(function (a, b) { return order[a] - order[b]; });
    keys.forEach(function (k) {
      if (S.order === "weak") groups[k] = shuffle(groups[k]).sort(byPriority);
      else if (S.order === "chapter") groups[k].sort(function (a, b) { return a.created - b.created; });
      else groups[k] = shuffle(groups[k]);
    });
    var picked = [], round = 0;
    while (picked.length < n) {
      var progressed = false;
      var ks = S.order === "random" ? shuffle(keys) : keys;
      for (var i = 0; i < ks.length && picked.length < n; i++) {
        var g = groups[ks[i]];
        if (round < g.length) { picked.push(g[round]); progressed = true; }
      }
      if (!progressed) break;
      round++;
    }
    if (S.order === "random") picked = shuffle(picked);
    else if (S.order === "chapter") picked.sort(function (a, b) { return order[a.chapterId] - order[b.chapterId] || a.created - b.created; });
    else picked = shuffle(picked).sort(byPriority);
    return picked;
  }
  function cardQ(k) { return k.front + (k.formula ? "\n" + k.formula : ""); }
  function cardA(k) { return k.back + (k.example ? "\n(e.g. " + k.example + ")" : ""); }
  function buildQuestion(k, S) {
    var kind = S.mode === "mixed" ? ["mc", "tf", "recall"][Math.floor(Math.random() * 3)] : S.mode;
    var diff = S.diff === "mixed" ? ["easy", "medium", "hard"][Math.floor(Math.random() * 3)] : S.diff;
    var pool = D.cards.filter(function (c) { return c.subjectId === k.subjectId && c.id !== k.id && norm(c.back) !== norm(k.back); });
    var seen = {}; pool = pool.filter(function (c) { var n = norm(c.back); if (seen[n]) return false; seen[n] = 1; return true; });
    function rank(list) {
      var same = shuffle(list.filter(function (c) { return c.chapterId === k.chapterId; })), other = shuffle(list.filter(function (c) { return c.chapterId !== k.chapterId; }));
      var arr = diff === "hard" ? same.concat(other) : diff === "easy" ? other.concat(same) : shuffle(list);
      if (diff === "hard") arr = same.sort(function (a, b) { return Math.abs(a.back.length - k.back.length) - Math.abs(b.back.length - k.back.length); }).concat(other);
      return arr;
    }
    var base = { cardId: k.id, subjectId: k.subjectId, chapterId: k.chapterId, q: cardQ(k), a: cardA(k), kind: "recall", diff: diff };
    if (kind === "mc" && pool.length >= 1) {
      var want = diff === "easy" ? 3 : diff === "hard" ? 5 : 4;
      var ds = rank(pool).slice(0, want - 1);
      var opts = shuffle([{ t: k.back, ok: true }].concat(ds.map(function (c) { return { t: c.back, ok: false }; })));
      base.kind = "mc"; base.options = opts.map(function (o) { return o.t; }); base.correctIndex = opts.findIndex(function (o) { return o.ok; });
      return base;
    }
    if (kind === "tf") {
      var truth = pool.length ? Math.random() < 0.5 : true, shown = k.back;
      if (!truth) { var o2 = rank(pool)[0]; shown = o2.back; }
      base.kind = "tf"; base.statement = k.front + (k.formula ? " (" + k.formula + ")" : ""); base.shown = shown; base.truth = truth;
      return base;
    }
    return base;
  }
  function startQuiz() {
    var S = qset, total = D.cards.filter(function (c) { return c.subjectId === S.subjectId && S.chapterIds.indexOf(c.chapterId) !== -1; }).length;
    if (!S.chapterIds.length) { toast("Pick at least one chapter"); return; }
    if (!total) { toast("The selected chapters have no flashcards yet"); return; }
    var n = S.count === "all" ? total : S.count;
    if (n > total) {
      if (!confirm("You asked for " + n + " questions but the selected chapters only have " + plural(total, "flashcard") + ".\n\nStart a quiz with " + total + " questions? (No made-up questions will be added.)")) return;
      n = total;
    }
    var cards = pickCards(S, n);
    var qs = cards.map(function (k) { return buildQuestion(k, S); });
    Q = { S: JSON.parse(JSON.stringify(S)), qs: qs, i: 0, ans: [], start: Date.now(), last: Date.now(), active: 0, phase: "ask", sel: null, revealed: false };
    D.last = { subjectId: S.subjectId, chapterIds: S.chapterIds.slice() };
    touchSubject(S.subjectId); save();
    nav.stack = [{ v: "quizrun", title: "Quiz" }];
    render();
  }
  VIEWS.quizrun = function (v, el) {
    if (!Q) { nav.stack = []; render(); return; }
    var q = Q.qs[Q.i], n = Q.qs.length;
    el.appendChild(h("div", { class: "st-row", style: "margin:6px 0" }, [
      h("div", { class: "st-grow" }, bar(Math.round((Q.i / n) * 100))), h("div", { class: "st-title", text: "Question " + (Q.i + 1) + " / " + n })
    ]));
    var c = chap(q.chapterId);
    var cardEl = h("div", { class: "st-card", style: "text-align:center;min-height:120px;display:flex;flex-direction:column;justify-content:center" }, [
      h("div", { class: "st-sub", text: c ? chLabel(c) : "" }),
      q.kind === "tf" ? h("div", { class: "st-sub", style: "margin-top:6px", text: "True or false?" }) : null,
      h("div", { class: "q", style: "font-family:'Fredoka',sans-serif;font-size:1.25rem;font-weight:600;white-space:pre-wrap;word-break:break-word;margin-top:6px", text: q.kind === "tf" ? q.statement : q.q }),
      q.kind === "tf" ? h("div", { style: "margin-top:8px;padding:8px;border-radius:12px;background:var(--light-sage,#EDE7FB);font-weight:800;white-space:pre-wrap", text: "= " + q.shown }) : null
    ]);
    el.appendChild(cardEl);
    var answered = Q.phase === "fb";
    var last = Q.ans[Q.i];
    function finishQ(given, correct, text) {
      var n2 = Date.now(); Q.active += Math.min(n2 - Q.last, 120000); Q.last = n2;
      Q.ans[Q.i] = { given: given, correct: correct };
      Q.phase = "fb"; render(true);
    }
    if (q.kind === "mc") {
      q.options.forEach(function (o, i) {
        var cls = "st-opt";
        if (answered) { if (i === q.correctIndex) cls += " ok"; else if (last && last.given === i) cls += " bad"; }
        else if (Q.sel === i) cls += " sel";
        el.appendChild(h("button", { class: cls, disabled: answered, onclick: function () { Q.sel = i; render(true); } }, o));
      });
      if (!answered) el.appendChild(h("button", { class: "st-btn full", disabled: Q.sel == null, onclick: function () { var ok = Q.sel === q.correctIndex; finishQ(Q.sel, ok); } }, "Submit Answer"));
    } else if (q.kind === "tf") {
      [[true, "True"], [false, "False"]].forEach(function (o) {
        var cls = "st-opt";
        if (answered) { if (o[0] === q.truth) cls += " ok"; else if (last && last.given === o[0]) cls += " bad"; }
        else if (Q.sel === o[0]) cls += " sel";
        el.appendChild(h("button", { class: cls, disabled: answered, onclick: function () { Q.sel = o[0]; render(true); } }, o[1]));
      });
      if (!answered) el.appendChild(h("button", { class: "st-btn full", disabled: Q.sel == null, onclick: function () { finishQ(Q.sel, Q.sel === q.truth); } }, "Submit Answer"));
    } else {
      if (!answered && !Q.revealed) el.appendChild(h("button", { class: "st-btn full", onclick: function () { Q.revealed = true; render(true); } }, "Reveal Answer"));
      if (Q.revealed || answered) {
        el.appendChild(h("div", { class: "st-card", style: "background:var(--mint);color:#3B2A45;white-space:pre-wrap;font-weight:700" }, [h("div", { class: "st-sub", style: "color:#3B2A45", text: "Answer" }), q.a]));
        if (!answered) el.appendChild(h("div", { class: "st-grid2" }, [
          h("button", { class: "st-btn", style: "background:#FFC9D0", onclick: function () { finishQ(false, false); } }, "Not yet"),
          h("button", { class: "st-btn mint", onclick: function () { finishQ(true, true); } }, "I knew it")
        ]));
      }
    }
    if (answered) {
      var ok = last.correct;
      el.appendChild(h("div", { class: "st-fb " + (ok ? "ok" : "bad"), text: ok ? "Correct! 🌟" : (q.kind === "recall" ? "Keep practicing — you'll get it 💪" : "Not quite. The right answer is highlighted.") }));
      if (q.kind === "tf" && !ok) el.appendChild(h("div", { class: "st-card", style: "white-space:pre-wrap;font-weight:700" }, "Correct pairing: " + q.q.split("\n")[0] + " → " + q.a.split("\n")[0]));
      el.appendChild(h("button", { class: "st-btn full", onclick: function () {
        if (Q.i >= n - 1) finishQuiz(); else { Q.i++; Q.phase = "ask"; Q.sel = null; Q.revealed = false; render(); }
      } }, Q.i >= n - 1 ? "Finish Quiz" : "Next Question"));
    }
  };
  function finishQuiz() {
    var n = Q.qs.length, correct = Q.ans.filter(function (a) { return a && a.correct; }).length;
    var rec = {
      id: uid(), subjectId: Q.S.subjectId, chapterIds: Q.S.chapterIds.slice(), settings: { count: Q.S.count, mode: Q.S.mode, order: Q.S.order, diff: Q.S.diff },
      questions: Q.qs, answers: Q.ans, total: n, correct: correct, score: Math.round((correct / n) * 100), durationMs: Q.active, startedAt: Q.start, created: Date.now(),
      subjectName: subjName(Q.S.subjectId), chapterNames: chapNames(Q.S.chapterIds)
    };
    D.quizzes.push(rec); touchSubject(rec.subjectId); save();
    Q = null;
    nav.tab = "quiz"; nav.stack = [{ v: "quizres", id: rec.id, title: "Quiz result" }];
    render();
  }
  VIEWS.quizres = function (v, el) {
    var q = null; D.quizzes.forEach(function (x) { if (x.id === v.id) q = x; });
    if (!q) { nav.stack.pop(); render(); return; }
    var wrong = q.questions.map(function (qq, i) { return { q: qq, a: q.answers[i], i: i }; }).filter(function (x) { return !x.a || !x.a.correct; });
    el.appendChild(h("div", { class: "st-card", style: "text-align:center;background:var(--mint);color:#3B2A45" }, [
      h("div", { class: "st-sub", style: "color:#3B2A45;font-weight:800", text: subjName(q.subjectId, q.subjectName).toUpperCase() + " QUIZ RESULT" }),
      h("div", { style: "font-weight:800;margin:2px 0 8px", text: chapNames(q.chapterIds, q.chapterNames).join(" + ") }),
      h("div", { class: "st-big", text: q.score + "%" }), h("div", { class: "st-sub", style: "color:#3B2A45", text: "Accuracy" })
    ]));
    el.appendChild(h("div", { class: "st-res" }, [stat("Questions", q.total, "var(--sky)"), stat("Correct", q.correct, "var(--mint)"), stat("Incorrect", q.total - q.correct, "#FFC9D0")]));
    el.appendChild(h("div", { class: "st-card" }, [h("div", { class: "st-row" }, [h("div", { class: "st-grow st-title", text: "Time" }), h("div", { class: "st-title", text: fmtDur(q.durationMs) })]),
      h("div", { class: "st-sub", text: fmtDate(q.created) + " · " + fmtTime(q.created) + " · " + q.settings.mode + " · " + q.settings.diff })]));
    var wbox = h("div");
    if (wrong.length) {
      el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Questions to review (" + wrong.length + ")" })));
      var wc = h("div", { class: "st-card" });
      wrong.forEach(function (x) {
        var yours = "";
        if (x.a) {
          if (x.q.kind === "mc") yours = x.q.options[x.a.given];
          else if (x.q.kind === "tf") yours = x.a.given ? "True" : "False";
          else yours = "Marked “not yet”";
        } else yours = "Not answered";
        wc.appendChild(h("div", { class: "st-li", style: "align-items:flex-start" }, h("div", { class: "st-grow" }, [
          h("div", { class: "st-title", style: "white-space:pre-wrap", text: x.q.kind === "tf" ? x.q.statement : x.q.q }),
          x.q.kind === "tf" ? h("div", { class: "st-sub", text: "Statement said: " + x.q.shown }) : null,
          h("div", { class: "st-sub", style: "color:#B23A4A;font-weight:800", text: "Your answer: " + yours }),
          h("div", { class: "st-sub", style: "color:#2E8B5E;font-weight:800;white-space:pre-wrap", text: "Correct: " + x.q.a })
        ])));
      });
      el.appendChild(wc);
    } else el.appendChild(h("div", { class: "st-card" }, empty("🏆", "Perfect score! Nothing to review.")));
    el.appendChild(h("div", { class: "st-grid2" }, [
      h("button", { class: "st-btn mint", disabled: !wrong.length, onclick: function () {
        var ids = wrong.map(function (x) { return x.q.cardId; }).filter(function (id) { return card(id); });
        var cs = ids.map(card); if (!cs.length) { toast("Those cards no longer exist"); return; }
        startFlash(q.subjectId, q.chapterIds.filter(function (id) { return chap(id); }), cs);
      } }, "🗂️ Review Wrong Answers"),
      h("button", { class: "st-btn", onclick: function () {
        qset = Object.assign(qdefaults(), { subjectId: q.subjectId, chapterIds: q.chapterIds.filter(function (id) { return chap(id); }), count: q.settings.count, mode: q.settings.mode, order: q.settings.order, diff: q.settings.diff });
        if (!subj(qset.subjectId) || !qset.chapterIds.length) { toast("That subject or its chapters were deleted"); return; }
        startQuiz();
      } }, "↻ Retry Quiz"),
      h("button", { class: "st-btn sky full", style: "grid-column:1/-1", onclick: function () {
        if (subj(q.subjectId)) { nav.tab = "subjects"; nav.stack = [{ v: "subject", id: q.subjectId, title: subjName(q.subjectId) }]; render(); } else setTab("subjects");
      } }, "Back to Subject")
    ]));
  };

  // ===================== POMODORO =====================
  VIEWS.pomo = function (v, el) {
    var t = tmInit(), s = D.settings;
    var names = { focus: "Focus", short: "Short Break", long: "Long Break" };
    var wrap = h("div", { class: "st-card", style: "text-align:center" });
    el.appendChild(wrap);
    var ringBox = h("div"), ctl = h("div"), picks = h("div");
    wrap.appendChild(h("div", { class: "st-wrap", style: "justify-content:center;margin-bottom:6px" }, ["focus", "short", "long"].map(function (p) {
      return h("button", { class: "st-chip" + (t.phase === p ? " on" : ""), disabled: t.state !== "idle", onclick: function () { t.phase = p; t.total = phaseMs(p); t.remaining = t.total; save(); render(true); } }, names[p]);
    })));
    wrap.appendChild(ringBox); wrap.appendChild(ctl);
    var subSel = selectOf([["", "General Study"]].concat(subjectsSorted().map(function (x) { return [x.id, x.name]; })), t.subjectId);
    var chSel = h("select", { class: "st-in" });
    function fillCh() {
      chSel.innerHTML = ""; chSel.appendChild(h("option", { value: "", text: "No specific chapter" }));
      if (subSel.value) chaptersOf(subSel.value).forEach(function (c) { chSel.appendChild(h("option", { value: c.id, text: chLabel(c) })); });
      chSel.value = chap(t.chapterId) && chap(t.chapterId).subjectId === subSel.value ? t.chapterId : "";
    }
    fillCh();
    subSel.addEventListener("change", function () { t.subjectId = subSel.value; t.chapterId = ""; save(); fillCh(); });
    chSel.addEventListener("change", function () { t.chapterId = chSel.value; save(); });
    picks.appendChild(h("div", { class: "st-grid2" }, [field("Subject", subSel), field("Chapter", chSel)]));
    var lock = t.state !== "idle" && t.phase === "focus";
    subSel.disabled = chSel.disabled = lock;
    wrap.appendChild(picks);

    function drawRing() {
      var left = tmLeft(), tot = t.state === "idle" ? phaseMs(t.phase) : t.total, pr = tot ? 1 - left / tot : 0;
      var C = 2 * Math.PI * 88;
      ringBox.innerHTML = "";
      var svg = '<svg class="st-ring" viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="var(--light-sage,#EDE7FB)" stroke-width="14"/>' +
        '<circle cx="100" cy="100" r="88" fill="none" stroke="' + (t.phase === "focus" ? "var(--peach)" : "var(--mint)") + '" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - pr)).toFixed(1) + '" transform="rotate(-90 100 100)"/>' +
        '<text class="tt" x="100" y="108" text-anchor="middle" font-size="40">' + fmtClock(left) + '</text>' +
        '<text x="100" y="134" text-anchor="middle" font-size="12" fill="var(--text-2)" font-weight="800">' + names[t.phase].toUpperCase() + (t.state === "paused" ? " · PAUSED" : "") + '</text></svg>';
      ringBox.innerHTML = svg;
    }
    drawRing();
    v.draw = drawRing;
    ctl.appendChild(h("div", { class: "st-wrap", style: "justify-content:center;margin-top:6px" }, [
      t.state === "running"
        ? h("button", { class: "st-btn", onclick: function () { tmPause(); render(true); } }, "⏸ Pause")
        : h("button", { class: "st-btn", onclick: function () { tmStart(); render(true); } }, t.state === "paused" ? "▶ Resume" : "▶ Start"),
      h("button", { class: "st-btn soft", disabled: t.state === "idle", onclick: function () { if (t.state !== "idle" && !confirm("Reset this session?")) return; tmReset(); render(true); } }, "↺ Reset"),
      h("button", { class: "st-btn soft", disabled: t.state === "idle", onclick: function () { tmSkip(); render(true); } }, "⏭ Skip")
    ]));
    wrap.appendChild(h("p", { class: "st-sub", style: "margin-top:8px", text: "Cycle " + ((t.cycle % Math.max(1, s.every)) + (t.phase === "focus" ? 1 : 0)) + " of " + s.every + " · the timer keeps running while you switch pages" }));

    // statistik
    var tr = todayRange(), wk = dayStart(Date.now()) - ((new Date().getDay() + 6) % 7) * 86400000;
    var foc = D.pomos.filter(function (p) { return p.type === "focus" && p.status === "completed"; });
    var brk = D.pomos.filter(function (p) { return p.type !== "focus"; });
    function sum(list, f) { return list.reduce(function (a, p) { return a + (f ? f(p) : 1); }, 0); }
    el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Pomodoro stats" })));
    el.appendChild(h("div", { class: "st-grid3" }, [
      stat("Focus sessions", foc.length, "var(--pink)"), stat("Focus time", fmtDur(sum(foc, function (p) { return p.actualMs; })), "var(--sky)"), stat("Break time", fmtDur(sum(brk, function (p) { return p.actualMs; })), "var(--mint)"),
      stat("Today", foc.filter(function (p) { return p.completedAt >= tr[0] && p.completedAt < tr[1]; }).length, "var(--yellow)"), stat("This week", foc.filter(function (p) { return p.completedAt >= wk; }).length, "var(--peach)"),
      stat("Skipped/stopped", D.pomos.filter(function (p) { return p.type === "focus" && p.status !== "completed"; }).length, "#D9CCF7")
    ]));

    // pengaturan
    var set = h("div", { class: "st-card" }, h("h2", { text: "Settings" }));
    function num(label, key, min, max) {
      var i = h("input", { class: "st-in", type: "number", inputmode: "numeric", min: String(min), max: String(max), value: s[key] });
      i.addEventListener("change", function () {
        var n = clamp(parseInt(i.value, 10) || s[key], min, max); i.value = n; s[key] = n;
        if (t.state === "idle") { t.total = phaseMs(t.phase); t.remaining = t.total; }
        save(); drawRing();
      });
      return field(label, i);
    }
    set.appendChild(h("div", { class: "st-grid2" }, [num("Focus (min)", "focus", 1, 180), num("Short break (min)", "short", 1, 60), num("Long break (min)", "long", 1, 120), num("Sessions before long break", "every", 1, 12)]));
    function toggle(label, key) {
      var on = s[key];
      var b = h("button", { class: "st-box" + (on ? " on" : ""), "aria-label": label, onclick: function () {
        if (key === "notify" && !s.notify) {
          s.notify = true;
          if (window.Notification && Notification.permission === "default") Notification.requestPermission().then(function (p) { if (p !== "granted") { s.notify = false; toast("Notifications are blocked in browser settings"); } save(); render(true); });
          else if (window.Notification && Notification.permission === "denied") { s.notify = false; toast("Notifications are blocked in browser settings"); }
          else if (!window.Notification) { s.notify = false; toast("This browser has no notifications"); }
        } else s[key] = !s[key];
        save(); render(true);
      } }, on ? "✓" : "");
      return h("div", { class: "st-ck" }, [b, h("div", { class: "st-grow", text: label })]);
    }
    set.appendChild(toggle("Auto-start breaks", "autoBreak"));
    set.appendChild(toggle("Auto-start next focus session", "autoFocus"));
    set.appendChild(toggle("Notify me when a timer ends", "notify"));
    set.appendChild(h("p", { class: "st-sub", text: "Notifications and the alarm sound work while Bloom is open or in the background. A phone browser cannot wake a fully closed app, but the timer stays accurate and finishes the moment you reopen Bloom." }));
    el.appendChild(set);
  };

  // ===================== HISTORY + PROGRESS =====================
  function allEvents() {
    var ev = [];
    D.pomos.forEach(function (p) {
      ev.push({ t: p.completedAt, type: "pomo", sid: p.subjectId, cids: p.chapterId ? [p.chapterId] : [], sname: p.subjectName, cnames: p.chapterName ? [p.chapterName] : null,
        title: (p.type === "focus" ? "Focus session" : p.type === "short" ? "Short break" : "Long break"), dur: p.actualMs, res: p.status });
    });
    D.fcs.forEach(function (f) {
      ev.push({ t: f.created, type: "flash", sid: f.subjectId, cids: f.chapterIds, sname: f.subjectName, cnames: f.chapterNames, title: "Flashcard session", dur: f.activeMs,
        res: plural(f.count, "card") + " · " + f.ratings.good + " good, " + f.ratings.easy + " easy, " + f.ratings.hard + " hard, " + f.ratings.again + " again" });
    });
    D.quizzes.forEach(function (q) {
      ev.push({ t: q.created, type: "quiz", sid: q.subjectId, cids: q.chapterIds, sname: q.subjectName, cnames: q.chapterNames, title: "Quiz (" + q.settings.mode + ")", dur: q.durationMs, res: q.correct + "/" + q.total + " · " + q.score + "%", qid: q.id });
    });
    return ev.sort(function (a, b) { return b.t - a.t; });
  }
  VIEWS.history = function (v, el) {
    v.f = v.f || { sid: "", cid: "", type: "", range: "all", date: "" };
    v.range = v.range || "30";
    var f = v.f;
    // --- Ringkasan grafik ---
    var ovBox = h("div");
    el.appendChild(h("div", { class: "st-sec" }, [h("h2", { text: "Learning overview" })]));
    el.appendChild(chips([["7", "7 days"], ["30", "30 days"], ["all", "All time"]], v.range, function (r) { v.range = r; render(true); }));
    el.appendChild(h("div", { style: "height:8px" }));
    el.appendChild(ovBox);
    drawOverview(ovBox, v.range);

    // --- Filter ---
    el.appendChild(h("div", { class: "st-sec" }, h("h2", { text: "Study history" })));
    var sSel = selectOf([["", "All subjects"]].concat(subjectsSorted().map(function (s) { return [s.id, s.name]; })), f.sid);
    var cSel = h("select", { class: "st-in" });
    function fillC() {
      cSel.innerHTML = ""; cSel.appendChild(h("option", { value: "", text: "All chapters" }));
      (f.sid ? chaptersOf(f.sid) : D.chapters).forEach(function (c) { cSel.appendChild(h("option", { value: c.id, text: (f.sid ? "" : subjName(c.subjectId) + " › ") + chLabel(c) })); });
      cSel.value = (f.cid && chap(f.cid) && (!f.sid || chap(f.cid).subjectId === f.sid)) ? f.cid : ""; f.cid = cSel.value;
    }
    fillC();
    var dIn = h("input", { class: "st-in", type: "date", value: f.date });
    var list = h("div", { class: "st-card" }), cnt = h("p", { class: "st-sub", style: "margin:0 0 6px" });
    var shown = 30;
    function draw() {
      list.innerHTML = "";
      var now = Date.now(), from = f.range === "7" ? now - 7 * 86400000 : f.range === "30" ? now - 30 * 86400000 : 0;
      var evs = allEvents().filter(function (e) {
        if (f.sid && e.sid !== f.sid) return false;
        if (f.cid && e.cids.indexOf(f.cid) === -1) return false;
        if (f.type && e.type !== f.type) return false;
        if (e.t < from) return false;
        if (f.date) { var ds = parseDate(f.date); if (e.t < ds || e.t >= ds + 86400000) return false; }
        return true;
      });
      cnt.textContent = plural(evs.length, "activity") + " found";
      if (!evs.length) { list.appendChild(empty("🕒", "No study activity matches these filters yet.")); return; }
      evs.slice(0, shown).forEach(function (e) {
        var icon = e.type === "pomo" ? "🍅" : e.type === "flash" ? "🗂️" : "📝";
        var row = h("div", { class: "st-li", style: "align-items:flex-start" + (e.qid ? ";cursor:pointer" : "") }, [
          h("div", { style: "font-size:1.4rem", text: icon }),
          h("div", { class: "st-grow" }, [
            h("div", { class: "st-title", text: e.title }),
            h("div", { class: "st-sub", text: subjName(e.sid, e.sname) + (e.cids.length ? " › " + chapNames(e.cids, e.cnames).join(", ") : "") }),
            h("div", { class: "st-sub", text: fmtDate(e.t) + " · " + fmtTime(e.t) + " · " + fmtDur(e.dur) + " · " + e.res })
          ])
        ]);
        if (e.qid) row.addEventListener("click", function () { go("quizres", { id: e.qid, title: "Quiz result" }); });
        list.appendChild(row);
      });
      if (evs.length > shown) list.appendChild(h("button", { class: "st-btn soft full", style: "margin-top:8px", onclick: function () { shown += 30; draw(); } }, "Show more"));
    }
    function parseDate(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).getTime(); }
    sSel.addEventListener("change", function () { f.sid = sSel.value; f.cid = ""; fillC(); shown = 30; draw(); });
    cSel.addEventListener("change", function () { f.cid = cSel.value; shown = 30; draw(); });
    dIn.addEventListener("change", function () { f.date = dIn.value; shown = 30; draw(); });
    el.appendChild(h("div", { class: "st-grid2", style: "margin-bottom:8px" }, [sSel, cSel]));
    el.appendChild(chips([["", "All"], ["pomo", "Pomodoro"], ["flash", "Flashcards"], ["quiz", "Quiz"]], f.type, function (x) { f.type = x; render(true); }));
    el.appendChild(h("div", { style: "height:8px" }));
    el.appendChild(h("div", { class: "st-grid2", style: "margin-bottom:8px;align-items:center" }, [
      chips([["7", "7d"], ["30", "30d"], ["all", "All"]], f.range, function (x) { f.range = x; render(true); }),
      h("div", { class: "st-row" }, [h("div", { class: "st-grow" }, dIn), h("button", { class: "st-btn sm soft", "aria-label": "Clear date", onclick: function () { f.date = ""; render(true); } }, "✕")])
    ]));
    el.appendChild(cnt); el.appendChild(list);
    draw();
  };
  function bucketize(range) {
    var now = Date.now(), end = dayStart(now) + 86400000, start;
    if (range === "7") start = end - 7 * 86400000;
    else if (range === "30") start = end - 30 * 86400000;
    else {
      var first = Infinity;
      D.pomos.forEach(function (p) { first = Math.min(first, p.completedAt); });
      D.fcs.forEach(function (x) { first = Math.min(first, x.created - x.activeMs); });
      D.quizzes.forEach(function (x) { first = Math.min(first, x.created - x.durationMs); });
      D.cards.forEach(function (c) { if (c.masteredAt) first = Math.min(first, c.masteredAt); });
      start = isFinite(first) ? dayStart(first) : end - 7 * 86400000;
    }
    var days = Math.max(1, Math.round((end - start) / 86400000)), size = days <= 31 ? 1 : days <= 180 ? 7 : 30;
    var b = [];
    for (var s = start; s < end; s += size * 86400000) b.push([s, Math.min(end, s + size * 86400000)]);
    return { b: b, size: size, start: start, end: end };
  }
  function chart(vals, labels, unit, color) {
    var mx = Math.max.apply(null, vals.concat([1])), box = h("div");
    var ch = h("div", { class: "st-chart" });
    vals.forEach(function (x, i) { var d = h("div", { title: labels[i] + ": " + x + unit }); d.style.height = Math.round((x / mx) * 100) + "%"; if (color) d.style.background = color; if (!x) d.style.opacity = ".25"; ch.appendChild(d); });
    box.appendChild(ch);
    box.appendChild(h("div", { class: "st-axis" }, [h("span", { text: labels[0] }), h("span", { text: "max " + (Math.round(mx * 10) / 10) + unit }), h("span", { text: labels[labels.length - 1] })]));
    return box;
  }
  function drawOverview(box, range) {
    box.innerHTML = "";
    if (!D.pomos.length && !D.fcs.length && !D.quizzes.length) { box.appendChild(h("div", { class: "st-card" }, empty("📈", "Your charts will appear after your first study session."))); return; }
    var B = bucketize(range), iv = studyIntervals();
    function lab(ms) { var d = new Date(ms); return d.getDate() + " " + MONN[d.getMonth()]; }
    var labels = B.b.map(function (x) { return lab(x[0]); });
    var mins = B.b.map(function (x) { return Math.round(unionMs(iv, x[0], x[1]) / 60000); });
    var poms = B.b.map(function (x) { return D.pomos.filter(function (p) { return p.type === "focus" && p.status === "completed" && p.completedAt >= x[0] && p.completedAt < x[1]; }).length; });
    var mast = B.b.map(function (x) { return D.cards.filter(function (c) { return c.masteredAt && c.masteredAt >= x[0] && c.masteredAt < x[1]; }).length; });
    var per = B.size === 1 ? "per day" : B.size === 7 ? "per week" : "per month";
    function card2(title, body) { return h("div", { class: "st-card" }, [h("h2", { text: title }), body]); }
    box.appendChild(card2("Study time (min " + per + ")", chart(mins, labels, "m")));
    box.appendChild(card2("Pomodoro sessions (" + per + ")", chart(poms, labels, "", "var(--pink)")));
    var qs = D.quizzes.filter(function (q) { return q.created >= B.start; }).sort(function (a, b) { return a.created - b.created; });
    if (qs.length) {
      box.appendChild(card2("Quiz scores over time (%)", chart(qs.map(function (q) { return q.score; }), qs.map(function (q) { return lab(q.created); }), "%", "var(--sky)")));
    } else box.appendChild(card2("Quiz scores over time (%)", h("p", { class: "st-sub", text: "No quizzes in this range." })));
    box.appendChild(card2("Flashcards mastered (" + per + ")", chart(mast, labels, "", "var(--mint)")));
  }

  // ===================== Mulai =====================
  setInterval(function () {
    var done = tmTick();
    if (cardEl) { var t = D.timer; if (done || (t && (t.state === "running"))) refreshCard(); }
    if (!isOpen) return;
    var cv = curView();
    if (done) { render(true); return; }
    updMini();
    if (cv.v === "pomo" && cv.draw && D.timer.state === "running") cv.draw();
  }, 500);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && tmTick()) { if (isOpen) render(true); } });

  function init() {
    if (tmTick()) { /* sesi yang selesai saat aplikasi tertutup sudah dicatat */ }
    mountCard();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  window.BloomStudy = {
    open: openStudy, close: closeStudy, data: function () { return D; },
    _t: { applyRating: applyRating, unionMs: unionMs, pickCards: pickCards, buildQuestion: buildQuestion, parseBulk: parseBulk }
  };
})();
