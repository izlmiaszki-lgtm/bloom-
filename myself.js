/* Bloom - Myself hub bergaya scrapbook.
   Menyambung ke fitur yang sudah ada: Memory, Library (books.js), Study (tugas kategori Study). */
(function () {
  "use strict";

  var my = document.getElementById("page-myself");
  if (!my) return;

  var css = `
    #page-myself > .greeting, #page-myself > .subtitle, .lib-entry { display: none; }
    .mh { margin-bottom: 14px; }
    .mh-hand, .mh-tag { font-weight: 700; }
    .mh-note p { font-family: "Fredoka", sans-serif; font-weight: 500; }
    .mh-head { display: flex; align-items: center; gap: 6px; margin-bottom: 10px; }
    .mh-head > div:first-child { flex: 1; min-width: 0; }
    .mh-title { margin: 0; font-size: 2.1rem; line-height: 1.05; }
    .mh-title span { color: var(--primary); font-size: 1.6rem; }
    .mh-tag { margin: 2px 0 0; font-size: .82rem; color: var(--text-2); line-height: 1.25; }
    .mh-me { width: 50px; height: 50px; flex: none; border-radius: 50%; border: 2.5px solid var(--ink);
      background: var(--surface); box-shadow: 0 3px 0 var(--ink); color: var(--text); padding: 0;
      display: flex; align-items: center; justify-content: center; }
    .mh-me svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
    .mh-pet { width: 58px; flex: none; }

    .mh-card { position: relative; border: 2.5px solid var(--ink); border-radius: 22px; box-shadow: 0 3px 0 var(--ink);
      padding: 12px; color: var(--on); cursor: pointer; min-width: 0; }
    .mh-card:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--ink); }
    .mh-ch { display: flex; justify-content: space-between; align-items: center;
      font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 1.05rem; }
    .mh-ch b, .mh-ch em { font-size: .8rem; font-style: normal; font-weight: 800; }
    .mh-hand { margin: 8px 0 0; font-size: .85rem; line-height: 1.3; }
    .mh-pill { display: inline-block; margin-top: 8px; padding: 5px 12px; border: 2px solid var(--ink); border-radius: 999px;
      background: var(--surface); color: var(--text); font-size: .8rem; font-weight: 800; }

    .mh-row1 { display: grid; grid-template-columns: 1fr 100px; gap: 10px; align-items: start; }
    .mh-memory { background: var(--surface); color: var(--text); }
    .mh-memory::before { content: ""; position: absolute; top: -9px; left: 38%; width: 70px; height: 16px; transform: rotate(-3deg);
      background: repeating-linear-gradient(45deg, rgb(182 215 244 / .85) 0 6px, rgb(182 215 244 / .55) 6px 12px); border-radius: 3px; }
    .mh-polas { position: relative; height: 112px; margin-top: 8px; }
    .mh-polas i { position: absolute; bottom: 0; width: 70px; height: 92px; border: 5px solid #fff; border-bottom-width: 17px;
      box-shadow: 0 2px 6px rgba(0,0,0,.2); }
    .mh-polas .p1 { left: 0; transform: rotate(-7deg); background: linear-gradient(160deg, #8FC1F0, #F6C8DC); }
    .mh-polas .p2 { left: 54px; bottom: 6px; transform: rotate(3deg); background: radial-gradient(circle at 35% 40%, #F48FB1 0 18%, transparent 19%), radial-gradient(circle at 65% 55%, #F9A8C4 0 18%, transparent 19%), linear-gradient(#CFE6C0, #A8D0A0); }
    .mh-polas .p3 { left: 108px; transform: rotate(8deg); background: linear-gradient(#9CC4F0 0 45%, #E9D3AE 45% 100%); }
    .mh-note { background: #CDBFF0; color: #3B2A45; border: 2.5px solid var(--ink); border-radius: 6px 6px 20px 6px;
      box-shadow: 0 3px 0 var(--ink); padding: 18px 8px 14px; transform: rotate(3deg); text-align: center; position: relative; }
    .mh-note::before { content: "💛"; position: absolute; top: -12px; left: 50%; transform: translateX(-50%); font-size: 1.3rem; }
    .mh-note p { margin: 0; font-size: 1rem; line-height: 1.3; }

    .mh-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 34px; }
    .mh-book { background: var(--sky); }
    .mh-film { background: var(--yellow); }
    .mh-pet2 { position: absolute; top: -33px; left: 22px; width: 52px; }
    .mh-spines { display: flex; align-items: flex-end; gap: 3px; height: 70px; margin-top: 8px; }
    .mh-spines i { flex: 1; border: 2px solid var(--ink); border-radius: 3px 3px 0 0; }
    .mh-strip { margin-top: 8px; height: 66px; border: 2.5px solid var(--ink); border-radius: 6px; transform: rotate(-4deg);
      background: linear-gradient(180deg, #5B4B7A, #E58FA0 70%, #F7C27A); position: relative; }
    .mh-strip::before, .mh-strip::after { content: ""; position: absolute; left: 0; right: 0; height: 7px;
      background: repeating-linear-gradient(90deg, #2B2238 0 7px, transparent 7px 12px); }
    .mh-strip::before { top: -1px; } .mh-strip::after { bottom: -1px; }

    .mh-row3 { margin-top: 14px; }
    .mh-study-body { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
    .mh-study-side { flex: 1; min-width: 0; }
    .mh-study { background: var(--mint); }
    .mh-desk { flex: 0 0 46%; height: 84px; border: 5px solid #fff; border-bottom-width: 14px; transform: rotate(-3deg);
      box-shadow: 0 2px 6px rgba(0,0,0,.2); background: linear-gradient(135deg, #F0E2C8 0 50%, #D9C7A6 50% 100%); position: relative; }
    .mh-desk::after { content: "11:11"; position: absolute; left: 12px; top: 8px; padding: 2px 6px; background: #2B2238; color: #fff;
      font-family: "Fredoka", sans-serif; font-size: .8rem; border-radius: 4px; }
    .mh-prog { display: flex; align-items: center; gap: 8px; margin-top: 10px; }
    .mh-prog .bar { flex: 1; height: 10px; }
    .mh-prog b { font-family: "Fredoka", sans-serif; font-size: .95rem; }
    .mh-cloud { width: 172px; margin: 14px 0 0 auto; background: var(--surface); color: var(--text); border: 2.5px solid var(--ink);
      border-radius: 26px; padding: 10px 8px; text-align: center; font-family: "Fredoka", sans-serif; font-weight: 600;
      font-size: .95rem; line-height: 1.2; box-shadow: 0 3px 0 var(--ink); }
    .mh-toast { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 20; padding: 10px 16px;
      background: var(--surface); color: var(--text); border: 2.5px solid var(--ink); border-radius: 14px;
      box-shadow: 0 3px 0 var(--ink); font-weight: 800; font-size: .9rem; }
  `;
  var styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  var BEAR = '<svg class="mh-pet" viewBox="0 0 64 56" aria-hidden="true">' +
    '<circle cx="14" cy="13" r="9" fill="#FFF3E0" stroke="#4A3550" stroke-width="2.5"/><circle cx="50" cy="13" r="9" fill="#FFF3E0" stroke="#4A3550" stroke-width="2.5"/>' +
    '<ellipse cx="32" cy="34" rx="26" ry="20" fill="#FFF3E0" stroke="#4A3550" stroke-width="2.5"/>' +
    '<circle cx="23" cy="32" r="2.6" fill="#4A3550"/><circle cx="41" cy="32" r="2.6" fill="#4A3550"/>' +
    '<circle cx="16" cy="38" r="4" fill="#FF9AA8" opacity=".8"/><circle cx="48" cy="38" r="4" fill="#FF9AA8" opacity=".8"/>' +
    '<ellipse cx="32" cy="37" rx="3" ry="2.2" fill="#4A3550"/><path d="M27 42q5 4 10 0" stroke="#4A3550" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>';
  var CAT = '<svg class="mh-pet2" viewBox="0 0 64 50" aria-hidden="true">' +
    '<path d="M8 26L10 4L26 14Z" fill="#FFF3E0" stroke="#4A3550" stroke-width="2.5" stroke-linejoin="round"/><path d="M56 26L54 4L38 14Z" fill="#FFF3E0" stroke="#4A3550" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<ellipse cx="32" cy="32" rx="26" ry="17" fill="#FFF3E0" stroke="#4A3550" stroke-width="2.5"/>' +
    '<circle cx="23" cy="30" r="2.5" fill="#4A3550"/><circle cx="41" cy="30" r="2.5" fill="#4A3550"/>' +
    '<circle cx="15" cy="36" r="3.6" fill="#FF9AA8" opacity=".8"/><circle cx="49" cy="36" r="3.6" fill="#FF9AA8" opacity=".8"/>' +
    '<path d="M28 36q4 3 8 0" stroke="#4A3550" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>';
  var SPINES = ["#F4A9C4|52", "#B7C3E8|62", "#5B7FBF|70", "#CDE3C8|58", "#F2D6A8|66", "#E6B8D8|54"];

  var hub = document.createElement("div");
  hub.className = "mh";
  hub.innerHTML =
    '<div class="mh-head"><div><h1 class="mh-title">Myself <span>✱</span></h1><p class="mh-tag">a little space for everything i love ♡</p></div>' + BEAR +
    '<button class="mh-me" id="mh-me" type="button" aria-label="Profile"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg></button></div>' +

    '<div class="mh-row1"><section class="mh-card mh-memory" id="mh-memory" role="button" tabindex="0">' +
    '<div class="mh-ch"><span>📷 Memory</span><b>See all →</b></div>' +
    '<div class="mh-polas"><i class="p1"></i><i class="p2"></i><i class="p3"></i></div>' +
    '<p class="mh-hand">good times, good mood ♡</p></section>' +
    '<aside class="mh-note"><p>collect moments, not things ♡</p></aside></div>' +

    '<div class="mh-row2"><section class="mh-card mh-book" id="mh-book" role="button" tabindex="0">' + CAT +
    '<div class="mh-ch"><span>📖 Book</span><em>→</em></div>' +
    '<div class="mh-spines">' + SPINES.map(function (s) { var p = s.split("|"); return '<i style="background:' + p[0] + ';height:' + p[1] + 'px"></i>'; }).join("") + '</div>' +
    '<p class="mh-hand">Read more, worry less ♡</p><span class="mh-pill" id="mh-bookn">My Library →</span></section>' +

    '<section class="mh-card mh-film" id="mh-film" role="button" tabindex="0">' +
    '<div class="mh-ch"><span>🎬 Film</span><em>→</em></div><div class="mh-strip"></div>' +
    '<p class="mh-hand">Movie night?</p><span class="mh-pill">My Watchlist →</span></section></div>' +

    '<div class="mh-row3"><section class="mh-card mh-study" id="mh-study" role="button" tabindex="0">' +
    '<div class="mh-ch"><span>🎓 Study</span><em>→</em></div>' +
    '<div class="mh-study-body"><div class="mh-desk"></div><div class="mh-study-side">' +
    '<p class="mh-hand" id="mh-studytxt">small steps, big dreams ♡</p>' +
    '<div class="mh-prog"><div class="bar"><i id="mh-sfill"></i></div><b id="mh-spct">0%</b></div></div></div></section>' +
    '<div class="mh-cloud">Just blooming ♡ 🌼</div></div>';
  my.insertBefore(hub, my.firstChild);

  function q(id) { return hub.querySelector(id); }
  function go(p) { if (typeof showPage === "function") showPage(p); }

  function toast(text) {
    var t = document.createElement("div");
    t.className = "mh-toast";
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1800);
  }

  // Kartu Memory lama (stub memory.js) disembunyikan, tapi tetap dipakai sebagai jalur masuk
  function findOldMemory() {
    var found = null;
    my.querySelectorAll("h1, h2, h3, h4").forEach(function (el) {
      if (found || hub.contains(el)) return;
      if (/^memory(\s*[^\w\s]+)?$/i.test(el.textContent.trim())) found = el.closest(".card") || el.closest("section");
    });
    return found;
  }
  function hideOld() { var o = findOldMemory(); if (o) o.style.display = "none"; }
  function openMemory() {
    var o = findOldMemory();
    if (o) o.click(); else go("memory");
  }

  function tap(id, fn) {
    var el = q(id);
    el.addEventListener("click", fn);
    el.addEventListener("keydown", function (e) { if (e.key === "Enter") fn(); });
  }
  tap("#mh-memory", openMemory);
  tap("#mh-book", function () { go("books"); });
  tap("#mh-film", function () {
    if (typeof window.bloomOpenFilm === "function") window.bloomOpenFilm("home");
    else toast("Film belum siap dibuka. Coba muat ulang Bloom.");
  });
  tap("#mh-study", function () { go("focus"); });
  q("#mh-me").addEventListener("click", function () {
    var hello = document.getElementById("hm-hello");
    if (hello) hello.click();
  });

  // ===== Data nyata =====
  function refresh() {
    // jumlah buku
    var n = 0;
    try { n = JSON.parse(localStorage.getItem("bloom_books")).length || 0; } catch (e) {}
    q("#mh-bookn").textContent = n ? "My Library · " + n + " →" : "My Library →";

    // progres Study = tugas kategori Study hari ini
    var pct = 0, tot = 0;
    if (typeof todayLists === "function") {
      try {
        var L = todayLists();
        var open = L.open.filter(function (t) { return t.cat === "study"; }).length;
        var done = L.done.filter(function (t) { return t.cat === "study"; }).length;
        tot = open + done;
        pct = tot ? Math.round((done / tot) * 100) : 0;
      } catch (e) {}
    }
    q("#mh-sfill").style.width = pct + "%";
    q("#mh-spct").textContent = pct + "%";
    q("#mh-studytxt").textContent = tot ? "small steps, big dreams ♡" : "add a Study task to begin ♡";

  }

  if (typeof window.showPage === "function") {
    var base = window.showPage;
    window.showPage = function (name) {
      base.apply(this, arguments);
      if (name === "myself") { hideOld(); refresh(); }
    };
  }
  new MutationObserver(hideOld).observe(my, { childList: true, subtree: true });
  hideOld();
  refresh();
})();
