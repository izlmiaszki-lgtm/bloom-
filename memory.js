/* Bloom Memory v7: jurnal foto (Monthly / Yearly) + Notes lama.
   Dimuat SETELAH notes.js. Data: localStorage "bloom_memories" (ikut backup.js otomatis).
   v4: saat tanggal diketuk, kenangan tampil sebagai buku scrapbook (spread 2 halaman). */
(function () {
  var my = document.getElementById("page-myself");
  if (!my || document.getElementById("mm-entry")) return;
  var c = document.createElement("section");
  c.className = "card c-pink"; c.id = "mm-entry";
  var h = document.createElement("h2"); h.textContent = "Memory 📸";
  var p = document.createElement("p"); p.id = "mm-entry-note"; p.className = "empty";
  p.style.color = "var(--on)"; p.style.marginBottom = "8px"; p.textContent = "Photos and the stories behind them. (memory.js v7)";
  var b = document.createElement("button"); b.className = "btn-main"; b.textContent = "Open Memory";
  b.addEventListener("click", function () {
    if (window.bloomOpenMemory) window.bloomOpenMemory();
    else {
      if (typeof showPage === "function") showPage("memory");
      if (window.bloomMemoryTab) window.bloomMemoryTab("month");
    }
  });
  c.appendChild(h); c.appendChild(p); c.appendChild(b); my.appendChild(c);
})();

/* Sambungkan kartu "Memory" di halaman Myself (apa pun id-nya) ke halaman Memory */
(function () {
  // sorot tab "Myself" di menu bawah (bukan Home)
  function navMyself() {
    var tgt = null;
    Array.prototype.forEach.call(document.querySelectorAll("nav *, [class*=nav] *, [class*=tab] *"), function (n) {
      if (!tgt && n.children.length === 0 && (n.textContent || "").trim() === "Myself") tgt = n;
    });
    if (!tgt) return;
    var item = tgt.closest("button, a, li, [role=button], [data-page], [data-go]") || tgt.parentNode;
    if (!item || !item.parentNode) return;
    var sibs = Array.prototype.slice.call(item.parentNode.children), re = /active|current|selected|\bon\b|\bsel\b/;
    sibs.forEach(function (sb) {
      if (sb === item) return;
      var cls = Array.prototype.filter.call(sb.classList, function (c) { return re.test(c); });
      if (cls.length) { cls.forEach(function (c) { sb.classList.remove(c); item.classList.add(c); }); }
      if (sb.getAttribute("aria-current")) { sb.removeAttribute("aria-current"); item.setAttribute("aria-current", "page"); }
    });
  }
  window.bloomOpenMemory = function () {
    if (typeof showPage === "function") showPage("memory");
    if (window.bloomMemoryTab) window.bloomMemoryTab("month");
    navMyself(); setTimeout(navMyself, 30); setTimeout(navMyself, 200);
  };
  // tombol "← Home" di halaman Memory -> kembali ke Myself
  document.addEventListener("click", function (e) {
    var pg = document.getElementById("page-memory");
    if (!pg || !e.target || !pg.contains(e.target)) return;
    var b = e.target.closest ? e.target.closest("button, a") : null;
    if (!b || b.closest(".overlay, .mm-vw, .mm-ct")) return;
    if (/Home/.test(b.textContent || "") && (b.textContent || "").length < 14) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      if (typeof showPage === "function") showPage("myself");
    }
  }, true);
  setTimeout(function () {
    var pg = document.getElementById("page-memory");
    if (!pg) return;
    Array.prototype.forEach.call(pg.querySelectorAll("button, a"), function (b) {
      if (!b.closest(".overlay, .mm-vw, .mm-ct") && /Home/.test(b.textContent || "") && (b.textContent || "").length < 14)
        b.textContent = "← Myself";
    });
  }, 300);
  function isMemCard(n) {
    var t = (n.textContent || "").replace(/^[^A-Za-z]+/, "");
    return t.indexOf("Memory") === 0 && t.length < 400;
  }
  document.addEventListener("click", function (e) {
    var my = document.getElementById("page-myself");
    if (!my || !e.target || !my.contains(e.target)) return;
    var n = e.target;
    while (n && n !== my) {
      if (n.id === "mm-entry") return;
      if (n.nodeType === 1 && isMemCard(n)) {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        window.bloomOpenMemory();
        return;
      }
      n = n.parentNode;
    }
  }, true);
  // kartu lama buatan memory.js disembunyikan kalau sudah ada kartu Memory baru
  setTimeout(function () {
    var my = document.getElementById("page-myself"), old = document.getElementById("mm-entry");
    if (!my || !old) return;
    var found = false;
    Array.prototype.forEach.call(my.querySelectorAll("*"), function (n) {
      if (!old.contains(n) && n.children.length < 12 && isMemCard(n)) found = true;
    });
    if (found) old.style.display = "none";
  }, 600);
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

    /* ===== Buku scrapbook (viewer v6) ===== */
    .mm-vw { position: fixed; inset: 0; z-index: 40; display: flex; flex-direction: column; align-items: center; overflow-y: auto;
      padding: calc(env(safe-area-inset-top, 0px) + 10px) 10px calc(env(safe-area-inset-bottom, 0px) + 16px);
      background: var(--bg, #e6def8); color: var(--text); }
    .mm-vw[hidden], .mm-vw [hidden] { display: none !important; }
    .mm-vh { width: 100%; max-width: 560px; display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .mm-cnt3 { font-family: "Fredoka", sans-serif; font-weight: 700; color: var(--text-2); }
    .mm-stage { width: 100%; max-width: 560px; touch-action: pan-y; }
    .mm-stage.shake { animation: mmShake .35s; }
    @keyframes mmShake { 25% { transform: translateX(-7px); } 75% { transform: translateX(7px); } }
    .mm-nv { width: 100%; max-width: 560px; display: flex; align-items: center; gap: 8px; margin-top: 14px; }
    .mm-nv .btn-main { flex: 1; width: auto; margin: 0; }
    .mm-nv .mm-cb { flex: none; }
    .mm-zm { position: fixed; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; background: rgba(30,20,45,.88); }
    .mm-zm img { max-width: 94%; max-height: 88%; border: 2.5px solid var(--ink); border-radius: 12px; background: #fff; }

    .mm-book { position: relative; display: flex; border: 2.5px solid var(--ink); border-radius: 10px; background: #fffef9;
      box-shadow: 3px 0 0 #e8895a, 0 5px 0 var(--ink), 0 14px 18px rgba(0,0,0,.3); animation: mmOpen .5s ease both; }
    .mm-book.still { animation: none; }
    .mm-book.flip { perspective: 1600px; }
    @keyframes mmOpen { from { transform: perspective(700px) rotateY(-40deg) scale(.85); opacity: 0; }
      to { transform: none; opacity: 1; } }
    .mm-flipw { position: absolute; top: 0; bottom: 0; width: 50%; z-index: 50; will-change: transform;
      transform-style: preserve-3d; -webkit-transform-style: preserve-3d; transition: transform .75s cubic-bezier(.45,.05,.25,1); }
    .mm-flipw.nx { left: 50%; transform-origin: left center; }
    .mm-flipw.pv { left: 0; transform-origin: right center; }
    .mm-ff { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
    .mm-ff.bk { transform: rotateY(180deg); }
    .mm-ff .mm-pg { position: absolute; inset: 0; width: 100%; height: 100%; aspect-ratio: auto; }

    .mm-pg { position: relative; flex: 0 0 50%; width: 50%; aspect-ratio: 1 / 1.45; overflow: hidden; background-color: #fff; container-type: inline-size; }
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
    .mm-script { position: absolute; z-index: 13; color: #fff; font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 1.5rem; line-height: 1; white-space: nowrap;
      text-shadow: -1px -1px 0 var(--ink), 1px -1px 0 var(--ink), -1px 1px 0 var(--ink), 1px 1px 0 var(--ink), 0 3px 0 rgba(0,0,0,.25); }
    .mm-memo { position: absolute; z-index: 13; padding: 3px 8px; background: #fffdf3; color: #3b2a45; border: 1.5px solid rgba(59,42,69,.5);
      font-size: .62rem; font-weight: 800; white-space: nowrap; box-shadow: 0 2px 4px rgba(0,0,0,.25); }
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

    /* ===== Elemen dekorasi & mode edit ===== */
    .mm-dc { position: absolute; z-index: 15; pointer-events: none; line-height: 1; }
    .mm-dc svg { display: block; width: 100%; height: auto; }
    .mm-dc img { display: block; width: 100%; height: auto; pointer-events: none; -webkit-user-drag: none;
      filter: drop-shadow(1.5px 0 0 #fff) drop-shadow(-1.5px 0 0 #fff) drop-shadow(0 1.5px 0 #fff) drop-shadow(0 -1.5px 0 #fff) drop-shadow(0 2px 3px rgba(0,0,0,.3)); }
    .mm-ed { pointer-events: auto; touch-action: none; cursor: grab; -webkit-user-select: none; user-select: none; }
    .mm-sel { outline: 2px dashed #7a4ec8; outline-offset: 3px; }
    .mm-hd { position: absolute; right: -13px; bottom: -13px; z-index: 60; width: 26px; height: 26px; border-radius: 50%;
      background: #fff; border: 2px solid #7a4ec8; color: #7a4ec8; font-size: .8rem; line-height: 22px; text-align: center;
      pointer-events: auto; touch-action: none; cursor: nwse-resize; }
    .mm-edit .mm-note { pointer-events: none; }
    .mm-edit .mm-pg.act { outline: 3px solid rgba(122,78,200,.55); outline-offset: -3px; }

    .mm-tray { width: 100%; max-width: 560px; margin-top: 12px; }
    .mm-tip { margin: 0 0 8px; font-size: .78rem; font-weight: 700; color: var(--text-2); }
    .mm-row { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
    .mm-sstrip { display: flex; gap: 8px; overflow-x: auto; padding: 4px 2px 8px; }
    .mm-sk { flex: none; width: 46px; height: 46px; padding: 6px; border: 2.5px solid var(--ink); border-radius: 12px;
      background: var(--surface); box-shadow: 0 2px 0 var(--ink); line-height: 0; }
    .mm-pn { display: flex; gap: 8px; margin-bottom: 8px; }
    .mm-pn input { flex: 1; min-width: 0; margin: 0; }
    .mm-pn button { flex: none; width: auto; margin: 0; padding: 8px 12px; }
    .mm-done { width: 100%; }

    /* ===== v7: latar transparan, font, stiker, alat gunting ===== */
    .mm-vw { background: rgba(230,222,248,.55) !important; -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); }
    .mm-zm { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: rgba(30,20,45,.88); }
    .mm-zm[hidden], .mm-ct[hidden], .mm-cr[hidden], .mm-tl[hidden], .mm-tray[hidden] { display: none !important; }
    .mm-em { font-style: normal; line-height: 1; white-space: nowrap; filter: drop-shadow(0 2px 2px rgba(0,0,0,.25)); }
    .mm-plain { white-space: pre-wrap; line-height: 1.05; text-shadow: none; }
    .mm-bead { display: flex; flex-wrap: wrap; gap: .12em; max-width: 90cqw; }
    .mm-bd { display: inline-flex; align-items: center; justify-content: center; width: 1.5em; height: 1.5em; border-radius: 50%;
      font-size: .8em; font-weight: 800; box-shadow: inset 0 -2px 3px rgba(0,0,0,.18), 0 1.5px 2px rgba(0,0,0,.3); }
    .mm-dc.mm-pill, .mm-dc.mm-memo { white-space: nowrap; }
    .mm-tl { margin-bottom: 8px; padding: 8px; border: 2px solid var(--ink); border-radius: 12px; background: var(--surface); }
    .mm-fs { display: flex; gap: 6px; overflow-x: auto; padding: 2px 0 6px; }
    .mm-fs .chip { flex: none; }
    .mm-sw2 { flex: none; width: 28px; height: 28px; padding: 0; border: 2px solid var(--ink); border-radius: 50%; }
    .mm-sw2.on { box-shadow: 0 0 0 3px var(--primary); }
    .mm-sg { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; max-height: 190px; overflow-y: auto; margin-bottom: 8px; padding: 2px; }
    .mm-sg .mm-sk { width: 100%; height: auto; aspect-ratio: 1; padding: 3px; }
    .mm-sk img { display: block; width: 100%; height: 100%; object-fit: contain; }
    .mm-em2 { font-size: 1.5rem; line-height: 1; display: flex; align-items: center; justify-content: center; }
    .mm-imp { font-size: 1.6rem; color: var(--primary); border-style: dashed; }
    .mm-lw { position: relative; }
    .mm-lw .mm-sk { width: 100%; }
    .mm-lx { position: absolute; top: -5px; right: -5px; width: 20px; height: 20px; padding: 0; border: 2px solid var(--ink);
      border-radius: 50%; background: var(--high); color: #fff; font-size: .55rem; line-height: 1; }
    .mm-span { grid-column: 1 / -1; }
    .mm-ct { position: fixed; inset: 0; z-index: 70; display: flex; flex-direction: column; background: var(--bg, #e6def8); overflow-y: auto; }
    .mm-ctt { display: flex; align-items: center; justify-content: space-between; padding: calc(env(safe-area-inset-top, 0px) + 10px) 14px 6px; font-weight: 800; }
    .mm-cw { position: relative; flex: none; align-self: center; margin: 4px 0; touch-action: none; line-height: 0; }
    .mm-ctc { display: block; border: 2px solid var(--ink); border-radius: 8px;
      background: repeating-conic-gradient(#d9d2ea 0% 25%, #fff 0% 50%) 50% / 16px 16px; }
    .mm-cr { position: absolute; border: 2px dashed #7a4ec8; background: rgba(122,78,200,.15); pointer-events: none; }
    .mm-cc { padding: 6px 14px calc(env(safe-area-inset-bottom, 0px) + 16px); }
    .mm-cc input[type=range] { flex: 1; }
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
  var F = overlay(), draft = null;

  // ----- Buku scrapbook v7: banyak stiker, banyak font, perpustakaan stiker + alat gunting -----
  // Font Google (butuh internet saat pertama dimuat)
  if (!document.getElementById("mm-fonts")) {
    var lk = document.createElement("link"); lk.id = "mm-fonts"; lk.rel = "stylesheet";
    lk.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=Patrick+Hand&family=Pacifico&family=Permanent+Marker&family=Shadows+Into+Light&family=Sacramento&family=Gloria+Hallelujah&family=Indie+Flower&family=Dancing+Script:wght@700&family=Bangers&family=Lobster&family=Special+Elite&family=Rock+Salt&family=Reenie+Beanie&family=Gaegu:wght@700&family=Press+Start+2P&family=Playfair+Display:wght@700&display=swap";
    document.head.appendChild(lk);
  }
  var FONTS = [
    ["Fredoka", '"Fredoka", sans-serif', 700], ["Caveat", '"Caveat", cursive', 700], ["Patrick Hand", '"Patrick Hand", cursive', 400],
    ["Pacifico", '"Pacifico", cursive', 400], ["Permanent Marker", '"Permanent Marker", cursive', 400], ["Shadows Into Light", '"Shadows Into Light", cursive', 400],
    ["Sacramento", '"Sacramento", cursive', 400], ["Gloria Hallelujah", '"Gloria Hallelujah", cursive', 400], ["Indie Flower", '"Indie Flower", cursive', 400],
    ["Dancing Script", '"Dancing Script", cursive', 700], ["Bangers", '"Bangers", cursive', 400], ["Lobster", '"Lobster", cursive', 400],
    ["Special Elite", '"Special Elite", monospace', 400], ["Rock Salt", '"Rock Salt", cursive', 400], ["Reenie Beanie", '"Reenie Beanie", cursive', 400],
    ["Gaegu", '"Gaegu", cursive', 700], ["Press Start 2P", '"Press Start 2P", monospace', 400], ["Playfair Display", '"Playfair Display", serif', 700]
  ];
  var COLS = ["#ffffff", "#111111", "#ff5d8f", "#e5383b", "#ffd23f", "#7ddfb4", "#6ea8ff", "#9b6bff", "#ff9f5a", "#fffdf3"];
  var DEFC = { pill: "#111111", script: "#ffffff", memo: "#fffdf3", plain: "#111111", bead: "#ffffff" };
  var DEFF = { pill: 0, script: 1, memo: 2, plain: 3, bead: 0 };
  var TS = { pill: 6, script: 11, memo: 6.5, plain: 9, bead: 6 };
  var TSTY = ["pill", "script", "memo", "plain", "bead"];
  function ink(c) {
    var n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#1b1220" : "#ffffff";
  }

  // Stiker emoji (ratusan)
  var EMO = {
    Cute: "🎀 🌸 🌷 🌹 🌺 🌼 🍒 🍓 🍑 🍰 🧁 🍭 🍩 🍪 🍬 ☁️ 🌈 ⭐ 🌟 ✨ 💖 💗 💕 💞 💌 🧸 🐰 🐻 🐱 🐶 🐣 🦋 🐝 🐞 🐚 🌙 ☀️ 🪩 🫧 🩷 🤍 💝 🎠 🪽 🧿 🪞 🍡 🍧 🫐 🍇 🌻".split(" "),
    Photo: "📷 📸 🎞️ 📼 💿 📀 🎧 🎵 🎶 🎤 📱 ☎️ 📞 💻 🖥️ ⌚ 🔦 💡 🕰️ 📻 📺 🎬 🎟️ 🎫 📮 ✉️ 📌 📍 📎 🖇️ ✂️ 📏 🖍️ 🖊️ 🖋️ 📝 📖 📚 🔖 🗂️ 📅 🗓️ 🔑 🗝️ 🪪 🧷 🪡 🧵 🪢".split(" "),
    Travel: "✈️ 🗺️ 🧳 🏖️ 🏝️ 🌴 🚲 🛵 🚌 🚃 🚇 🚗 ⛵ 🛶 🏠 🏡 🏰 ⛪ 🎡 🎢 🗼 🗽 🌉 🌅 🌄 🏔️ ⛰️ 🏕️ ⛺ 🔭 🧭 🌍 🌏 🧊 🛍️ 🎒 👒 🕶️ 🩴 🚀 🛸 🚁".split(" "),
    Food: "☕ 🧋 🍵 🥐 🍞 🥞 🧇 🍳 🥗 🍕 🍔 🍟 🌮 🍣 🍜 🍙 🍱 🍦 🍨 🍫 🍎 🍊 🍋 🍉 🍇 🍍 🥝 🥑 🍅 🥕 🌽 🍄 🥂 🍷 🍹 🍸 🍾 🎂 🥧 🍯 🥨 🧀 🍿 🥤 🧃 🍘 🍢".split(" "),
    Nature: "🌻 🌿 🍀 🍁 🍂 🍃 🌲 🌳 🌵 🌾 🪻 🪷 🌊 🔥 ❄️ ⛄ 🌪️ ⚡ 🌋 🌛 🌜 🌠 🌌 🪐 🦢 🦊 🐼 🐨 🐸 🦄 🐠 🐬 🐢 🦩 🦜 🕊️ 🐾 🐇 🦔 🐿️ 🦭 🐙 🦀 🐳".split(" "),
    Party: "🎉 🎊 🎈 🎁 🥳 🪅 🎆 🎇 🧨 🎗️ 🏆 🥇 👑 💎 💍 🔮 🪄 🎭 🎨 🎮 🕹️ 🎲 🎯 🎳 ⚽ 🏀 🎾 🛼 🛹 🎿 🏄 🧘 🎪 🎻 🎸 🥁 🎹".split(" "),
    Love: "❤️ 🧡 💛 💚 💙 💜 🖤 🤎 💔 ❤️‍🔥 💘 💓 💟 ❣️ 💋 🫶 🤞 ✌️ 🤟 👀 🥹 😍 🥰 😘 😎 🤩 😭 🥺 😊 💭 💬 🗯️ 💤 🫀 👼 🧚 🧜".split(" "),
    Y2K: "💫 💥 💢 💯 🆒 🆕 🔝 ♾️ ☮️ ☯️ 🪬 ⚜️ ♠️ ♥️ ♦️ ♣️ 🃏 🎴 ➰ 〰️ ➿ 🔱 ⚛️ 🔆 🔅 🔔 📣 🧲 🪙 💸 💳 🛒 🏷️ 📦 🧴 💄 💅 🪮 🧼".split(" ")
  };
  var SC = ["My", "Cute", "Photo", "Travel", "Food", "Nature", "Party", "Love", "Y2K", "Doodle"];
  var curSC = "Cute";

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

  var store = [], idx = 0, busy = false, editing = false, sel = null, actPg = "l", saveT = null, tapeI = 0;
  var LIB = {}, LIBIDS = [], libDB = null;

  function rnd(seed) {
    var s = (seed * 9301 + 49297) % 233280 || 1;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function newId() { return Date.now() * 1000 + Math.floor(Math.random() * 1000); }
  function nextZ(m) { m.zc = (m.zc || 30) + 1; return m.zc; }
  function flush() { clearTimeout(saveT); saveT = null; if (store.length) setMem(store); }
  function persist() { clearTimeout(saveT); saveT = setTimeout(flush, 500); }

  // ----- Perpustakaan stiker (IndexedDB, muat banyak) -----
  function dbOpen(cb) {
    if (libDB) return cb(libDB);
    try {
      var rq = indexedDB.open("bloom_stickers", 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore("st", { keyPath: "id" }); };
      rq.onsuccess = function () { libDB = rq.result; cb(libDB); };
      rq.onerror = function () { cb(null); };
    } catch (e) { cb(null); }
  }
  function loadLib(cb) {
    dbOpen(function (db) {
      if (!db) { if (cb) cb(); return; }
      var req = db.transaction("st", "readonly").objectStore("st").getAll();
      req.onsuccess = function () {
        LIB = {}; LIBIDS = [];
        req.result.sort(function (a, b) { return a.id - b.id; }).forEach(function (r) { LIB[r.id] = r.data; LIBIDS.push(r.id); });
        if (cb) cb();
      };
      req.onerror = function () { if (cb) cb(); };
    });
  }
  function libPut(data, cb) {
    var id = newId();
    dbOpen(function (db) {
      if (!db) { alert("Sticker library is not available in this browser."); return; }
      var tx = db.transaction("st", "readwrite");
      tx.objectStore("st").put({ id: id, data: data });
      tx.oncomplete = function () { LIB[id] = data; LIBIDS.push(id); if (cb) cb(id); };
      tx.onerror = function () { alert("Could not save the sticker (storage full?)."); };
    });
  }
  function libDel(id, cb) {
    dbOpen(function (db) {
      if (!db) return;
      var tx = db.transaction("st", "readwrite");
      tx.objectStore("st").delete(id);
      tx.oncomplete = function () {
        delete LIB[id]; LIBIDS = LIBIDS.filter(function (x) { return x !== id; });
        if (cb) cb();
      };
    });
  }

  // tata letak foto: pakai hasil edit (m.lay) kalau ada, kalau tidak pakai slot bawaan
  function layOf(m, gi, sl, fr) {
    var o = m.lay && m.lay[gi];
    if (o) return { x: o.x, y: o.y, w: o.w, r: o.r, a: o.a, fr: o.fr || fr, z: o.z || (gi + 1) };
    return { x: sl[0], y: sl[1], w: sl[2], r: sl[3], a: sl[4], fr: fr, z: gi + 1 };
  }
  // objek data yang bisa diubah untuk satu elemen (foto atau dekorasi)
  function dataOf(m, ref) {
    if (ref.k === "d") return ref.o;
    m.lay = m.lay || {};
    if (!m.lay[ref.gi]) {
      var d = ref.d;
      m.lay[ref.gi] = { x: d.x, y: d.y, w: d.w, r: d.r, a: d.a, fr: d.fr, z: d.z };
    }
    return m.lay[ref.gi];
  }

  // ----- Foto -----
  function collage(m, page, side, photos, off, slots, seed, vary, ed) {
    photos.forEach(function (p, i) {
      var gi = off + i, sl = slots[i], fr = FR[(seed + i) % FR.length];
      var L = vary ? { x: sl[0], y: sl[1], w: sl[2], r: sl[3], a: sl[4], fr: fr, z: i + 1 } : layOf(m, gi, sl, fr);
      var f = el("button", "mm-fr " + L.fr), pi = el("div", "mm-fp"), inn = el("div", "mm-fi");
      f.style.cssText = "left:" + L.x + "%;top:" + L.y + "%;width:" + L.w + "%;transform:rotate(" + L.r + "deg);z-index:" + L.z;
      pi.style.aspectRatio = String(L.a);
      bg(inn, p);
      if (vary) {
        inn.style.transform = "scale(" + (1 + i * 0.45) + ")";
        inn.style.transformOrigin = ["50% 50%", "25% 30%", "75% 70%"][i % 3];
      }
      pi.appendChild(inn); f.appendChild(pi);
      f.setAttribute("aria-label", "Photo");
      if (ed && !vary) bindEdit(f, page, side, m, { k: "p", gi: gi, d: L });
      else f.addEventListener("click", function () { if (!editing) zoom(p); });
      page.appendChild(f);
    });
  }

  // ----- Dekorasi otomatis -----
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

  // ----- Dekorasi buatan sendiri (stiker vektor, emoji, gambar, tape, teks) -----
  function decoEl(o) {
    var n;
    if (o.t === "s") { n = el("span", "mm-dc"); n.innerHTML = svg(o.k, 24); }
    else if (o.t === "i" || o.t === "l") {
      n = el("span", "mm-dc");
      var im = el("img"); im.src = o.t === "l" ? (LIB[o.k] || "") : o.k; im.alt = ""; im.draggable = false; n.appendChild(im);
    }
    else if (o.t === "e") { n = el("span", "mm-dc mm-em", o.k); n.style.fontSize = "30px"; n.style.fontSize = (o.w * 0.8) + "cqw"; }
    else if (o.t === "p") { n = el("span", "mm-dc mm-tp " + o.k); n.style.height = "auto"; n.style.aspectRatio = "3 / 1"; }
    else {
      var fo = FONTS[o.f || 0] || FONTS[0], c = o.c || DEFC[o.st] || "#111111";
      n = el("span", "mm-dc mm-" + o.st);
      if (o.st === "bead") {
        String(o.k).split("").forEach(function (ch) {
          var b = el("span", "mm-bd", ch === " " ? "" : ch);
          if (ch === " ") { b.style.background = "none"; b.style.boxShadow = "none"; b.style.width = ".5em"; }
          else { b.style.background = c; b.style.color = ink(c); }
          n.appendChild(b);
        });
      } else {
        n.textContent = o.k;
        if (o.st === "pill" || o.st === "memo") { n.style.background = c; n.style.color = ink(c); }
        else n.style.color = c;
      }
      n.style.fontFamily = fo[1]; n.style.fontWeight = fo[2];
      n.style.fontSize = "14px"; n.style.fontSize = o.s + "cqw";
    }
    n.style.left = o.x + "%"; n.style.top = o.y + "%"; n.style.zIndex = o.z;
    n.style.transform = "rotate(" + o.r + "deg)";
    if (o.t === "s" || o.t === "i" || o.t === "l" || o.t === "p") n.style.width = o.w + "%";
    return n;
  }
  function addDecos(m, page, side, ed) {
    (m.deco || []).forEach(function (o) {
      if (o.pg !== side) return;
      var n = decoEl(o);
      if (ed) bindEdit(n, page, side, m, { k: "d", o: o });
      page.appendChild(n);
    });
  }

  // ----- Pemilihan, geser, ubah ukuran/rotasi -----
  function clearSel() {
    if (sel && sel.node) {
      sel.node.classList.remove("mm-sel");
      var h = sel.node.querySelector(".mm-hd");
      if (h && h.parentNode) h.parentNode.removeChild(h);
    }
    sel = null;
  }
  function select(node, m, ref, side) {
    clearSel();
    sel = { key: node.dataset.key, m: m, ref: ref, node: node, side: side };
    actPg = side;
    node.classList.add("mm-sel");
    var hd = el("span", "mm-hd", "⤡");
    node.appendChild(hd);
    hd.addEventListener("pointerdown", function (e) {
      e.stopPropagation(); e.preventDefault();
      var d = dataOf(m, ref), r = node.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var a0 = Math.atan2(e.clientY - cy, e.clientX - cx), d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
      var r0 = d.r, v0 = d.t === "t" ? d.s : d.w;
      try { hd.setPointerCapture(e.pointerId); } catch (er) {}
      function mv(ev) {
        var a = Math.atan2(ev.clientY - cy, ev.clientX - cx), f = Math.hypot(ev.clientX - cx, ev.clientY - cy) / d0;
        d.r = Math.round(r0 + (a - a0) * 180 / Math.PI);
        if (d.t === "t") { d.s = Math.round(clamp(v0 * f, 3, 30) * 10) / 10; node.style.fontSize = d.s + "cqw"; }
        else if (d.t === "e") { d.w = Math.round(clamp(v0 * f, 5, 100) * 10) / 10; node.style.fontSize = (d.w * 0.8) + "cqw"; }
        else { d.w = Math.round(clamp(v0 * f, 5, 100) * 10) / 10; node.style.width = d.w + "%"; }
        node.style.transform = "rotate(" + d.r + "deg)";
      }
      function up() {
        hd.removeEventListener("pointermove", mv); hd.removeEventListener("pointerup", up); hd.removeEventListener("pointercancel", up);
        persist();
      }
      hd.addEventListener("pointermove", mv); hd.addEventListener("pointerup", up); hd.addEventListener("pointercancel", up);
    });
    updPg(); updTools();
  }
  function bindEdit(node, page, side, m, ref) {
    var key = ref.k === "p" ? "p" + ref.gi : "d" + ref.o.id;
    node.classList.add("mm-ed"); node.dataset.key = key;
    node.addEventListener("pointerdown", function (e) {
      if (e.target.classList.contains("mm-hd")) return;
      e.stopPropagation(); e.preventDefault();
      select(node, m, ref, side);
      var d = dataOf(m, ref), pr = page.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, x0 = d.x, y0 = d.y, moved = false;
      try { node.setPointerCapture(e.pointerId); } catch (er) {}
      function mv(ev) {
        if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 3) moved = true;
        d.x = Math.round(clamp(x0 + (ev.clientX - sx) / pr.width * 100, -20, 95) * 10) / 10;
        d.y = Math.round(clamp(y0 + (ev.clientY - sy) / pr.height * 100, -20, 95) * 10) / 10;
        node.style.left = d.x + "%"; node.style.top = d.y + "%";
      }
      function up() {
        node.removeEventListener("pointermove", mv); node.removeEventListener("pointerup", up); node.removeEventListener("pointercancel", up);
        if (moved) persist();
      }
      node.addEventListener("pointermove", mv); node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up);
    });
    if (sel && sel.key === key) select(node, m, ref, side);
  }
  function bindPage(page, side, ed) {
    if (!ed) return;
    page.addEventListener("pointerdown", function () { actPg = side; clearSel(); updPg(); updTools(); });
  }

  // ----- Halaman & buku -----
  function makeLeft(m, ed) {
    var ph = m.photos, a = Math.ceil(ph.length / 2), seed = m.id % 9973;
    var L = el("div", "mm-pg l mm-t" + (seed % 5));
    collage(m, L, "l", ph.slice(0, a), 0, BSL[a], seed, false, ed);
    if (!m.noauto) {
      decorate(L, seed, 6);
      var p1 = el("span", "mm-pill", CAPS[seed % CAPS.length]);
      p1.style.cssText = "top:" + (40 + seed % 20) + "%;left:6%;transform:rotate(-4deg)"; L.appendChild(p1);
      var dd = el("span", "mm-script", m.date.slice(8, 10) + "/" + m.date.slice(5, 7));
      dd.style.cssText = "bottom:5%;right:8%;transform:rotate(-6deg)"; L.appendChild(dd);
    }
    addDecos(m, L, "l", ed);
    bindPage(L, "l", ed);
    return L;
  }
  function makeRight(m, ed) {
    var ph = m.photos, n = ph.length, a = Math.ceil(n / 2), r = n - a, seed = m.id % 9973;
    var R = el("div", "mm-pg r mm-t" + ((seed + 2) % 5));
    if (r) collage(m, R, "r", ph.slice(a), a, RSL[r], seed + a + 3, false, ed);
    else collage(m, R, "r", [ph[0], ph[0], ph[0]], 0, RSL[3], seed + 3, true, ed);
    if (!m.noauto) {
      decorate(R, seed + 5, 6);
      var p2 = el("span", "mm-pill", CAPS[(seed + 3) % CAPS.length]);
      p2.style.cssText = "top:58%;right:5%;transform:rotate(3deg)"; R.appendChild(p2);
    }
    if (!m.nonote) {
      var note = el("div", "mm-note"), nt = el("div", "mm-nt");
      nt.appendChild(el("span", "mm-tag", longDate(m.date)));
      nt.appendChild(el("h3", "mm-tt", m.title || "Untitled"));
      if (m.desc) nt.appendChild(el("p", "mm-ds2", m.desc));
      note.appendChild(nt); R.appendChild(note);
    }
    addDecos(m, R, "r", ed);
    bindPage(R, "r", ed);
    return R;
  }
  function bookEl(m, ed) {
    var bk = el("div", "mm-book");
    bk.appendChild(makeLeft(m, ed)); bk.appendChild(makeRight(m, ed));
    return bk;
  }

  // ----- Layar penampil (latar transparan, tanpa tombol Close teks) -----
  var VW = el("div", "mm-vw"); VW.hidden = true;
  var hdr = el("div", "mm-vh"), cnt3 = el("span", "mm-cnt3"), xv = el("button", "mm-cb", "✕");
  xv.setAttribute("aria-label", "Close");
  hdr.appendChild(cnt3); hdr.appendChild(xv);
  var stage = el("div", "mm-stage");
  var nav = el("div", "mm-nv");
  var bPrev = el("button", "mm-cb", "‹"), bNext = el("button", "mm-cb", "›");
  var bEdit = el("button", "btn-main", "Edit"), bDeco = el("button", "btn-main btn-soft", "Decorate");
  bPrev.setAttribute("aria-label", "Previous"); bNext.setAttribute("aria-label", "Next");
  nav.appendChild(bPrev); nav.appendChild(bEdit); nav.appendChild(bDeco); nav.appendChild(bNext);
  var tray = el("div", "mm-tray"); tray.hidden = true;
  var zm = el("div", "mm-zm"), zi = el("img"); zm.hidden = true; zm.appendChild(zi);
  VW.appendChild(hdr); VW.appendChild(stage); VW.appendChild(nav); VW.appendChild(tray);
  document.body.appendChild(VW); document.body.appendChild(zm);

  function zoom(src) { zi.src = src; zm.hidden = false; }
  zm.addEventListener("click", function () { zm.hidden = true; });

  function renderStage(anim) {
    if (sel) sel = { key: sel.key };
    stage.innerHTML = "";
    var b = bookEl(store[idx], editing);
    if (!anim) b.classList.add("still");
    stage.appendChild(b);
    stage.classList.toggle("mm-edit", editing);
    cnt3.textContent = (idx + 1) + " / " + store.length;
    updPg();
  }
  function redraw() { renderStage(false); updTools(); }

  function shake() { stage.classList.add("shake"); setTimeout(function () { stage.classList.remove("shake"); }, 380); }

  // geser ke tanggal sebelumnya / berikutnya dengan animasi membalik lembaran
  function go(dir) {
    if (busy || editing) return;
    var ni = idx + dir;
    if (ni < 0 || ni >= store.length) { shake(); return; }
    busy = true;
    var A = store[idx], B = store[ni];
    var bk = el("div", "mm-book still flip");
    var fw = el("div", "mm-flipw " + (dir > 0 ? "nx" : "pv")), ff = el("div", "mm-ff"), fb = el("div", "mm-ff bk");
    if (dir > 0) {
      bk.appendChild(makeLeft(A)); bk.appendChild(makeRight(B));
      ff.appendChild(makeRight(A)); fb.appendChild(makeLeft(B));
    } else {
      bk.appendChild(makeLeft(B)); bk.appendChild(makeRight(A));
      ff.appendChild(makeLeft(A)); fb.appendChild(makeRight(B));
    }
    fw.appendChild(ff); fw.appendChild(fb); bk.appendChild(fw);
    stage.innerHTML = ""; stage.appendChild(bk);
    void fw.offsetWidth;
    requestAnimationFrame(function () { fw.style.transform = "rotateY(" + (dir > 0 ? -180 : 180) + "deg)"; });
    setTimeout(function () { idx = ni; busy = false; renderStage(false); }, 800);
  }
  var sx0 = 0, sy0 = 0, sd = false;
  stage.addEventListener("pointerdown", function (e) { sx0 = e.clientX; sy0 = e.clientY; sd = true; });
  stage.addEventListener("pointercancel", function () { sd = false; });
  stage.addEventListener("pointerup", function (e) {
    if (!sd) return; sd = false;
    var dx = e.clientX - sx0, dy = e.clientY - sy0;
    if (!editing && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
  });
  bPrev.addEventListener("click", function () { go(-1); });
  bNext.addEventListener("click", function () { go(1); });

  function showView() {
    editing = false; sel = null; busy = false;
    nav.hidden = false; tray.hidden = true; zm.hidden = true;
    VW.hidden = false; VW.scrollTop = 0;
    renderStage(true);
  }
  function openViewer(list, i) {
    store = sorted(getMem()); idx = 0;
    var id = list[i].id;
    store.forEach(function (x, k) { if (x.id === id) idx = k; });
    showView();
  }
  function reopen(id) {
    store = sorted(getMem()); idx = -1;
    store.forEach(function (x, k) { if (x.id === id) idx = k; });
    if (idx < 0) return;
    showView();
  }
  function closeView() { flush(); editing = false; sel = null; VW.hidden = true; zm.hidden = true; render(); }
  xv.addEventListener("click", closeView);
  VW.addEventListener("click", function (e) { if (e.target === VW) closeView(); });

  bEdit.addEventListener("click", function () {
    var m = store[idx]; flush(); VW.hidden = true;
    openForm({ mem: m, photos: m.photos.slice(), title: m.title || "", desc: m.desc || "", date: m.date, fromView: true });
  });

  // ----- Tray dekorasi -----
  function chipBtn(row, label, fn) { var b = el("button", "chip", label); b.addEventListener("click", fn); row.appendChild(b); return b; }
  var bDone = el("button", "btn-main mm-done", "Done");
  var tip = el("p", "mm-tip", "Tap an item to select it. Drag to move, drag the corner dot to resize and rotate.");
  var tools = el("div", "mm-tl");
  var scRow = el("div", "mm-row"), scGrid = el("div", "mm-sg");
  SC.forEach(function (c) {
    var b = chipBtn(scRow, c, function () { curSC = c; drawStickers(); });
    if (c === curSC) b.classList.add("active");
  });
  function drawStickers() {
    scGrid.innerHTML = "";
    Array.prototype.forEach.call(scRow.children, function (b) { b.classList.toggle("active", b.textContent === curSC); });
    if (curSC === "My") {
      var imp = el("button", "mm-sk mm-imp", "＋"); imp.setAttribute("aria-label", "Import stickers");
      imp.addEventListener("click", function () { cutIn.click(); });
      scGrid.appendChild(imp);
      LIBIDS.forEach(function (id) {
        var w = el("div", "mm-lw"), b = el("button", "mm-sk"), im = el("img"), x = el("button", "mm-lx", "✕");
        im.src = LIB[id]; im.alt = ""; b.appendChild(im);
        b.addEventListener("click", function () { addDeco({ t: "l", k: id, w: 30, x: 30, y: 25, r: 0 }); });
        x.setAttribute("aria-label", "Delete sticker");
        x.addEventListener("click", async function () { if (await bloomConfirm("Stiker ini akan dihapus dari library.", { title: "Hapus stiker?" })) libDel(id, drawStickers); });
        w.appendChild(b); w.appendChild(x); scGrid.appendChild(w);
      });
      if (!LIBIDS.length) scGrid.appendChild(el("p", "mm-tip mm-span", "Tap ＋ and pick images saved from Pinterest. Crop one sticker, tap its background to erase it, then save."));
      return;
    }
    if (curSC === "Doodle") {
      DK.forEach(function (k) {
        var b = el("button", "mm-sk"); b.innerHTML = svg(k, 30); b.setAttribute("aria-label", "Add " + k);
        b.addEventListener("click", function () { addDeco({ t: "s", k: k, w: 20, x: 38, y: 36, r: 0 }); });
        scGrid.appendChild(b);
      });
      return;
    }
    (EMO[curSC] || []).forEach(function (em) {
      var b = el("button", "mm-sk mm-em2", em);
      b.addEventListener("click", function () { addDeco({ t: "e", k: em, w: 22, x: 36, y: 34, r: 0 }); });
      scGrid.appendChild(b);
    });
  }
  var rowAdd = el("div", "mm-row");
  TSTY.forEach(function (st) { chipBtn(rowAdd, "Aa " + st, function () { addText(st); }); });
  chipBtn(rowAdd, "Tape", function () { addDeco({ t: "p", k: ["a", "b", "c", "d"][tapeI++ % 4], w: 34, x: 30, y: 20, r: -12 }); });
  var imgIn = el("input"); imgIn.type = "file"; imgIn.accept = "image/*"; imgIn.hidden = true; document.body.appendChild(imgIn);
  chipBtn(rowAdd, "＋ Image", function () { imgIn.click(); });
  imgIn.addEventListener("change", function () {
    var f = imgIn.files && imgIn.files[0]; imgIn.value = "";
    if (!f) return;
    shrinkSticker(f, function (d) { if (d) addDeco({ t: "i", k: d, w: 34, x: 30, y: 25, r: 0 }); else alert("Could not read that image."); });
  });
  var pn = el("div", "mm-pn"), pq = el("input", "capture"), pb2 = el("button", "btn-main btn-soft", "Pinterest ↗");
  pq.type = "text"; pq.value = "scrapbook stickers png"; pq.placeholder = "Search Pinterest…";
  pb2.addEventListener("click", function () {
    var q = (pq.value || "").trim() || "scrapbook stickers png";
    window.open("https://www.pinterest.com/search/pins/?q=" + encodeURIComponent(q), "_blank");
    tip.textContent = "Save images from Pinterest, come back, open My ➜ ＋ to cut out stickers.";
    tip.hidden = false;
  });
  pn.appendChild(pq); pn.appendChild(pb2);
  var rowOpt = el("div", "mm-row");
  var cL = chipBtn(rowOpt, "Left page", function () { actPg = "l"; updPg(); });
  var cR = chipBtn(rowOpt, "Right page", function () { actPg = "r"; updPg(); });
  var cAuto = chipBtn(rowOpt, "Auto: on", function () { var m = store[idx]; m.noauto = !m.noauto; persist(); redraw(); });
  var cNote = chipBtn(rowOpt, "Note: on", function () { var m = store[idx]; m.nonote = !m.nonote; persist(); redraw(); });
  chipBtn(rowOpt, "Reset", function () {
    if (!confirm("Reset this book's layout and decorations?")) return;
    var m = store[idx]; delete m.lay; delete m.deco; delete m.noauto; delete m.nonote; delete m.zc;
    sel = null; persist(); redraw();
  });
  bDone.addEventListener("click", function () {
    editing = false; clearSel(); flush();
    nav.hidden = false; tray.hidden = true;
    renderStage(false);
  });
  [bDone, tip, tools, scRow, scGrid, rowAdd, pn, rowOpt].forEach(function (n) { tray.appendChild(n); });

  bDeco.addEventListener("click", function () {
    editing = true; sel = null; actPg = "l";
    nav.hidden = true; tray.hidden = false;
    tip.textContent = "Tap an item to select it. Drag to move, drag the corner dot to resize and rotate.";
    renderStage(false); updTools(); drawStickers();
  });

  function updOpts() {
    var m = store[idx]; if (!m) return;
    cAuto.textContent = "Auto: " + (m.noauto ? "off" : "on");
    cNote.textContent = "Note: " + (m.nonote ? "off" : "on");
    cL.classList.toggle("active", actPg === "l"); cR.classList.toggle("active", actPg === "r");
  }
  function updPg() {
    Array.prototype.forEach.call(stage.querySelectorAll(".mm-pg"), function (p) {
      p.classList.toggle("act", editing && p.classList.contains(actPg));
    });
    updOpts();
  }
  function updTools() {
    tools.innerHTML = ""; tools.hidden = !sel || !sel.ref; tip.hidden = !!(sel && sel.ref);
    if (!sel || !sel.ref) return;
    var m = sel.m, ref = sel.ref, d = dataOf(m, ref);
    var r1 = el("div", "mm-row"); tools.appendChild(r1);
    chipBtn(r1, "Front", function () { d.z = nextZ(m); if (sel && sel.node) sel.node.style.zIndex = d.z; persist(); });
    if (ref.k === "p") {
      chipBtn(r1, "Frame ↻", function () { d.fr = FR[(FR.indexOf(d.fr) + 1) % FR.length]; persist(); redraw(); });
      return;
    }
    if (d.t === "t") chipBtn(r1, "Aa Edit", function () {
      var t = prompt("Text", d.k);
      if (t !== null && String(t).trim()) { d.k = String(t).trim().slice(0, 60); persist(); redraw(); }
    });
    chipBtn(r1, "Copy", function () {
      var c = JSON.parse(JSON.stringify(d));
      c.id = newId(); c.x = clamp(c.x + 5, 0, 90); c.y = clamp(c.y + 5, 0, 90); c.z = nextZ(m);
      m.deco.push(c); sel = { key: "d" + c.id }; persist(); redraw();
    });
    chipBtn(r1, "Delete", function () {
      m.deco = m.deco.filter(function (x) { return x.id !== d.id; });
      sel = null; persist(); redraw();
    });
    if (d.t !== "t") return;
    var r2 = el("div", "mm-row");
    TSTY.forEach(function (st) {
      var b = chipBtn(r2, st, function () { d.st = st; if (!d.cu) d.c = DEFC[st]; persist(); redraw(); });
      if (d.st === st) b.classList.add("active");
    });
    tools.appendChild(r2);
    var fs = el("div", "mm-fs");
    FONTS.forEach(function (f, i) {
      var b = el("button", "chip" + ((d.f || 0) === i ? " active" : ""), f[0]);
      b.style.fontFamily = f[1];
      b.addEventListener("click", function () { d.f = i; persist(); redraw(); });
      fs.appendChild(b);
    });
    tools.appendChild(fs);
    var cs = el("div", "mm-fs");
    COLS.forEach(function (c) {
      var b = el("button", "mm-sw2"); b.style.background = c; b.setAttribute("aria-label", "Color " + c);
      if ((d.c || DEFC[d.st]) === c) b.classList.add("on");
      b.addEventListener("click", function () { d.c = c; d.cu = 1; persist(); redraw(); });
      cs.appendChild(b);
    });
    tools.appendChild(cs);
  }
  function addDeco(o) {
    var m = store[idx];
    o.id = newId(); o.pg = actPg; o.z = nextZ(m); if (o.r == null) o.r = 0;
    m.deco = m.deco || []; m.deco.push(o);
    sel = { key: "d" + o.id }; persist(); redraw();
  }
  function addText(st) {
    var t = prompt("Text", "");
    if (t === null || !String(t).trim()) return;
    addDeco({ t: "t", st: st, k: String(t).trim().slice(0, 60), s: TS[st], f: DEFF[st], c: DEFC[st], x: 12, y: 34, r: -4 });
  }
  // kecilkan gambar langsung (tanpa perpustakaan), tetap transparan
  function shrinkSticker(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var sc = Math.min(1, 360 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/webp", 0.85));
      };
      img.onerror = function () { cb(null); };
      img.src = r.result;
    };
    r.onerror = function () { cb(null); };
    r.readAsDataURL(file);
  }

  // ----- Alat gunting stiker: crop satu stiker dari lembar Pinterest + hapus latar -----
  var CT = el("div", "mm-ct"); CT.hidden = true;
  var ctt = el("div", "mm-ctt"), ctn = el("span", ""), ctClose = el("button", "mm-cb", "✕");
  ctClose.setAttribute("aria-label", "Close");
  ctt.appendChild(ctn); ctt.appendChild(ctClose);
  var cw = el("div", "mm-cw"), ctCv = el("canvas", "mm-ctc"), crR = el("div", "mm-cr"); crR.hidden = true;
  cw.appendChild(ctCv); cw.appendChild(crR);
  var ctMsg = el("p", "mm-tip", ""), ctMode = "crop", ctQ = [], ctTotal = 0, ctH = [], ctO = null, crS = null;
  var rowM = el("div", "mm-row"), rowT = el("div", "mm-pn"), rowB = el("div", "mm-row");
  var mCrop = chipBtn(rowM, "1 · Crop", function () { setMode("crop"); });
  var mErase = chipBtn(rowM, "2 · Erase background", function () { setMode("erase"); });
  var tolIn = el("input"); tolIn.type = "range"; tolIn.min = "5"; tolIn.max = "90"; tolIn.value = "35";
  var glLb = el("label", "mm-tip", "All matching colors "), glob = el("input"); glob.type = "checkbox"; glLb.appendChild(glob);
  rowT.appendChild(tolIn); rowT.appendChild(glLb);
  chipBtn(rowB, "Undo", function () {
    var s = ctH.pop(); if (!s) return;
    ctCv.width = s.width; ctCv.height = s.height; ctCv.getContext("2d").putImageData(s, 0, 0); ctFit();
  });
  chipBtn(rowB, "Reset", function () { ctReset(); setMode("crop"); });
  var bSaveSt = el("button", "btn-main", "Save sticker"), bNextF = el("button", "btn-main btn-soft", "Next ›");
  var rowS2 = el("div", "mm-nv"); rowS2.appendChild(bSaveSt); rowS2.appendChild(bNextF);
  var cc = el("div", "mm-cc");
  [rowM, ctMsg, rowT, rowB, rowS2].forEach(function (n) { cc.appendChild(n); });
  CT.appendChild(ctt); CT.appendChild(cw); CT.appendChild(cc);
  document.body.appendChild(CT);

  var cutIn = el("input"); cutIn.type = "file"; cutIn.accept = "image/*"; cutIn.multiple = true; cutIn.hidden = true;
  document.body.appendChild(cutIn);
  cutIn.addEventListener("change", function () {
    var fs = Array.prototype.slice.call(cutIn.files || []); cutIn.value = "";
    if (!fs.length) return;
    ctQ = fs; ctTotal = fs.length; CT.hidden = false; ctNext();
  });
  function setMode(m) {
    ctMode = m;
    mCrop.classList.toggle("active", m === "crop"); mErase.classList.toggle("active", m === "erase");
    ctMsg.textContent = m === "crop" ? "Drag a box around ONE sticker (or skip if it's already a single image)." : "Tap the background to make it transparent. Raise the slider if bits are left.";
  }
  function ctFit() {
    var aw = CT.clientWidth - 30, ah = Math.max(160, window.innerHeight - 360);
    var s = Math.min(aw / ctCv.width, ah / ctCv.height, 3);
    ctCv.style.width = Math.round(ctCv.width * s) + "px"; ctCv.style.height = Math.round(ctCv.height * s) + "px";
  }
  function ctPush() {
    ctH.push(ctCv.getContext("2d").getImageData(0, 0, ctCv.width, ctCv.height));
    if (ctH.length > 6) ctH.shift();
  }
  function ctReset() {
    if (!ctO) return;
    ctCv.width = ctO.width; ctCv.height = ctO.height; ctCv.getContext("2d").putImageData(ctO, 0, 0); ctH = []; ctFit();
  }
  function ctNext() {
    var f = ctQ.shift();
    if (!f) { CT.hidden = true; drawStickers(); return; }
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () {
      var sc = Math.min(1, 1600 / Math.max(im.width, im.height));
      ctCv.width = Math.max(1, Math.round(im.width * sc)); ctCv.height = Math.max(1, Math.round(im.height * sc));
      var g = ctCv.getContext("2d"); g.clearRect(0, 0, ctCv.width, ctCv.height); g.drawImage(im, 0, 0, ctCv.width, ctCv.height);
      URL.revokeObjectURL(url);
      ctO = g.getImageData(0, 0, ctCv.width, ctCv.height); ctH = [];
      ctn.textContent = "Cut stickers · image " + (ctTotal - ctQ.length) + " / " + ctTotal;
      setMode("crop"); ctFit();
    };
    im.onerror = function () { URL.revokeObjectURL(url); ctNext(); };
    im.src = url;
  }
  function floodErase(x, y, tol, all) {
    var w = ctCv.width, h = ctCv.height, g = ctCv.getContext("2d"), im = g.getImageData(0, 0, w, h), d = im.data;
    x = clamp(x, 0, w - 1); y = clamp(y, 0, h - 1);
    var i0 = (y * w + x) * 4, r0 = d[i0], g0 = d[i0 + 1], b0 = d[i0 + 2], t2 = tol * tol * 3;
    if (d[i0 + 3] === 0) return;
    function near(i) { var a = d[i] - r0, b = d[i + 1] - g0, c = d[i + 2] - b0; return d[i + 3] > 0 && a * a + b * b + c * c <= t2; }
    if (all) {
      for (var i = 0; i < d.length; i += 4) if (near(i)) d[i + 3] = 0;
    } else {
      var seen = new Uint8Array(w * h), st = [x + y * w];
      seen[st[0]] = 1;
      while (st.length) {
        var p = st.pop(), px = p % w;
        d[p * 4 + 3] = 0;
        if (px > 0 && !seen[p - 1] && near((p - 1) * 4)) { seen[p - 1] = 1; st.push(p - 1); }
        if (px < w - 1 && !seen[p + 1] && near((p + 1) * 4)) { seen[p + 1] = 1; st.push(p + 1); }
        if (p >= w && !seen[p - w] && near((p - w) * 4)) { seen[p - w] = 1; st.push(p - w); }
        if (p < w * (h - 1) && !seen[p + w] && near((p + w) * 4)) { seen[p + w] = 1; st.push(p + w); }
      }
    }
    g.putImageData(im, 0, 0);
  }
  function crUpd(x, y) {
    crR.style.left = Math.min(crS.x, x) + "px"; crR.style.top = Math.min(crS.y, y) + "px";
    crR.style.width = Math.abs(x - crS.x) + "px"; crR.style.height = Math.abs(y - crS.y) + "px";
  }
  cw.addEventListener("pointerdown", function (e) {
    var r = ctCv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (ctMode === "erase") {
      ctPush();
      floodErase(Math.floor(x * ctCv.width / r.width), Math.floor(y * ctCv.height / r.height), +tolIn.value, glob.checked);
      return;
    }
    crS = { x: clamp(x, 0, r.width), y: clamp(y, 0, r.height) }; crR.hidden = false; crUpd(crS.x, crS.y);
    try { cw.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cw.addEventListener("pointermove", function (e) {
    if (!crS) return;
    var r = ctCv.getBoundingClientRect();
    crUpd(clamp(e.clientX - r.left, 0, r.width), clamp(e.clientY - r.top, 0, r.height));
  });
  cw.addEventListener("pointerup", function (e) {
    if (!crS) return;
    var r = ctCv.getBoundingClientRect(), x = clamp(e.clientX - r.left, 0, r.width), y = clamp(e.clientY - r.top, 0, r.height);
    var a = crS, sx = ctCv.width / r.width, sy = ctCv.height / r.height; crS = null; crR.hidden = true;
    var cx = Math.round(Math.min(a.x, x) * sx), cy = Math.round(Math.min(a.y, y) * sy);
    var cwid = Math.min(ctCv.width - cx, Math.round(Math.abs(x - a.x) * sx)), chei = Math.min(ctCv.height - cy, Math.round(Math.abs(y - a.y) * sy));
    if (cwid < 12 || chei < 12) return;
    ctPush();
    var t = document.createElement("canvas"); t.width = cwid; t.height = chei;
    t.getContext("2d").drawImage(ctCv, cx, cy, cwid, chei, 0, 0, cwid, chei);
    ctCv.width = cwid; ctCv.height = chei; ctCv.getContext("2d").drawImage(t, 0, 0);
    ctFit(); setMode("erase");
  });
  bSaveSt.addEventListener("click", function () {
    var w = ctCv.width, h = ctCv.height, d = ctCv.getContext("2d").getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) { alert("Nothing left to save."); return; }
    var bw = x1 - x0 + 1, bh = y1 - y0 + 1, sc = Math.min(1, 360 / Math.max(bw, bh)), o = document.createElement("canvas");
    o.width = Math.max(1, Math.round(bw * sc)); o.height = Math.max(1, Math.round(bh * sc));
    o.getContext("2d").drawImage(ctCv, x0, y0, bw, bh, 0, 0, o.width, o.height);
    libPut(o.toDataURL("image/webp", 0.9), function () {
      ctReset(); setMode("crop");
      ctMsg.textContent = "Saved ✓ (" + LIBIDS.length + " in your library). Crop the next sticker, or tap Next.";
    });
  });
  bNextF.addEventListener("click", ctNext);
  ctClose.addEventListener("click", function () { CT.hidden = true; ctQ = []; drawStickers(); });

  loadLib(function () {
    if (!VW.hidden && store.length && !editing && !busy) renderStage(false);
    drawStickers();
  });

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
    cn.addEventListener("click", function () { F.o.hidden = true; draft = null; if (d.fromView && d.mem) reopen(d.mem.id); });
    sv.addEventListener("click", function () {
      if (!d.photos.length) { alert("Add at least one photo."); return; }
      if (!dt.value) { dt.focus(); return; }
      var all = getMem(), n = Date.now();
      if (d.mem) {
        all.forEach(function (x) {
          if (x.id === d.mem.id) { x.title = ti.value.trim(); x.desc = ds.value.trim(); x.date = dt.value; if (x.photos.length !== d.photos.length) delete x.lay; x.photos = d.photos.slice(); }
        });
      } else {
        all.push({ id: n, title: ti.value.trim(), desc: ds.value.trim(), date: dt.value, photos: d.photos.slice(), created: n });
      }
      if (!setMem(all)) return;
      F.o.hidden = true; draft = null;
      vm = { y: +dt.value.slice(0, 4), m: +dt.value.slice(5, 7) - 1 }; vy = vm.y;
      render();
      if (d.fromView && d.mem) reopen(d.mem.id);
    });
    row.appendChild(sv); row.appendChild(cn); s.appendChild(row);
    if (d.mem) {
      var dl = el("button", "linkbtn mm-del", "Delete memory");
      dl.addEventListener("click", async function () {
        if (!(await bloomConfirm("Kenangan ini akan dihapus beserta data yang tersimpan di dalamnya.", { title: "Hapus kenangan?" }))) return;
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
