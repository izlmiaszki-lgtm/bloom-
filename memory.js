/* Bloom Memory v5: jurnal foto (Monthly / Yearly) + Notes lama.
   Dimuat SETELAH notes.js. Data: localStorage "bloom_memories" (ikut backup.js otomatis).
   v4: saat tanggal diketuk, kenangan tampil sebagai buku scrapbook (spread 2 halaman). */
(function () {
  var my = document.getElementById("page-myself");
  if (!my || document.getElementById("mm-entry")) return;
  var c = document.createElement("section");
  c.className = "card c-pink"; c.id = "mm-entry";
  var h = document.createElement("h2"); h.textContent = "Memory 📸";
  var p = document.createElement("p"); p.id = "mm-entry-note"; p.className = "empty";
  p.style.color = "var(--on)"; p.style.marginBottom = "8px"; p.textContent = "Photos and the stories behind them. (memory.js v5)";
  var b = document.createElement("button"); b.className = "btn-main"; b.textContent = "Open Memory";
  b.addEventListener("click", function () {
    if (typeof showPage === "function") showPage("memory");
    if (window.bloomMemoryTab) window.bloomMemoryTab("month");
  });
  c.appendChild(h); c.appendChild(p); c.appendChild(b); my.appendChild(c);
})();

try {
(function () {
  var KEY = "bloom_memories";
  var page = document.getElementById("page-memory");
  if (!page) return;
  var HUES = ["--sky", "--pink", "--mint", "--peach", "--yellow", "--sky", "--pink", "--mint", "--peach", "--yellow", "--sky", "--pink"];
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function $(s, r) { return (r || document).querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var MAXP = 8;
  function getMem() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      if (!Array.isArray(v)) return [];
      return v.filter(function (x) { return x && (x.photos && x.photos.length || x.photo); }).map(function (x) {
        x.photos = x.photos && x.photos.length ? x.photos : [x.photo];
        x.photo = x.photos[0];
        return x;
      });
    } catch (e) { return []; }
  }
  function setMem(l) {
    try {
      localStorage.setItem(KEY, JSON.stringify(l.map(function (x) { var c = {}; for (var k in x) if (k !== "photo") c[k] = x[k]; return c; })));
      return true;
    } catch (e) { alert("Penyimpanan HP penuh. Hapus beberapa kenangan atau simpan backup dulu."); return false; }
  }
  function sorted(l) {
    return l.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.created - b.created; });
  }
  function longDate(s) {
    var d = parseYmd(s);
    return DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }
  function bg(node, p) { node.style.backgroundImage = 'url("' + p + '")'; }

  // ===== Gaya =====
  var st = document.createElement("style");
  st.textContent = `
    #mem-tabs { margin-bottom: 8px; }
    .mm-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; }
    .mm-cell { position: relative; aspect-ratio: 1; padding: 0; overflow: hidden; background: none;
      border: 1.5px dashed var(--text-2); border-radius: 8px; font-family: inherit; color: var(--text); }
    .mm-void { border: none; visibility: hidden; }
    .mm-cell.today { border: 2px solid var(--primary); }
    .mm-cell.has { border: 2px solid var(--ink); }
    .mm-d { position: absolute; top: 1px; left: 2px; z-index: 1; font-size: .6rem; font-weight: 800; line-height: 1.25; color: var(--text-2); }
    .mm-cell.has .mm-d { background: var(--surface); color: var(--text); padding: 0 3px; border-radius: 5px; }
    .mm-ph { position: absolute; inset: 0; display: grid; gap: 1px; background: var(--ink); }
    .mm-n2 { grid-template-columns: 1fr 1fr; }
    .mm-n3, .mm-n4 { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
    .mm-n3 div:first-child { grid-column: 1 / 3; }
    .mm-ph div { position: relative; background-size: cover; background-position: center; }
    .mm-more { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      background: rgba(59,42,69,.6); color: #fff; font-weight: 800; font-size: .7rem; }
    .mm-year { font-family: "Fredoka", sans-serif; font-size: 1.6rem; font-weight: 700; }
    .mm-poster { position: relative; overflow: hidden; }
    .mm-poster::before, .mm-poster::after { content: ""; position: absolute; width: 96px; height: 96px; pointer-events: none; opacity: .4;
      background: radial-gradient(var(--primary) 1.3px, transparent 1.5px) 0 0 / 9px 9px; }
    .mm-poster::before { top: -8px; left: -8px; -webkit-mask: radial-gradient(circle at 25% 25%, #000, transparent 70%); mask: radial-gradient(circle at 25% 25%, #000, transparent 70%); }
    .mm-poster::after { bottom: -8px; right: -8px; -webkit-mask: radial-gradient(circle at 75% 75%, #000, transparent 70%); mask: radial-gradient(circle at 75% 75%, #000, transparent 70%); }
    .mm-mtitle { display: flex; align-items: center; gap: 6px; font-family: "Fredoka", sans-serif; font-size: 1.35rem; color: var(--primary); }
    .mm-mtitle svg { display: block; }
    .mm-ft { display: flex; justify-content: space-between; margin-top: 10px; color: var(--text-2); font-size: .8rem; font-weight: 800; }
    .mm-year { font-family: "Fredoka", sans-serif; font-size: 2.2rem; font-weight: 700; color: var(--primary); line-height: 1; }
    .mm-cnt { text-align: center; margin: -2px 0 10px; }
    .mm-yg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px 10px; }
    .mm-mb { position: relative; }
    .mm-mn { font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 1.1rem; line-height: 1.1; margin-bottom: 2px; }
    .mm-mn.now { color: var(--high); }
    .mm-bx { position: relative; aspect-ratio: 2 / 3; }
    .mm-pol { position: absolute; padding: 3px 3px 9px; background: var(--surface); border: 2px solid var(--ink); border-radius: 5px; box-shadow: 0 2px 0 var(--ink); }
    .mm-pi { aspect-ratio: 1; background-size: cover; background-position: center; border-radius: 2px; pointer-events: none; }
    .mm-gh { position: absolute; left: 16%; top: 20%; width: 68%; aspect-ratio: 1 / 1.15; background: none; border: 2px dashed var(--text-2);
      border-radius: 6px; color: var(--text-2); font-family: "Fredoka", sans-serif; font-size: 1.3rem; transform: rotate(-3deg); }
    .mm-st { position: absolute; z-index: 9; pointer-events: none; line-height: 0; }
    .mm-badge { position: absolute; right: 0; bottom: -2px; z-index: 8; padding: 0 7px; border: 2px solid var(--ink); border-radius: 999px;
      background: var(--peach); color: var(--on); font-family: "Fredoka", sans-serif; font-weight: 700; font-size: .7rem; box-shadow: 0 2px 0 var(--ink); }
    .mm-fab { position: fixed; right: 16px; bottom: 74px; z-index: 5; width: 48px; height: 48px; border-radius: 50%;
      border: 2.5px solid var(--ink); background: var(--peach); color: var(--on); font-size: 1.7rem; line-height: 1; box-shadow: 0 3px 0 var(--ink); }
    .mm-big { border: 2.5px solid var(--ink); border-radius: 14px; overflow: hidden; background: var(--light-sage); box-shadow: 0 3px 0 var(--ink); }
    .mm-big img { display: block; width: 100%; max-height: 46vh; object-fit: contain; }
    .mm-big.sm img { max-height: 28vh; }
    .mm-nav { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; font-weight: 800; font-size: .85rem; }
    .mm-dt { color: var(--text-2); font-size: .8rem; font-weight: 800; margin: 2px 0 6px; }
    .mm-ds { white-space: pre-wrap; word-break: break-word; margin: 0; }
    textarea.capture { min-height: 100px; resize: vertical; }
    .mm-del { display: block; margin: 12px auto 0; color: var(--high); }
    .mm-pick { display: block; margin-top: 10px; }
    .mm-cnt2 { position: absolute; right: 2px; bottom: 2px; padding: 0 4px; border: 1.5px solid var(--ink); border-radius: 999px;
      background: var(--peach); color: var(--on); font-size: .55rem; font-weight: 800; line-height: 1.45; }
    .mm-snap { display: flex; gap: 12px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
    .mm-snap::-webkit-scrollbar { display: none; }
    .mm-slide { flex: 0 0 100%; min-width: 0; scroll-snap-align: center; }
    .mm-th { display: flex; gap: 8px; overflow-x: auto; margin-top: 8px; padding: 2px 2px 4px; }
    .mm-thb { flex: none; width: 52px; height: 52px; padding: 0; border: 2.5px solid var(--ink); border-radius: 10px;
      background-size: cover; background-position: center; }
    .mm-thb.on { box-shadow: 0 0 0 3px var(--primary); }
    .mm-strip { padding-top: 10px; margin-top: 0; }
    .mm-strip .mm-thb { width: 74px; height: 74px; }
    .mm-sw { position: relative; flex: none; }
    .mm-rm { position: absolute; top: -7px; right: -7px; width: 22px; height: 22px; padding: 0; border: 2px solid var(--ink);
      border-radius: 50%; background: var(--high); color: #fff; font-size: .62rem; line-height: 1; }
    .mm-add { display: flex; align-items: center; justify-content: center; background: var(--light-sage); border-style: dashed;
      color: var(--primary); font-family: "Fredoka", sans-serif; font-size: 1.8rem; }
    .mm-cam { position: fixed; inset: 0; z-index: 30; background: #120d1a; }
    .mm-vid { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; background: #120d1a; }
    .mm-flash { position: absolute; inset: 0; background: #fff; opacity: 0; pointer-events: none; transition: opacity .12s; }
    .mm-flash.on { opacity: .85; }
    .mm-cb { width: 46px; height: 46px; padding: 0; border: 2.5px solid var(--ink); border-radius: 50%; background: var(--surface);
      color: var(--text); font-size: 1.2rem; box-shadow: 0 2px 0 var(--ink); }
    .mm-cb.top { position: absolute; z-index: 2; top: calc(env(safe-area-inset-top, 0px) + 12px); }
    .mm-cb.l { left: 14px; } .mm-cb.r { right: 14px; }
    .mm-hint { position: absolute; left: 14px; right: 14px; bottom: 132px; z-index: 2; margin: 0; text-align: center; color: #fff;
      font-weight: 800; font-size: .85rem; text-shadow: 0 1px 4px rgba(0,0,0,.8); }
    .mm-bar { position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between;
      padding: 16px 18px calc(env(safe-area-inset-bottom, 0px) + 24px); background: linear-gradient(transparent, rgba(18,13,26,.7)); }
    .mm-sl { width: 100px; display: flex; } .mm-sr { justify-content: flex-end; }
    .mm-sh { width: 76px; height: 76px; padding: 0; border: 5px solid var(--surface); border-radius: 50%; background: var(--peach);
      box-shadow: 0 0 0 3px var(--ink), 0 3px 0 3px var(--ink); }
    .mm-sh:active { transform: scale(.93); }
    .mm-next { width: auto; min-width: 96px; padding: 9px 12px; font-size: .9rem; }

    /* ===== Buku scrapbook (viewer) ===== */
    .sheet.mm-vs { background: #3f4569 !important; color: #fff; }
    .mm-vs .linkbtn { color: #fff; }
    .mm-vs .mm-snap { padding: 8px 0 14px; }
    .mm-vs .mm-slide { padding: 0 2px; box-sizing: border-box; }
    .mm-book { display: flex; border: 2.5px solid var(--ink); border-radius: 10px; background: #fffef9; overflow: hidden;
      box-shadow: 3px 0 0 #e8895a, 0 5px 0 var(--ink), 0 14px 18px rgba(0,0,0,.35); animation: mmOpen .5s ease both; }
    @keyframes mmOpen { from { transform: perspective(700px) rotateY(-40deg) scale(.85); opacity: 0; }
      to { transform: none; opacity: 1; } }
    .mm-pg { position: relative; width: 50%; aspect-ratio: 1 / 1.45; overflow: hidden; background-color: #fff; }
    .mm-pg.l { border-radius: 8px 0 0 8px; }
    .mm-pg.r { border-radius: 0 8px 8px 0; }
    .mm-pg::after { content: ""; position: absolute; top: 0; bottom: 0; width: 16%; pointer-events: none; z-index: 40; }
    .mm-pg.l::after { right: 0; background: linear-gradient(to left, rgba(59,42,69,.28), transparent); }
    .mm-pg.r::after { left: 0; background: linear-gradient(to right, rgba(59,42,69,.28), transparent); }
    .mm-t0 { background-image: linear-gradient(rgba(226,60,70,.5) 50%, transparent 50%), linear-gradient(90deg, rgba(226,60,70,.5) 50%, transparent 50%); background-size: 24px 24px; }
    .mm-t1 { background-image: linear-gradient(rgba(60,85,160,.5) 50%, transparent 50%), linear-gradient(90deg, rgba(60,85,160,.5) 50%, transparent 50%); background-size: 24px 24px; }
    .mm-t2 { background-color: #fffef9; background-image: linear-gradient(rgba(120,200,170,.45) 1px, transparent 1px), linear-gradient(90deg, rgba(120,200,170,.45) 1px, transparent 1px); background-size: 12px 12px; }
    .mm-t3 { background-color: #fff3f8; background-image: radial-gradient(#f2a0c4 2px, transparent 2.6px); background-size: 16px 16px; }
    .mm-t4 { background-color: #f7f2ff; background-image: linear-gradient(rgba(170,140,220,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(170,140,220,.4) 1px, transparent 1px); background-size: 14px 14px; }

    .mm-fr { position: absolute; margin: 0; min-height: 0; border: 0; font: inherit; cursor: pointer; }
    .mm-fp { position: relative; overflow: hidden; pointer-events: none; }
    .mm-fi { position: absolute; inset: 0; background-size: cover; background-position: center; pointer-events: none; }
    .mm-fr.pink { padding: 11px 4px 4px; background: #efc9f4; border: 1.5px solid #b57ccb; border-radius: 4px; box-shadow: 0 3px 0 rgba(59,42,69,.3); }
    .mm-fr.pink::before { content: ""; position: absolute; top: 3px; left: 5px; width: 24px; height: 5px;
      background: radial-gradient(circle, #a95fc0 1.7px, transparent 2.1px) 0 0 / 8px 5px; }
    .mm-fr.pol { padding: 4px 4px 16px; background: #fff; box-shadow: 0 3px 7px rgba(0,0,0,.35); }
    .mm-fr.cut { padding: 4px; background: #fff; border-radius: 16px; box-shadow: 0 3px 7px rgba(0,0,0,.35); }
    .mm-fr.cut .mm-fp { border-radius: 12px; }
    .mm-fr.film { padding: 4px 10px; background: #2a1d17; border-radius: 3px; box-shadow: 0 3px 7px rgba(0,0,0,.4); }
    .mm-fr.film::before, .mm-fr.film::after { content: ""; position: absolute; top: 3px; bottom: 3px; width: 5px; border-radius: 1px;
      background: repeating-linear-gradient(to bottom, #f3e9dc 0 4px, transparent 4px 9px); }
    .mm-fr.film::before { left: 2.5px; } .mm-fr.film::after { right: 2.5px; }
    .mm-fr.booth { padding: 13px 3px 3px; background: #ececec; border: 1.5px solid #a8a8a8; border-radius: 6px; box-shadow: 0 3px 7px rgba(0,0,0,.35); }
    .mm-fr.booth::before { content: ""; position: absolute; top: 4px; left: 6px; width: 26px; height: 6px;
      background: radial-gradient(circle, #ff5f57 2.3px, transparent 2.7px) 0 0 / 9px 6px; }
    .mm-fr.oval { padding: 4px; background: linear-gradient(135deg, #f3f3f3, #b9b9c4); border-radius: 50%; box-shadow: 0 3px 6px rgba(0,0,0,.35); }
    .mm-fr.oval .mm-fp { border-radius: 50%; }

    .mm-tp { position: absolute; width: 46px; height: 15px; opacity: .88; z-index: 11; pointer-events: none; box-shadow: 0 1px 2px rgba(0,0,0,.15); }
    .mm-tp.a { background: repeating-linear-gradient(45deg, #f7b6cf 0 5px, #fde3ee 5px 10px); }
    .mm-tp.b { background: repeating-linear-gradient(45deg, #a8dccb 0 5px, #e1f5ee 5px 10px); }
    .mm-tp.c { background: repeating-linear-gradient(45deg, #ffd98a 0 5px, #fff0c9 5px 10px); }
    .mm-tp.d { background: repeating-linear-gradient(90deg, #9dc3ee 0 4px, #d8e8fa 4px 8px); }
    .mm-pill { position: absolute; z-index: 13; padding: 2px 8px; background: #111; color: #fff; border-radius: 9px;
      font-size: .62rem; font-weight: 800; white-space: nowrap; box-shadow: 0 2px 4px rgba(0,0,0,.3); }
    .mm-script { position: absolute; z-index: 13; color: #fff; font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 1.5rem; line-height: 1;
      text-shadow: -1px -1px 0 var(--ink), 1px -1px 0 var(--ink), -1px 1px 0 var(--ink), 1px 1px 0 var(--ink), 0 3px 0 rgba(0,0,0,.25); }
    .mm-note { position: absolute; left: 4%; right: 4%; top: 66%; bottom: 3%; z-index: 14; padding: 12px 9px 6px; color: #3b2a45;
      background: repeating-linear-gradient(#fffdf3 0 15px, #cfe3f5 15px 16px); border: 1.5px solid rgba(59,42,69,.55);
      box-shadow: 0 4px 8px rgba(0,0,0,.35); transform: rotate(-1deg); }
    .mm-note::before { content: ""; position: absolute; top: -7px; left: 35%; width: 30%; height: 12px; opacity: .9; transform: rotate(2deg);
      background: repeating-linear-gradient(45deg, #f7b6cf 0 5px, #fde3ee 5px 10px); }
    .mm-nt { height: 100%; overflow-y: auto; }
    .mm-tag { display: inline-block; padding: 0 6px; margin-bottom: 1px; font-size: .55rem; font-weight: 800; line-height: 15px;
      background: rgba(255,200,160,.9); transform: rotate(-2deg); }
    .mm-tt { margin: 0; font-family: "Fredoka", sans-serif; font-size: .9rem; line-height: 16px; color: var(--primary); }
    .mm-ds2 { margin: 0; font-size: .64rem; line-height: 16px; white-space: pre-wrap; word-break: break-word; }
  `;
  document.head.appendChild(st);

  // ===== Bungkus isi Notes lama (notes.js) ke dalam tab =====
  var h1 = page.querySelector("h1");
  var notesPane = el("div"); notesPane.id = "mem-notes";
  Array.prototype.slice.call(page.children).forEach(function (k) { if (k !== h1) notesPane.appendChild(k); });

  var tabs = el("div", "chips"); tabs.id = "mem-tabs";
  var pm = el("div"), py = el("div");
  var fab = el("button", "mm-fab", "+"); fab.setAttribute("aria-label", "Add memory");
  page.appendChild(el("p", "subtitle", "Photos and the stories behind them."));
  page.appendChild(tabs); page.appendChild(pm); page.appendChild(py); page.appendChild(notesPane); page.appendChild(fab);

  var tab = "month";
  var t0 = new Date();
  var vm = { y: t0.getFullYear(), m: t0.getMonth() };
  var vy = t0.getFullYear();
  var tabBtns = {};
  [["month", "Monthly"], ["year", "Yearly"], ["notes", "Notes"]].forEach(function (t) {
    var b = el("button", "chip", t[1]);
    b.addEventListener("click", function () { setTab(t[0]); });
    tabs.appendChild(b); tabBtns[t[0]] = b;
  });
  function setTab(t) {
    tab = t;
    if (t === "year") vy = vm.y;
    Object.keys(tabBtns).forEach(function (k) { tabBtns[k].classList.toggle("active", k === t); });
    pm.hidden = t !== "month"; py.hidden = t !== "year"; notesPane.hidden = t !== "notes"; fab.hidden = t === "notes";
    render();
  }
  function render() { if (tab === "month") renderMonth(); else if (tab === "year") renderYear(); }
  function head(title, cls, prev, next) {
    var h = el("div", "cal-head");
    var p = el("button", "cal-nav", "‹"), n = el("button", "cal-nav", "›");
    p.setAttribute("aria-label", "Previous"); n.setAttribute("aria-label", "Next");
    p.addEventListener("click", prev); n.addEventListener("click", next);
    h.appendChild(p); h.appendChild(typeof title === "string" ? el("b", cls, title) : title); h.appendChild(n);
    return h;
  }

  // ===== Stiker kecil (warna dari variabel Bloom) =====
  var SVG = {
    star: '<path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.1 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" fill="var(--yellow)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>',
    flower: '<g fill="var(--pink)" stroke="var(--ink)" stroke-width="1.4"><circle cx="12" cy="6.5" r="4.2"/><circle cx="17.2" cy="10.3" r="4.2"/><circle cx="15.2" cy="16.4" r="4.2"/><circle cx="8.8" cy="16.4" r="4.2"/><circle cx="6.8" cy="10.3" r="4.2"/></g><circle cx="12" cy="12" r="3.2" fill="var(--yellow)" stroke="var(--ink)" stroke-width="1.4"/>',
    sparkle: '<path d="M12 2c.8 5 2.2 8.2 10 10-7.8 1.8-9.2 5-10 10-.8-5-2.2-8.2-10-10 7.8-1.8 9.2-5 10-10z" fill="var(--mint)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>',
    pin: '<path d="M12 14v8" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="9" r="6" fill="var(--high)" stroke="var(--ink)" stroke-width="1.8"/>',
    bow: '<path d="M12 12L3 6.5v11L12 12zM12 12l9-5.5v11L12 12z" fill="var(--pink)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 12l-3 8M12 12l3 8" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="12" r="2.4" fill="var(--pink)" stroke="var(--ink)" stroke-width="1.5"/>',
    spark2: '<path d="M12 2c.8 5 2.2 8.2 10 10-7.8 1.8-9.2 5-10 10-.8-5-2.2-8.2-10-10 7.8-1.8 9.2-5 10-10z" fill="var(--high)" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/>',
    heart: '<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 018-3 4.6 4.6 0 018 3c0 5.8-8 11-8 11z" fill="var(--high)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>',
    sparkle4: '<path d="M12 1c.6 6.5 2.5 9.4 11 11-8.5 1.6-10.4 4.5-11 11-.6-6.5-2.5-9.4-11-11 8.5-1.6 10.4-4.5 11-11z" fill="#fff" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>',
    cherry: '<path d="M7 15c1-6 4-10 9-12M17 16c-.5-6-1-9-1-13" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="round"/><circle cx="7" cy="17" r="4.2" fill="var(--high)" stroke="var(--ink)" stroke-width="1.5"/><circle cx="17" cy="18" r="4.2" fill="var(--high)" stroke="var(--ink)" stroke-width="1.5"/>',
    squiggle: '<path d="M2 12c2-6 4-6 5 0s3 6 5 0 3-6 5 0 3 6 5 0" fill="none" stroke="var(--ink)" stroke-width="4.4" stroke-linecap="round"/><path d="M2 12c2-6 4-6 5 0s3 6 5 0 3-6 5 0 3 6 5 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
    arrow: '<path d="M3 18c6-1 11-5 15-12M18 6l-5 1M18 6l1 5" fill="none" stroke="var(--ink)" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M3 18c6-1 11-5 15-12M18 6l-5 1M18 6l1 5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    clip: '<path d="M9 7v9a3 3 0 006 0V6a5 5 0 00-10 0v11a7 7 0 0014 0V8" fill="none" stroke="#8b92a8" stroke-width="1.9" stroke-linecap="round"/>'
  };
  var KINDS = ["star", "flower", "sparkle", "pin"];
  var SPOS = ["top:-6px;right:0", "bottom:-2px;left:-4px", "top:26%;right:-6px", "bottom:8%;right:-4px"];
  function svg(kind, n) { return '<svg viewBox="0 0 24 24" width="' + n + '" height="' + n + '" aria-hidden="true">' + SVG[kind] + "</svg>"; }
  function sticker(kind, pos, rot, n) {
    var s = el("span", "mm-st"); s.innerHTML = svg(kind, n);
    s.style.cssText = pos + ";transform:rotate(" + rot + "deg)";
    return s;
  }

  // ===== Monthly =====
  function renderMonth() {
    var y = vm.y, m = vm.m, map = {};
    sorted(getMem()).forEach(function (x) { (map[x.date] = map[x.date] || []).push(x); });
    pm.innerHTML = "";
    var card = el("section", "card mm-poster");
    var tt = el("b", "mm-mtitle");
    tt.innerHTML = svg("star", 16) + "<span>" + MONTHS[m] + "</span>" + svg("star", 16);
    card.appendChild(head(tt, "", function () { shiftM(-1); }, function () { shiftM(1); }));
    var wk = el("div", "cal-week");
    WD.forEach(function (d) { wk.appendChild(el("span", "", d)); });
    card.appendChild(wk);
    var grid = el("div", "mm-grid");
    var off = new Date(y, m, 1).getDay(), total = new Date(y, m + 1, 0).getDate(), today = ymd(new Date());
    for (var i = 0; i < off; i++) grid.appendChild(el("div", "mm-cell mm-void"));
    for (var d = 1; d <= total; d++) (function (d) {
      var ds = y + "-" + pad(m + 1) + "-" + pad(d), list = map[ds];
      var c = el("button", "mm-cell" + (list ? " has" : "") + (ds === today ? " today" : ""));
      c.setAttribute("aria-label", list ? "Open memories " + ds : "Add memory " + ds);
      if (list) {
        var box = el("div", "mm-ph mm-n1"), t = el("div"), tot = 0;
        bg(t, list[0].photo); box.appendChild(t);
        list.forEach(function (x) { tot += x.photos.length; });
        if (tot > 1) t.appendChild(el("span", "mm-cnt2", "+" + (tot - 1)));
        c.appendChild(box);
      }
      c.appendChild(el("span", "mm-d", d));
      c.addEventListener("click", function () { if (list) openViewer(list, 0); else openAdd(ds); });
      grid.appendChild(c);
    })(d);
    card.appendChild(grid);
    var cm = 0, pre = y + "-" + pad(m + 1);
    Object.keys(map).forEach(function (k) { if (k.indexOf(pre) === 0) cm += map[k].length; });
    var ft = el("div", "mm-ft");
    ft.appendChild(el("span", "", "[ " + y + " ]")); ft.appendChild(el("span", "", cm + (cm === 1 ? " memory" : " memories")));
    card.appendChild(ft);
    pm.appendChild(card);
  }
  function shiftM(n) {
    vm.m += n;
    if (vm.m < 0) { vm.m = 11; vm.y--; }
    if (vm.m > 11) { vm.m = 0; vm.y++; }
    renderMonth();
  }

  // ===== Yearly =====
  function defDate(y, mo) {
    var n = new Date();
    return n.getFullYear() === y && n.getMonth() === mo ? ymd(n) : y + "-" + pad(mo + 1) + "-01";
  }
  var SLOTS = {
    1: [[16, 20, 68]],
    2: [[2, 6, 56], [40, 50, 56]],
    3: [[2, 2, 54], [44, 30, 52], [8, 58, 52]],
    4: [[0, 0, 52], [46, 12, 50], [4, 52, 50], [44, 62, 50]]
  };
  function renderYear() {
    py.innerHTML = "";
    var by = {}, cnt = 0, nd = new Date();
    sorted(getMem()).forEach(function (x) {
      if (x.date.slice(0, 4) === String(vy)) { var k = +x.date.slice(5, 7) - 1; (by[k] = by[k] || []).push(x); cnt++; }
    });
    var card = el("section", "card mm-poster");
    card.appendChild(head(String(vy), "mm-year", function () { vy--; renderYear(); }, function () { vy++; renderYear(); }));
    card.appendChild(el("p", "small mm-cnt", cnt + (cnt === 1 ? " memory" : " memories") + " this year"));
    var g = el("div", "mm-yg");
    for (var mo = 0; mo < 12; mo++) (function (mo) {
      var list = by[mo] || [], b = el("div", "mm-mb");
      var nm = el("div", "mm-mn", MONTHS[mo].slice(0, 3));
      if (vy === nd.getFullYear() && mo === nd.getMonth()) nm.classList.add("now");
      b.appendChild(nm);
      var bx = el("div", "mm-bx");
      if (!list.length) {
        var gh = el("button", "mm-gh", "+"); gh.setAttribute("aria-label", "Add memory in " + MONTHS[mo]);
        gh.addEventListener("click", function () { openAdd(defDate(vy, mo)); });
        bx.appendChild(gh);
      } else {
        var n = Math.min(list.length, 4), sl = SLOTS[n];
        list.slice(0, n).forEach(function (p, i) {
          var h = (p.id % 97 + i * 11) % 97, t = el("button", "mm-pol"), pi = el("div", "mm-pi");
          t.style.cssText = "left:" + sl[i][0] + "%;top:" + sl[i][1] + "%;width:" + sl[i][2] + "%;transform:rotate(" + ((h % 13) - 6) + "deg);z-index:" + (i + 1);
          bg(pi, p.photo); t.appendChild(pi);
          t.setAttribute("aria-label", p.title || "Memory");
          t.addEventListener("click", function () { openViewer(list, i); });
          bx.appendChild(t);
        });
        if (list.length > 4) {
          var bd = el("button", "mm-badge", "+" + (list.length - 4));
          bd.addEventListener("click", function () { vm = { y: vy, m: mo }; setTab("month"); });
          bx.appendChild(bd);
        }
      }
      bx.appendChild(sticker(KINDS[mo % 4], SPOS[(mo * 3) % 4], (mo * 37 % 50) - 25, 18));
      b.appendChild(bx); g.appendChild(b);
    })(mo);
    card.appendChild(g);
    py.appendChild(card);
  }

  // ===== Overlay, viewer, kamera, form =====
  function overlay() {
    var o = el("div", "overlay"); o.hidden = true;
    var s = el("div", "sheet"); o.appendChild(s);
    o.addEventListener("click", function (e) { if (e.target === o) o.hidden = true; });
    document.body.appendChild(o);
    return { o: o, s: s };
  }
  var V = overlay(), F = overlay(), Z = overlay(), draft = null;

  // ----- Zoom satu foto (ketuk foto di buku) -----
  function zoom(src) {
    var s = Z.s; s.innerHTML = "";
    var big = el("div", "mm-big"), img = el("img"); img.src = src; big.appendChild(img); s.appendChild(big);
    var cl = el("button", "linkbtn mm-pick", "Close");
    cl.addEventListener("click", function () { Z.o.hidden = true; });
    s.appendChild(cl); Z.o.hidden = false;
  }

  // ----- Buku scrapbook v5: halaman penuh, foto bertumpuk, stiker, tape, label -----
  // slot: [left %, top %, lebar %, rotasi, rasio lebar/tinggi]
  var BSL = {
    1: [[4, 3, 92, -1.5, 0.8]],
    2: [[3, 2, 72, -3, 0.95], [26, 46, 70, 3, 0.95]],
    3: [[2, 2, 62, -3, 1], [40, 26, 58, 3, 1], [5, 54, 56, 2, 1]],
    4: [[2, 2, 58, -3, 1], [42, 16, 56, 3, 1], [3, 44, 54, 2, 1], [44, 60, 54, -2, 1]]
  };
  var RSL = {
    1: [[5, 2, 90, 2, 1]],
    2: [[3, 2, 66, -3, 1], [32, 26, 64, 3, 1]],
    3: [[2, 2, 58, -3, 1], [42, 6, 56, 3, 1], [18, 30, 58, 2, 1]],
    4: [[2, 2, 52, -3, 1], [46, 4, 52, 3, 1], [3, 30, 50, 2, 1], [48, 34, 50, -2, 1]]
  };
  var FR = ["pink", "pol", "cut", "film", "booth", "oval"];
  var DK = ["bow", "star", "heart", "sparkle4", "flower", "cherry", "sparkle", "spark2", "clip", "squiggle", "arrow", "pin"];
  var DP = ["top:-1%;left:-2%", "top:-2%;right:-1%", "top:22%;right:-4%", "top:38%;left:-4%",
    "top:56%;right:-3%", "top:60%;left:-3%", "top:10%;left:40%", "top:44%;left:42%"];
  var CAPS = ["memories ♡", "cutiepies!", "soulmates!", "iloveyou!", "live, laugh, love :)", "oops", "best day ever", "our little life"];

  function rnd(seed) {
    var s = (seed * 9301 + 49297) % 233280 || 1;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  function collage(page, photos, slots, seed, vary) {
    photos.forEach(function (p, i) {
      var sl = slots[i], f = el("button", "mm-fr " + FR[(seed + i) % FR.length]), pi = el("div", "mm-fp"), inn = el("div", "mm-fi");
      f.style.cssText = "left:" + sl[0] + "%;top:" + sl[1] + "%;width:" + sl[2] + "%;transform:rotate(" + sl[3] + "deg);z-index:" + (i + 1);
      pi.style.aspectRatio = String(sl[4]);
      bg(inn, p);
      if (vary) {
        inn.style.transform = "scale(" + (1 + i * 0.45) + ")";
        inn.style.transformOrigin = ["50% 50%", "25% 30%", "75% 70%"][i % 3];
      }
      pi.appendChild(inn); f.appendChild(pi);
      f.setAttribute("aria-label", "Zoom photo");
      f.addEventListener("click", function () { zoom(p); });
      page.appendChild(f);
    });
  }

  function decorate(pg, seed, count) {
    var r = rnd(seed + 11), i;
    for (i = 0; i < count; i++) {
      var kind = DK[Math.floor(r() * DK.length)], pos = DP[(i + Math.floor(r() * 3)) % DP.length], sz = 22 + Math.floor(r() * 20);
      if (kind === "squiggle" || kind === "arrow") sz += 14;
      pg.appendChild(sticker(kind, pos, Math.floor(r() * 50) - 25, sz));
    }
    var tp = ["a", "b", "c", "d"];
    for (i = 0; i < 3; i++) {
      var t = el("span", "mm-tp " + tp[Math.floor(r() * 4)]);
      t.style.cssText = "top:" + (6 + Math.floor(r() * 80)) + "%;left:" + Math.floor(r() * 70) + "%;transform:rotate(" + (Math.floor(r() * 80) - 40) + "deg)";
      pg.appendChild(t);
    }
  }

  function bookEl(m) {
    var ph = m.photos, n = ph.length, a = Math.ceil(n / 2), r = n - a, seed = m.id % 9973;
    var bk = el("div", "mm-book");
    var L = el("div", "mm-pg l mm-t" + (seed % 5)), R = el("div", "mm-pg r mm-t" + ((seed + 2) % 5));
    collage(L, ph.slice(0, a), BSL[a], seed);
    if (r) collage(R, ph.slice(a), RSL[r], seed + a + 3);
    else collage(R, [ph[0], ph[0], ph[0]], RSL[3], seed + 3, true);
    decorate(L, seed, 6); decorate(R, seed + 5, 6);

    var p1 = el("span", "mm-pill", CAPS[seed % CAPS.length]);
    p1.style.cssText = "top:" + (40 + seed % 20) + "%;left:6%;transform:rotate(-4deg)"; L.appendChild(p1);
    var p2 = el("span", "mm-pill", CAPS[(seed + 3) % CAPS.length]);
    p2.style.cssText = "top:58%;right:5%;transform:rotate(3deg)"; R.appendChild(p2);
    var dd = el("span", "mm-script", m.date.slice(8, 10) + "/" + m.date.slice(5, 7));
    dd.style.cssText = "bottom:5%;right:8%;transform:rotate(-6deg)"; L.appendChild(dd);

    var note = el("div", "mm-note"), nt = el("div", "mm-nt");
    nt.appendChild(el("span", "mm-tag", longDate(m.date)));
    nt.appendChild(el("h3", "mm-tt", m.title || "Untitled"));
    if (m.desc) nt.appendChild(el("p", "mm-ds2", m.desc));
    note.appendChild(nt); R.appendChild(note);
    bk.appendChild(L); bk.appendChild(R);
    return bk;
  }

  // ----- Viewer: kenangan di hari itu tampil sebagai buku, bisa digeser -----
  function openViewer(list, i) {
    var s = V.s; s.innerHTML = ""; s.classList.add("mm-vs");
    var pills = el("div", "chips"), snap = el("div", "mm-snap"), pb = [];
    list.forEach(function (m, k) {
      var p1 = el("button", "chip" + (k === i ? " active" : ""), m.title ? m.title.slice(0, 14) : String(k + 1));
      p1.addEventListener("click", function () { snap.scrollTo({ left: k * snap.clientWidth, behavior: "smooth" }); });
      pills.appendChild(p1); pb.push(p1);
      var sl = el("div", "mm-slide");
      sl.appendChild(bookEl(m));
      var ed = el("button", "btn-main", "Edit"); ed.style.marginTop = "12px";
      ed.addEventListener("click", function () {
        V.o.hidden = true;
        openForm({ mem: m, photos: m.photos.slice(), title: m.title || "", desc: m.desc || "", date: m.date });
      });
      sl.appendChild(ed); snap.appendChild(sl);
    });
    if (list.length > 1) {
      s.appendChild(pills);
      snap.addEventListener("scroll", function () {
        var k = Math.round(snap.scrollLeft / (snap.clientWidth || 1));
        pb.forEach(function (b, j) { b.classList.toggle("active", j === k); });
      });
    }
    s.appendChild(snap);
    var cl = el("button", "linkbtn mm-pick", "Close");
    cl.addEventListener("click", function () { V.o.hidden = true; });
    s.appendChild(cl);
    V.o.hidden = false;
    snap.scrollLeft = i * snap.clientWidth;
  }

  // ----- Kamera layar penuh ala Instagram -----
  var cam = el("div", "mm-cam"); cam.hidden = true;
  var vid = el("video", "mm-vid"); vid.setAttribute("playsinline", ""); vid.muted = true; vid.autoplay = true;
  var flash = el("div", "mm-flash");
  var xb = el("button", "mm-cb top l", "✕"), fl = el("button", "mm-cb top r", "⟲");
  var hint = el("p", "mm-hint"), bar = el("div", "mm-bar");
  var gb = el("button", "mm-cb", "🖼️"), sh = el("button", "mm-sh"), nx = el("button", "btn-main mm-next", "Next ›");
  xb.setAttribute("aria-label", "Close camera"); fl.setAttribute("aria-label", "Flip camera");
  gb.setAttribute("aria-label", "Gallery"); sh.setAttribute("aria-label", "Take photo");
  var sl1 = el("div", "mm-sl"), sl2 = el("div", "mm-sl mm-sr");
  sl1.appendChild(gb); sl2.appendChild(nx); bar.appendChild(sl1); bar.appendChild(sh); bar.appendChild(sl2);
  [vid, flash, xb, fl, hint, bar].forEach(function (n) { cam.appendChild(n); });
  document.body.appendChild(cam);
  var stream = null, facing = "environment";
  var galIn = el("input"); galIn.type = "file"; galIn.accept = "image/*"; galIn.multiple = true; galIn.hidden = true;
  document.body.appendChild(galIn);

  function stopCam() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } vid.srcObject = null; }
  function closeCam() { stopCam(); cam.hidden = true; }
  function updCam(msg) {
    var n = draft ? draft.photos.length : 0;
    nx.style.visibility = n ? "visible" : "hidden"; nx.textContent = "Next (" + n + ") ›";
    hint.textContent = msg || (n ? n + " / " + MAXP + " photos" : "Tap the circle to take a photo");
  }
  function startCam() {
    stopCam();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { updCam("Camera not available. Use the gallery 🖼️"); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      .then(function (st) {
        stream = st; vid.srcObject = st; vid.style.transform = facing === "user" ? "scaleX(-1)" : ""; vid.play();
      })
      .catch(function () { updCam("Camera is blocked. Allow it in browser settings, or use the gallery 🖼️"); });
  }
  function openCamera() { cam.hidden = false; updCam(); startCam(); }
  function openAdd(date) {
    draft = { mem: null, photos: [], title: "", desc: "", date: date || ymd(new Date()) };
    openCamera();
  }
  sh.addEventListener("click", function () {
    if (!stream || !vid.videoWidth) return;
    if (draft.photos.length >= MAXP) { alert("Maximum " + MAXP + " photos per memory."); return; }
    var vw = vid.videoWidth, vh = vid.videoHeight, ar = vid.clientWidth / vid.clientHeight, sw = vw, sh2 = vh;
    if (vw / vh > ar) sw = vh * ar; else sh2 = vw / ar;
    var k = Math.min(1, 720 / Math.max(sw, sh2)), c = document.createElement("canvas");
    c.width = Math.round(sw * k); c.height = Math.round(sh2 * k);
    c.getContext("2d").drawImage(vid, (vw - sw) / 2, (vh - sh2) / 2, sw, sh2, 0, 0, c.width, c.height);
    draft.photos.push(c.toDataURL("image/jpeg", 0.65));
    flash.classList.add("on"); setTimeout(function () { flash.classList.remove("on"); }, 120);
    updCam();
  });
  fl.addEventListener("click", function () { facing = facing === "user" ? "environment" : "user"; startCam(); });
  xb.addEventListener("click", function () { closeCam(); if (draft && draft.back) openForm(draft); });
  nx.addEventListener("click", function () { closeCam(); openForm(draft); });
  gb.addEventListener("click", function () { galIn.click(); });
  galIn.addEventListener("change", function () {
    var fs = Array.prototype.slice.call(galIn.files || [], 0, MAXP - draft.photos.length);
    galIn.value = "";
    (function next() {
      var f = fs.shift();
      if (!f) { if (draft.photos.length) { closeCam(); openForm(draft); } else updCam(); return; }
      shrink(f, function (d) { if (d) draft.photos.push(d); next(); });
    })();
  });
  fab.addEventListener("click", function () {
    openAdd(tab === "month" ? (vm.y === t0.getFullYear() && vm.m === t0.getMonth() ? ymd(new Date()) : defDate(vm.y, vm.m)) : defDate(vy, new Date().getMonth()));
  });

  // kecilkan foto agar muat di penyimpanan
  function shrink(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var sc = Math.min(1, 720 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.65));
      };
      img.onerror = function () { cb(null); };
      img.src = r.result;
    };
    r.onerror = function () { cb(null); };
    r.readAsDataURL(file);
  }

  // ----- Form: banyak foto + judul + cerita + tanggal -----
  function openForm(d) {
    draft = d; d.back = false;
    var s = F.s; s.innerHTML = "";
    s.appendChild(el("h2", "", d.mem ? "Edit memory" : "New memory"));
    var ti = el("input", "capture"); ti.type = "text"; ti.placeholder = "e.g. Sunday at the park"; ti.value = d.title;
    var ds = el("textarea", "capture"); ds.placeholder = "The story behind these photos..."; ds.value = d.desc;
    var dt = el("input", "capture"); dt.type = "date"; dt.value = d.date;
    var strip = el("div", "mm-th mm-strip");
    function drawStrip() {
      strip.innerHTML = "";
      d.photos.forEach(function (p, i) {
        var w = el("div", "mm-sw"), b = el("div", "mm-thb"), x = el("button", "mm-rm", "✕");
        bg(b, p); x.setAttribute("aria-label", "Remove photo");
        x.addEventListener("click", function () { d.photos.splice(i, 1); drawStrip(); });
        w.appendChild(b); w.appendChild(x); strip.appendChild(w);
      });
      if (d.photos.length < MAXP) {
        var add = el("button", "mm-thb mm-add", "+"); add.setAttribute("aria-label", "Add photo");
        add.addEventListener("click", function () {
          d.title = ti.value; d.desc = ds.value; d.date = dt.value; d.back = true;
          F.o.hidden = true; openCamera();
        });
        strip.appendChild(add);
      }
    }
    drawStrip();
    s.appendChild(el("label", "", "Photos (" + MAXP + " max)")); s.appendChild(strip);
    s.appendChild(el("label", "", "Title (optional)")); s.appendChild(ti);
    s.appendChild(el("label", "", "Story")); s.appendChild(ds);
    s.appendChild(el("label", "", "Date")); s.appendChild(dt);
    var row = el("div", "row");
    var sv = el("button", "btn-main", "Save"), cn = el("button", "btn-main btn-soft", "Cancel");
    cn.addEventListener("click", function () { F.o.hidden = true; draft = null; });
    sv.addEventListener("click", function () {
      if (!d.photos.length) { alert("Add at least one photo."); return; }
      if (!dt.value) { dt.focus(); return; }
      var all = getMem(), n = Date.now();
      if (d.mem) {
        all.forEach(function (x) {
          if (x.id === d.mem.id) { x.title = ti.value.trim(); x.desc = ds.value.trim(); x.date = dt.value; x.photos = d.photos.slice(); }
        });
      } else {
        all.push({ id: n, title: ti.value.trim(), desc: ds.value.trim(), date: dt.value, photos: d.photos.slice(), created: n });
      }
      if (!setMem(all)) return;
      F.o.hidden = true; draft = null;
      vm = { y: +dt.value.slice(0, 4), m: +dt.value.slice(5, 7) - 1 }; vy = vm.y;
      render();
    });
    row.appendChild(sv); row.appendChild(cn); s.appendChild(row);
    if (d.mem) {
      var dl = el("button", "linkbtn mm-del", "Delete memory");
      dl.addEventListener("click", function () {
        if (!confirm("Delete this memory?")) return;
        if (!setMem(getMem().filter(function (x) { return x.id !== d.mem.id; }))) return;
        F.o.hidden = true; draft = null; render();
      });
      s.appendChild(dl);
    }
    F.o.hidden = false;
  }

  // Dari Home, "Latest note" harus tetap membuka Notes
  var hn = document.getElementById("hm-note");
  if (hn) hn.addEventListener("click", function () { setTab("notes"); });
  window.bloomMemoryTab = setTab;
  setTab("month");
})();
} catch (err) {
  var ep = document.getElementById("mm-entry-note");
  if (ep) { ep.textContent = "Memory error: " + (err && err.message ? err.message : err); ep.style.fontWeight = "800"; }
}
