/* Bloom Film v1: perpustakaan film pribadi (Home / Watched / Watchlist / Collections / Favorites).
   Dimuat SETELAH memory.js. Data: localStorage "bloom_film" (data) + "bloom_film_posters" (poster kecil).
   Keduanya berawalan "bloom_", jadi ikut backup.js kalau backup mencadangkan semua kunci bloom_. */
(function () {
  if (window.__bloomFilm) return;
  window.__bloomFilm = 1;
  try { init(); } catch (err) { if (window.console) console.error("Film error:", err); }

  function init() {
  var KEY = "bloom_film", PKEY = "bloom_film_posters";
  var STATUS = ["watched", "watchlist", "watching", "onhold", "dropped"];
  var SLAB = { watched: "Watched", watchlist: "Watchlist", watching: "Watching", onhold: "On Hold", dropped: "Dropped" };
  var GENRES = ["Action", "Adventure", "Animation", "Comedy", "Drama", "Fantasy", "Horror", "Romance", "Sci-Fi", "Thriller"];
  var COLORS = ["#f4a6c3", "#f7b98c", "#ffe08a", "#b5e6cf", "#b3d5f2", "#c9b6f2", "#e5566b", "#a99bc2"];
  var SUGG = ["Marvel Cinematic Universe", "DC Universe", "Harry Potter", "The Lord of the Rings", "Star Wars", "Studio Ghibli", "Disney", "Pixar", "Korean Movies", "Horror Collection", "Romance Collection", "Favorite Movies"];
  var TABS = [["home", "⌂", "Home"], ["watched", "✓", "Watched"], ["watchlist", "🔖", "Watchlist"], ["collections", "🎞", "Collections"], ["favorites", "♥", "Favorites"]];

  // ===== util =====
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function fmtDate(s) {
    if (!s) return "";
    var p = s.split("-"); if (p.length < 3) return s;
    var M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return (+p[2]) + " " + M[+p[1] - 1] + " " + p[0];
  }

  // ===== data =====
  var S = { items: [], cols: [] }, P = {};
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      if (v && Array.isArray(v.items)) { S.items = v.items; S.cols = Array.isArray(v.cols) ? v.cols : []; }
    } catch (e) {}
    try { var p = JSON.parse(localStorage.getItem(PKEY)); if (p && typeof p === "object") P = p; } catch (e) {}
    // bersihkan ID ganda
    var seen = {};
    S.items = S.items.filter(function (i) { if (!i || !i.id || seen[i.id]) return false; seen[i.id] = 1; return true; });
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, items: S.items, cols: S.cols }));
      localStorage.setItem(PKEY, JSON.stringify(P));
      return true;
    } catch (e) { toast("Storage is full. Remove some posters or back up first."); return false; }
  }
  function itemById(id) { for (var i = 0; i < S.items.length; i++) if (S.items[i].id === id) return S.items[i]; return null; }
  function colById(id) { for (var i = 0; i < S.cols.length; i++) if (S.cols[i].id === id) return S.cols[i]; return null; }
  function itemsOfCol(c) {
    var list = S.items.filter(function (i) { return (i.cols || []).indexOf(c.id) >= 0; }), ord = c.order || [];
    return list.sort(function (a, b) {
      var x = ord.indexOf(a.id), y = ord.indexOf(b.id);
      if (x < 0) x = 1e9 + a.added; if (y < 0) y = 1e9 + b.added;
      return x - y;
    });
  }
  function colNames(it) { return (it.cols || []).map(function (id) { var c = colById(id); return c ? c.name : null; }).filter(Boolean); }

  // ===== gaya =====
  var st = document.createElement("style");
  st.textContent = `
    .ff, .ff-ov, .ff-toast, .ff-big { --fi: var(--ink, #3b2a45); --fs: var(--surface, #fffaf0); --ft: var(--text, #3b2a45); --ft2: var(--text-2, #7b6a8c);
      --fp: var(--primary, #7a5bb5); --fpe: var(--peach, #f7b98c); --fpk: var(--pink, #f4a6c3); --fm: var(--mint, #b5e6cf); --fsk: var(--sky, #b3d5f2);
      --fy: var(--yellow, #ffe08a); --fh: var(--high, #e5566b); --fl: var(--light-sage, #efe8fb); --fon: var(--on, #3b2a45); }
    .ff { position: relative; margin: 0 0 90px; color: var(--ft); font-family: inherit; }
    .ff * { box-sizing: border-box; }
    .ff button, .ff-ov button, .ff select, .ff input { font-family: inherit; }
    .ff-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
    .ff-back { padding: 8px 16px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fs); color: var(--ft); font-weight: 800; font-size: .85rem; box-shadow: 0 3px 0 var(--fi); }
    .ff-add { padding: 9px 16px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fpe); color: var(--fon); font-weight: 800; font-size: .85rem; box-shadow: 0 3px 0 var(--fi); }
    .ff-add:active, .ff-btn:active, .ff-back:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--fi); }
    .ff-search { width: 100%; padding: 11px 16px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fs); color: var(--ft); font-size: .9rem; outline: none; margin: 4px 0 12px; box-shadow: 0 3px 0 var(--fi); }
    .ff-search:focus { border-color: var(--fp); }
    .ff-tabs { display: flex; gap: 8px; overflow-x: auto; padding: 2px 2px 12px; scrollbar-width: none; }
    .ff-tabs::-webkit-scrollbar { display: none; }
    .ff-tab { flex: none; display: flex; align-items: center; gap: 5px; padding: 8px 14px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fs); color: var(--ft); font-weight: 800; font-size: .82rem; white-space: nowrap; box-shadow: 0 2px 0 var(--fi); }
    .ff-tab.on { background: var(--fp); color: #fff; }
    .ff-view { animation: ffIn .28s ease both; }
    @keyframes ffIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    .ff-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 18px; }
    .ff-stat { padding: 10px 2px 8px; border: 2.5px solid var(--fi); border-radius: 16px; background: var(--fs); text-align: center; box-shadow: 0 3px 0 var(--fi); }
    .ff-stat:nth-child(1) { background: var(--fm); } .ff-stat:nth-child(2) { background: var(--fpk); }
    .ff-stat:nth-child(3) { background: var(--fy); } .ff-stat:nth-child(4) { background: var(--fsk); }
    .ff-stat b { display: block; font-family: "Fredoka", sans-serif; font-size: 1.5rem; line-height: 1.1; color: var(--fon); }
    .ff-stat span { font-size: .58rem; font-weight: 800; letter-spacing: .3px; text-transform: uppercase; color: var(--fon); }
    .ff-sec { margin-bottom: 20px; }
    .ff-sech { display: flex; align-items: center; justify-content: space-between; margin: 0 0 8px; gap: 8px; }
    .ff-sech h2 { margin: 0; font-family: "Fredoka", sans-serif; font-size: 1.25rem; color: var(--ft); }
    .ff-more { background: none; border: 0; color: var(--fp); font-weight: 800; font-size: .78rem; padding: 0; }
    .ff-strip { display: flex; gap: 12px; overflow-x: auto; padding: 2px 3px 10px; scrollbar-width: none; }
    .ff-strip::-webkit-scrollbar { display: none; }
    .ff-strip .ff-card { flex: none; width: 108px; }
    .ff-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 12px; }
    @media (min-width: 560px) { .ff-grid { grid-template-columns: repeat(3, 1fr); } }
    @media (min-width: 820px) { .ff-grid { grid-template-columns: repeat(5, 1fr); } .ff { max-width: 980px; margin-left: auto; margin-right: auto; } }
    .ff-card { position: relative; min-width: 0; }
    .ff-po { position: relative; display: block; width: 100%; padding: 0; aspect-ratio: 2 / 3; border: 2.5px solid var(--fi); border-radius: 14px; overflow: hidden;
      background: var(--fl) center / cover no-repeat; box-shadow: 0 3px 0 var(--fi); transition: transform .18s; }
    .ff-po:active { transform: scale(.97); }
    @media (hover: hover) { .ff-po:hover { transform: translateY(-3px) rotate(-1deg); } }
    .ff-ph { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; padding: 8px; text-align: center;
      background: var(--fl); background-image: radial-gradient(var(--fpk) 2px, transparent 2.6px); background-size: 14px 14px; color: var(--ft); font-family: "Fredoka", sans-serif; font-weight: 700; font-size: .85rem; line-height: 1.2; }
    .ff-ph i { font-style: normal; font-size: 1.8rem; }
    .ff-chip { display: inline-block; padding: 1px 8px; border: 1.5px solid var(--fi); border-radius: 999px; font-size: .58rem; font-weight: 800; color: var(--fon); white-space: nowrap; }
    .ff-st-watched { background: var(--fm); } .ff-st-watchlist { background: var(--fpk); } .ff-st-watching { background: var(--fy); }
    .ff-st-onhold { background: var(--fsk); } .ff-st-dropped { background: #d8d2dc; }
    .ff-po .ff-chip { position: absolute; left: 6px; top: 6px; }
    .ff-heart { position: absolute; right: 6px; top: 4px; font-size: 1rem; color: var(--fh); text-shadow: 0 0 3px #fff, 0 0 3px #fff; }
    .ff-dots { position: absolute; right: 4px; bottom: 34px; width: 28px; height: 28px; padding: 0; border: 2px solid var(--fi); border-radius: 50%; background: var(--fs); color: var(--ft); font-size: 1rem; line-height: 1; z-index: 2; }
    .ff-ti { margin: 6px 0 0; font-size: .8rem; font-weight: 800; line-height: 1.2; color: var(--ft); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
    .ff-mt { margin: 1px 0 0; font-size: .68rem; color: var(--ft2); line-height: 1.3; }
    .ff-star { color: #e9a21c; letter-spacing: 1px; font-size: .72rem; }
    .ff-list .ff-row { display: flex; align-items: center; gap: 10px; padding: 9px; margin-bottom: 10px; border: 2.5px solid var(--fi); border-radius: 16px; background: var(--fs); box-shadow: 0 3px 0 var(--fi); }
    .ff-row .ff-po { width: 48px; flex: none; border-radius: 8px; border-width: 2px; box-shadow: none; }
    .ff-row .ff-bd { flex: 1; min-width: 0; }
    .ff-row .ff-dots { position: static; flex: none; }
    .ff-bar { height: 10px; border: 2px solid var(--fi); border-radius: 999px; background: var(--fs); overflow: hidden; margin-top: 6px; }
    .ff-bar i { display: block; height: 100%; background: var(--fpk); }
    .ff-cw { display: flex; gap: 12px; padding: 10px; border: 2.5px solid var(--fi); border-radius: 18px; background: var(--fs); margin-bottom: 10px; align-items: center; box-shadow: 0 3px 0 var(--fi); }
    .ff-cw .ff-po { width: 56px; flex: none; border-radius: 10px; border-width: 2px; box-shadow: none; }
    .ff-tool { display: flex; gap: 8px; align-items: center; overflow-x: auto; padding: 2px 3px 12px; scrollbar-width: none; }
    .ff-tool::-webkit-scrollbar { display: none; }
    .ff-tool select, .ff-sel { flex: none; padding: 7px 10px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fs); color: var(--ft); font-size: .76rem; font-weight: 800; max-width: 150px; box-shadow: 0 2px 0 var(--fi); }
    .ff-tg { flex: none; padding: 7px 12px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fs); color: var(--ft); font-size: .76rem; font-weight: 800; box-shadow: 0 2px 0 var(--fi); }
    .ff-tg.on { background: var(--fp); color: #fff; }
    .ff-count { margin: 0 0 10px; color: var(--ft2); font-size: .74rem; font-weight: 800; }
    .ff-empty { padding: 30px 16px; text-align: center; color: var(--ft2); border: 2.5px dashed var(--fi); border-radius: 20px; background: var(--fs); }
    .ff-empty svg { width: 92px; height: 92px; margin-bottom: 6px; }
    .ff-empty h3 { margin: 0 0 4px; font-family: "Fredoka", sans-serif; font-size: 1.3rem; color: var(--ft); }
    .ff-empty p { margin: 0 0 14px; font-size: .82rem; }
    .ff-btn { padding: 10px 18px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fpe); color: var(--fon); font-weight: 800; font-size: .85rem; box-shadow: 0 3px 0 var(--fi); }
    .ff-btn.soft { background: var(--fs); color: var(--ft); }
    .ff-btn.dng { background: var(--fs); color: var(--fh); }
    .ff-cg { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 12px; }
    .ff-cc { position: relative; padding: 0; border: 2.5px solid var(--fi); border-radius: 18px; background: var(--fs); overflow: hidden; text-align: left; box-shadow: 0 3px 0 var(--fi); }
    .ff-cv { position: relative; aspect-ratio: 4 / 3; background: var(--fl) center / cover no-repeat; display: grid; grid-template-columns: 1fr 1fr; border-bottom: 2.5px solid var(--fi); }
    .ff-cv div { background: center / cover no-repeat; }
    .ff-cv.one { display: block; }
    .ff-cv::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 6px; background: var(--ac, var(--fpk)); }
    .ff-cl { display: flex; align-items: center; justify-content: center; height: 100%; font-family: "Fredoka", sans-serif; font-size: 2.4rem; color: var(--fon); background: var(--ac, var(--fpk)); }
    .ff-ci { padding: 8px 12px 11px; }
    .ff-ci b { display: block; font-family: "Fredoka", sans-serif; font-size: .95rem; line-height: 1.2; color: var(--ft); }
    .ff-ci span { font-size: .68rem; color: var(--ft2); font-weight: 700; }
    .ff-strip .ff-cc { flex: none; width: 156px; }
    .ff-hero { display: flex; gap: 14px; margin-bottom: 14px; padding: 12px; border: 2.5px solid var(--fi); border-radius: 20px; background: var(--fs); box-shadow: 0 3px 0 var(--fi); }
    .ff-hero .ff-cv { width: 110px; flex: none; border-radius: 12px; overflow: hidden; border: 2.5px solid var(--fi); }
    .ff-hero > div:last-child { flex: 1; min-width: 0; }
    .ff-hero h2 { margin: 0 0 4px; font-family: "Fredoka", sans-serif; font-size: 1.35rem; line-height: 1.15; color: var(--ft); }
    .ff-hero p { margin: 0 0 6px; font-size: .78rem; color: var(--ft2); }
    .ff-rm { position: absolute; left: 4px; right: 4px; bottom: 38px; display: flex; justify-content: space-between; z-index: 3; }
    .ff-rm button { width: 30px; height: 30px; padding: 0; border: 2px solid var(--fi); border-radius: 50%; background: var(--fs); color: var(--ft); font-size: .85rem; }
    .ff-rm button.x { background: var(--fh); color: #fff; }

    .ff-ov { z-index: 80; }
    .ff-sh { max-height: 90vh; overflow-y: auto; }
    .ff-sh * { box-sizing: border-box; }
    .ff-sh h2 { margin: 0 0 10px; font-family: "Fredoka", sans-serif; font-size: 1.5rem; color: var(--ft); }
    .ff-sh label { display: block; margin: 12px 0 5px; font-size: .7rem; font-weight: 800; letter-spacing: .4px; text-transform: uppercase; color: var(--ft2); }
    .ff-in, .ff-ta, .ff-se { width: 100%; padding: 10px 14px; border: 2.5px solid var(--fi); border-radius: 14px; background: var(--fs); color: var(--ft); font-size: .9rem; outline: none; }
    .ff-in:focus, .ff-ta:focus, .ff-se:focus { border-color: var(--fp); }
    .ff-ta { min-height: 76px; resize: vertical; }
    .ff-row2 { display: flex; gap: 8px; } .ff-row2 > * { flex: 1; min-width: 0; }
    .ff-chs { display: flex; flex-wrap: wrap; gap: 7px; }
    .ff-ch { padding: 6px 12px; border: 2.5px solid var(--fi); border-radius: 999px; background: var(--fs); color: var(--ft); font-size: .76rem; font-weight: 800; box-shadow: 0 2px 0 var(--fi); }
    .ff-ch.on { background: var(--fp); color: #fff; }
    .ff-ch.st-watched.on { background: var(--fm); color: var(--fon); } .ff-ch.st-watchlist.on { background: var(--fpk); color: var(--fon); }
    .ff-ch.st-watching.on { background: var(--fy); color: var(--fon); } .ff-ch.st-onhold.on { background: var(--fsk); color: var(--fon); }
    .ff-ch.st-dropped.on { background: #d8d2dc; color: var(--fon); }
    .ff-pp { display: flex; gap: 14px; align-items: flex-start; }
    .ff-pv { position: relative; flex: none; width: 96px; aspect-ratio: 2 / 3; border: 2.5px dashed var(--fi); border-radius: 12px; overflow: hidden; background: var(--fl) center / cover no-repeat; color: var(--ft2); font-size: 1.7rem; display: flex; align-items: center; justify-content: center; }
    .ff-stars { display: flex; gap: 4px; }
    .ff-stars button { padding: 0; border: 0; background: none; font-size: 1.8rem; line-height: 1; color: #d6cde3; }
    .ff-stars button.on { color: #f2b01e; }
    .ff-fav { width: 42px; height: 42px; padding: 0; border: 2.5px solid var(--fi); border-radius: 50%; background: var(--fs); font-size: 1.2rem; color: var(--ft2); box-shadow: 0 2px 0 var(--fi); }
    .ff-fav.on { color: var(--fh); background: var(--fpk); }
    .ff-acts { display: flex; gap: 8px; margin-top: 16px; } .ff-acts > * { flex: 1; }
    .ff-ser { margin-top: 10px; padding: 10px 12px 12px; border: 2.5px dashed var(--fi); border-radius: 16px; background: var(--fl); }
    .ff-ser label { margin-top: 0; }
    .ff-ser .ff-row2 { margin-bottom: 8px; }
    .ff-dh { display: flex; gap: 14px; }
    .ff-dh .ff-po { width: 120px; flex: none; cursor: zoom-in; }
    .ff-dh h2 { margin: 0 0 4px; line-height: 1.15; }
    .ff-fact { margin: 8px 0 0; font-size: .8rem; color: var(--ft2); line-height: 1.55; }
    .ff-fact b { color: var(--ft); }
    .ff-note { margin: 12px 0 0; padding: 10px 14px; border: 2.5px solid var(--fi); border-radius: 14px; background: var(--fy); color: var(--fon); font-size: .86rem; white-space: pre-wrap; word-break: break-word; }
    .ff-pk { max-height: 46vh; overflow-y: auto; margin-top: 8px; }
    .ff-pk label.ff-pr { display: flex; align-items: center; gap: 10px; margin: 0 0 8px; padding: 7px; border: 2.5px solid var(--fi); border-radius: 14px; background: var(--fs); text-transform: none; letter-spacing: 0; font-size: .86rem; color: var(--ft); cursor: pointer; }
    .ff-pk .ff-po { width: 36px; flex: none; border-radius: 6px; border-width: 2px; box-shadow: none; }
    .ff-sw { display: flex; gap: 8px; flex-wrap: wrap; }
    .ff-sw button { width: 34px; height: 34px; padding: 0; border: 2.5px solid var(--fi); border-radius: 50%; }
    .ff-sw button.on { box-shadow: 0 0 0 3px var(--fp); }
    .ff-big { position: fixed; inset: 0; z-index: 95; display: flex; align-items: center; justify-content: center; background: rgba(59,42,69,.88); }
    .ff-big img { max-width: 92%; max-height: 90%; border: 3px solid var(--fi); border-radius: 14px; background: #fff; }
    .ff-toast { position: fixed; left: 50%; top: 74px; z-index: 99; transform: translateX(-50%); max-width: 88%; padding: 10px 18px; border: 2.5px solid var(--fi); border-radius: 999px;
      background: var(--fy); color: var(--fon); font-size: .84rem; font-weight: 800; box-shadow: 0 3px 0 var(--fi); animation: ffUp .25s ease both; }
    @keyframes ffUp { from { transform: translate(-50%, 14px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
  `;
  document.head.appendChild(st);

  // ===== halaman =====
  var my = document.getElementById("page-myself");
  var page = document.getElementById("page-film");
  if (!page) {
    page = document.createElement("section"); page.id = "page-film"; page.className = "page";
    page.hidden = true;
    page.style.display = "none";
    (my && my.parentNode ? my.parentNode : document.body).appendChild(page);
  }
  // Film adalah subhalaman Myself; jangan pernah tampil saat startup.
  page.hidden = true;
  page.style.display = "none";
  page.classList.remove("active");
  page.innerHTML = "";
  var root = el("div", "ff"); page.appendChild(root);

  // ===== state UI =====
  var ui = { tab: "home", col: null, q: "", view: "grid", sort: "added", f: { type: "", genre: "", col: "", year: "", rating: "", status: "", fav: false }, edit: false };
  var viewEl, tabsEl, searchEl;

  function toast(msg) {
    var t = el("div", "ff-toast", msg); document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2200);
  }

  // ===== navigasi halaman (kompatibel dgn showPage bawaan) =====
  function navMyself() {
    var tgt = null;
    Array.prototype.forEach.call(document.querySelectorAll("nav *, [class*=nav] *, [class*=tab] *"), function (n) {
      if (!tgt && n.children.length === 0 && (n.textContent || "").trim() === "Myself") tgt = n;
    });
    if (!tgt) return;
    var item = tgt.closest("button, a, li, [role=button], [data-page], [data-go]") || tgt.parentNode;
    if (!item || !item.parentNode) return;
    var re = /active|current|selected|\bon\b|\bsel\b/;
    Array.prototype.slice.call(item.parentNode.children).forEach(function (sb) {
      if (sb === item) return;
      var cls = Array.prototype.filter.call(sb.classList, function (c) { return re.test(c); });
      cls.forEach(function (c) { sb.classList.remove(c); item.classList.add(c); });
    });
  }
  function visible() { return page.offsetParent !== null || (window.getComputedStyle(page).display !== "none" && page.getClientRects().length > 0); }
  function hideFallback() {
    page.classList.remove("active");
    page.hidden = true;
    page.style.display = "none";
  }
  if (typeof window.showPage === "function" && !window.showPage.__ff) {
    var orig = window.showPage;
    window.showPage = function (n) { if (n !== "film") hideFallback(); return orig.apply(this, arguments); };
    window.showPage.__ff = 1;
  }
  function openFilm(tab) {
    if (tab) { ui.tab = tab; ui.col = null; }
    try { if (typeof window.showPage === "function") window.showPage("film"); } catch (e) {}
    page.hidden = false;
    page.style.display = "";
    if (!visible()) {
      Array.prototype.forEach.call(page.parentNode.children, function (s) {
        if (s !== page && (s.classList.contains("page") || /^page-/.test(s.id))) { s.classList.remove("active"); }
      });
      page.hidden = false; page.classList.add("active"); page.style.display = "block";
    }
    render(); navMyself(); setTimeout(navMyself, 40); setTimeout(navMyself, 220);
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function backToMyself() {
    try { if (typeof window.showPage === "function") window.showPage("myself"); } catch (e) {}
    hideFallback();
  }
  window.bloomOpenFilm = openFilm;

  // ===== modal =====
  function modal(build) {
    var o = el("div", "overlay ff-ov"), s = el("div", "sheet ff-sh"); o.appendChild(s);
    function close() { if (o.parentNode) o.parentNode.removeChild(o); }
    o.addEventListener("click", function (e) { if (e.target === o) close(); });
    document.body.appendChild(o);
    build(s, close);
    return close;
  }
  function bigPoster(src) {
    var b = el("div", "ff-big"), im = el("img"); im.src = src; b.appendChild(im);
    b.addEventListener("click", function () { if (b.parentNode) b.parentNode.removeChild(b); });
    document.body.appendChild(b);
  }

  // ===== komponen kecil =====
  function posterNode(it, cls) {
    var p = el("button", "ff-po" + (cls ? " " + cls : ""));
    var src = P[it.id];
    if (src) p.style.backgroundImage = 'url("' + src + '")';
    else { var ph = el("div", "ff-ph"); ph.appendChild(el("i", "", it.type === "series" ? "📺" : "🎬")); ph.appendChild(el("span", "", it.title)); p.appendChild(ph); }
    p.setAttribute("aria-label", it.title);
    return p;
  }
  function stars(n) { var s = ""; for (var i = 1; i <= 5; i++) s += i <= n ? "★" : "☆"; return s; }
  function chip(status) { return el("span", "ff-chip ff-st-" + status, SLAB[status]); }
  function icon(kind) {
    if (kind === "clap") return '<svg viewBox="0 0 96 96"><rect x="14" y="38" width="68" height="44" rx="8" fill="#fffaf0" stroke="#3b2a45" stroke-width="3.5"/><path d="M12 24l60-12 4 16-60 12z" fill="#f4a6c3" stroke="#3b2a45" stroke-width="3.5" stroke-linejoin="round"/><path d="M26 22l10 10M42 19l10 10M58 15l10 10" stroke="#3b2a45" stroke-width="4" stroke-linecap="round"/><path d="M42 52l16 10-16 10z" fill="#f7b98c" stroke="#3b2a45" stroke-width="3" stroke-linejoin="round"/></svg>';
    return "";
  }
  function empty(title, text, btnLabel, fn) {
    var e = el("div", "ff-empty"); e.innerHTML = icon("clap");
    e.appendChild(el("h3", "", title)); e.appendChild(el("p", "", text));
    if (btnLabel) { var b = el("button", "ff-btn", btnLabel); b.addEventListener("click", fn); e.appendChild(b); }
    return e;
  }
  function pct(it) {
    var s = it.series || {};
    if (+s.te > 0) return Math.min(100, Math.round(((+s.ew || 0) / +s.te) * 100));
    return null;
  }
  function serText(it) {
    var s = it.series || {}, a = [];
    if (+s.cs) a.push("Season " + s.cs + (+s.ss ? " / " + s.ss : ""));
    if (+s.ce) a.push("Episode " + s.ce + (+s.te && !+s.ss ? " / " + s.te : ""));
    return a.join(" · ");
  }
  function metaLine(it) {
    var a = [];
    if (it.year) a.push(it.year);
    a.push(it.type === "series" ? "Series" : "Movie");
    return a.join(" · ");
  }

  // ===== aksi data =====
  function setStatus(it, status, silent) {
    it.status = status;
    if (status === "watched" && !it.watched) it.watched = today();
    if (save()) { if (!silent) toast(SLAB[status] + " ✓"); }
    render();
  }
  function toggleFav(it) { it.fav = !it.fav; if (save()) toast(it.fav ? "Added to Favorites ♥" : "Removed from Favorites"); render(); }
  async function delItem(it, done) {
    if (!(await bloomConfirm('Film "' + it.title + '" akan dihapus permanen dari library.', { title: "Hapus film?" }))) return false;
    S.items = S.items.filter(function (x) { return x.id !== it.id; });
    S.cols.forEach(function (c) { if (c.order) c.order = c.order.filter(function (id) { return id !== it.id; }); });
    delete P[it.id];
    if (save()) toast("Film deleted");
    if (done) done();
    render();
    return true;
  }
  async function delCol(c, done) {
    if (!(await bloomConfirm('Koleksi "' + c.name + '" akan dihapus. Film di dalamnya tetap tersimpan di library.', { title: "Hapus koleksi?" }))) return false;
    S.items.forEach(function (i) { i.cols = (i.cols || []).filter(function (id) { return id !== c.id; }); });
    S.cols = S.cols.filter(function (x) { return x.id !== c.id; });
    delete P["c" + c.id];
    if (save()) toast("Collection deleted");
    if (ui.col === c.id) ui.col = null;
    if (done) done();
    render();
    return true;
  }

  // ===== menu cepat (titik tiga) =====
  function quickMenu(it) {
    modal(function (s, close) {
      s.appendChild(el("h2", "", it.title));
      s.appendChild(el("label", "", "Status"));
      var cs = el("div", "ff-chs");
      STATUS.forEach(function (k) {
        var b = el("button", "ff-ch st-" + k + (it.status === k ? " on" : ""), SLAB[k]);
        b.addEventListener("click", function () { close(); setStatus(it, k); });
        cs.appendChild(b);
      });
      s.appendChild(cs);
      var a = el("div", "ff-acts");
      var f = el("button", "ff-btn soft", it.fav ? "♥ Unfavorite" : "♡ Favorite");
      f.addEventListener("click", function () { close(); toggleFav(it); });
      var e = el("button", "ff-btn soft", "Edit");
      e.addEventListener("click", function () { close(); openForm(it); });
      var d = el("button", "ff-btn dng", "Delete");
      d.addEventListener("click", async function () { close(); await delItem(it); });
      a.appendChild(f); a.appendChild(e); a.appendChild(d); s.appendChild(a);
    });
  }

  // ===== kartu poster =====
  function card(it, opt) {
    opt = opt || {};
    var c = el("div", "ff-card"), p = posterNode(it);
    p.appendChild(chip(it.status));
    if (it.fav) p.appendChild(el("span", "ff-heart", "♥"));
    p.addEventListener("click", function () { openDetail(it.id); });
    c.appendChild(p);
    var dots = el("button", "ff-dots", "⋯"); dots.setAttribute("aria-label", "Actions");
    dots.addEventListener("click", function (e) { e.stopPropagation(); quickMenu(it); });
    c.appendChild(dots);
    c.appendChild(el("p", "ff-ti", it.title));
    c.appendChild(el("p", "ff-mt", metaLine(it)));
    if (it.rating) c.appendChild(el("p", "ff-mt ff-star", stars(it.rating)));
    if (opt.cols !== false) { var cn = colNames(it); if (cn.length) c.appendChild(el("p", "ff-mt", cn[0] + (cn.length > 1 ? " +" + (cn.length - 1) : ""))); }
    if (opt.date && it.watched) c.appendChild(el("p", "ff-mt", fmtDate(it.watched)));
    return c;
  }
  function rowItem(it) {
    var r = el("div", "ff-row"), p = posterNode(it), b = el("div", "ff-bd");
    p.addEventListener("click", function () { openDetail(it.id); });
    b.addEventListener("click", function () { openDetail(it.id); });
    b.appendChild(el("p", "ff-ti", (it.fav ? "♥ " : "") + it.title));
    var m = metaLine(it); if (it.genres && it.genres.length) m += " · " + it.genres.slice(0, 2).join(", ");
    b.appendChild(el("p", "ff-mt", m));
    var cn = colNames(it); if (cn.length) b.appendChild(el("p", "ff-mt", cn.join(", ")));
    var line = el("p", "ff-mt"); line.appendChild(chip(it.status));
    if (it.rating) { var st2 = el("span", "ff-star", "  " + stars(it.rating)); line.appendChild(st2); }
    if (it.watched) line.appendChild(document.createTextNode("  " + fmtDate(it.watched)));
    b.appendChild(line);
    var d = el("button", "ff-dots", "⋯"); d.addEventListener("click", function () { quickMenu(it); });
    r.appendChild(p); r.appendChild(b); r.appendChild(d);
    return r;
  }

  // ===== detail film =====
  function openDetail(id) {
    var it = itemById(id); if (!it) return;
    modal(function (s, close) {
      var h = el("div", "ff-dh"), p = posterNode(it), b = el("div");
      if (P[it.id]) p.addEventListener("click", function () { bigPoster(P[it.id]); });
      h.appendChild(p);
      b.appendChild(el("h2", "", it.title));
      var line = el("p", "ff-mt", metaLine(it)); b.appendChild(line);
      var cp = el("p", "ff-mt"); cp.appendChild(chip(it.status)); b.appendChild(cp);
      if (it.genres && it.genres.length) b.appendChild(el("p", "ff-fact", it.genres.join(" · ")));
      h.appendChild(b); s.appendChild(h);

      s.appendChild(el("label", "", "My rating"));
      var rt = el("div", "ff-stars");
      for (var i = 1; i <= 5; i++) (function (n) {
        var sb = el("button", it.rating >= n ? "on" : "", "★");
        sb.addEventListener("click", function () { it.rating = it.rating === n ? 0 : n; save(); close(); render(); openDetail(id); });
        rt.appendChild(sb);
      })(i);
      s.appendChild(rt);

      var f = el("p", "ff-fact");
      function fact(k, v) { if (!v) return; var r = el("div"); r.innerHTML = ""; r.appendChild(el("b", "", k + ": ")); r.appendChild(document.createTextNode(v)); f.appendChild(r); }
      fact("Watched on", it.watched ? fmtDate(it.watched) : "");
      var cn = colNames(it); fact("Collections", cn.join(", "));
      fact("Added", it.added ? fmtDate(new Date(it.added).toISOString().slice(0, 10)) : "");
      if (it.type === "series") {
        var stx = serText(it); fact("Progress", stx);
        var s2 = it.series || {}; if (+s2.te) fact("Episodes", (s2.ew || 0) + " / " + s2.te);
      }
      if (f.childNodes.length) s.appendChild(f);
      var pc = it.type === "series" ? pct(it) : null;
      if (pc !== null) { var bar = el("div", "ff-bar"), bi = el("i"); bi.style.width = pc + "%"; bar.appendChild(bi); s.appendChild(bar); s.appendChild(el("p", "ff-mt", pc + "% watched")); }
      if (it.note) s.appendChild(el("div", "ff-note", it.note));

      var a = el("div", "ff-acts");
      var ed = el("button", "ff-btn", "Edit Film"); ed.addEventListener("click", function () { close(); openForm(it); });
      var cs = el("button", "ff-btn soft", "Change Status"); cs.addEventListener("click", function () { close(); quickMenu(it); });
      a.appendChild(ed); a.appendChild(cs); s.appendChild(a);
      var a2 = el("div", "ff-acts");
      var fv = el("button", "ff-btn soft", it.fav ? "♥ In Favorites" : "♡ Add to Favorites"); fv.addEventListener("click", function () { close(); toggleFav(it); });
      var dl = el("button", "ff-btn dng", "Delete Film"); dl.addEventListener("click", async function () { await delItem(it, close); });
      a2.appendChild(fv); a2.appendChild(dl); s.appendChild(a2);
      var cl = el("button", "ff-btn soft", "Close"); cl.style.cssText = "width:100%;margin-top:8px"; cl.addEventListener("click", close); s.appendChild(cl);
    });
  }

  // ===== poster: kecilkan gambar =====
  function shrinkPoster(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var sc = Math.min(1, 420 / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.width * sc)); c.height = Math.max(1, Math.round(im.height * sc));
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.74));
      };
      im.onerror = function () { cb(null); };
      im.src = r.result;
    };
    r.onerror = function () { cb(null); };
    r.readAsDataURL(file);
  }

  // ===== form tambah / edit =====
  function openForm(it, pre) {
    var d = it ? JSON.parse(JSON.stringify(it)) : { title: "", year: "", type: "movie", status: "watchlist", genres: [], cols: [], rating: 0, fav: false, watched: "", note: "", series: {} };
    if (pre) for (var k in pre) d[k] = pre[k];
    d.series = d.series || {}; d.genres = d.genres || []; d.cols = d.cols || [];
    var poster = it ? P[it.id] : null, posterChanged = false;
    modal(function (s, close) {
      s.appendChild(el("h2", "", it ? "Edit Film" : "Add Film"));
      // poster
      var pp = el("div", "ff-pp"), pv = el("div", "ff-pv"), pr = el("div");
      var fi = el("input"); fi.type = "file"; fi.accept = "image/*"; fi.hidden = true;
      function drawPv() { pv.style.backgroundImage = poster ? 'url("' + poster + '")' : ""; pv.textContent = poster ? "" : "🎬"; }
      drawPv();
      var up = el("button", "ff-btn soft", "Upload poster"), rm = el("button", "ff-btn soft", "Remove"); rm.style.marginTop = "6px";
      up.addEventListener("click", function () { fi.click(); });
      rm.addEventListener("click", function () { poster = null; posterChanged = true; drawPv(); });
      pv.addEventListener("click", function () { fi.click(); });
      fi.addEventListener("change", function () {
        var f = fi.files && fi.files[0]; fi.value = ""; if (!f) return;
        shrinkPoster(f, function (u) { if (u) { poster = u; posterChanged = true; drawPv(); } else toast("Could not read that image"); });
      });
      pr.appendChild(up); pr.appendChild(document.createElement("br")); pr.appendChild(rm);
      var fv = el("button", "ff-fav" + (d.fav ? " on" : ""), d.fav ? "♥" : "♡"); fv.style.marginTop = "10px"; fv.setAttribute("aria-label", "Favorite");
      fv.addEventListener("click", function () { d.fav = !d.fav; fv.classList.toggle("on", d.fav); fv.textContent = d.fav ? "♥" : "♡"; });
      pr.appendChild(document.createElement("br")); pr.appendChild(fv);
      pp.appendChild(pv); pp.appendChild(pr); pp.appendChild(fi); s.appendChild(pp);

      s.appendChild(el("label", "", "Title *"));
      var ti = el("input", "ff-in"); ti.type = "text"; ti.placeholder = "e.g. Spirited Away"; ti.value = d.title; s.appendChild(ti);
      var r1 = el("div", "ff-row2");
      var w1 = el("div"), w2 = el("div");
      w1.appendChild(el("label", "", "Year")); var yi = el("input", "ff-in"); yi.type = "number"; yi.placeholder = "2001"; yi.value = d.year || ""; w1.appendChild(yi);
      w2.appendChild(el("label", "", "Type")); var tc = el("div", "ff-chs");
      var tb = {};
      ["movie", "series"].forEach(function (k) {
        var b = el("button", "ff-ch" + (d.type === k ? " on" : ""), k === "movie" ? "Movie" : "Series");
        b.addEventListener("click", function () { d.type = k; Object.keys(tb).forEach(function (x) { tb[x].classList.toggle("on", x === k); }); ser.hidden = k !== "series"; });
        tb[k] = b; tc.appendChild(b);
      });
      w2.appendChild(tc); r1.appendChild(w1); r1.appendChild(w2); s.appendChild(r1);

      s.appendChild(el("label", "", "Status"));
      var sc = el("div", "ff-chs"), sb = {};
      STATUS.forEach(function (k) {
        var b = el("button", "ff-ch st-" + k + (d.status === k ? " on" : ""), SLAB[k]);
        b.addEventListener("click", function () {
          d.status = k; Object.keys(sb).forEach(function (x) { sb[x].classList.toggle("on", x === k); });
          wd.hidden = k !== "watched";
          if (k === "watched" && !dt.value) dt.value = today();
        });
        sb[k] = b; sc.appendChild(b);
      });
      s.appendChild(sc);

      // tanggal tonton
      var wd = el("div"); wd.appendChild(el("label", "", "Date watched (optional)"));
      var dt = el("input", "ff-in"); dt.type = "date"; dt.value = d.watched || ""; wd.appendChild(dt); wd.hidden = d.status !== "watched"; s.appendChild(wd);

      // series
      var ser = el("div", "ff-ser"); ser.hidden = d.type !== "series";
      ser.appendChild(el("label", "", "Series progress (optional)"));
      var sf = {};
      function num(label, key) {
        var w = el("div"); w.appendChild(el("label", "", label)); var i = el("input", "ff-in"); i.type = "number"; i.min = "0"; i.value = d.series[key] || ""; sf[key] = i; w.appendChild(i); return w;
      }
      var sr1 = el("div", "ff-row2"); sr1.appendChild(num("Total seasons", "ss")); sr1.appendChild(num("Total episodes", "te"));
      var sr2 = el("div", "ff-row2"); sr2.appendChild(num("Current season", "cs")); sr2.appendChild(num("Last episode", "ce"));
      var sr3 = el("div", "ff-row2"); sr3.appendChild(num("Episodes watched", "ew"));
      ser.appendChild(sr1); ser.appendChild(sr2); ser.appendChild(sr3); s.appendChild(ser);

      // genre
      s.appendChild(el("label", "", "Genre"));
      var gc = el("div", "ff-chs");
      function drawGenres() {
        gc.innerHTML = "";
        var all = GENRES.concat(d.genres.filter(function (g) { return GENRES.indexOf(g) < 0; }));
        all.forEach(function (g) {
          var b = el("button", "ff-ch" + (d.genres.indexOf(g) >= 0 ? " on" : ""), g);
          b.addEventListener("click", function () {
            var i = d.genres.indexOf(g); if (i >= 0) d.genres.splice(i, 1); else d.genres.push(g); drawGenres();
          });
          gc.appendChild(b);
        });
      }
      drawGenres(); s.appendChild(gc);
      var gr = el("div", "ff-row2"); gr.style.marginTop = "8px";
      var gi = el("input", "ff-in"); gi.type = "text"; gi.placeholder = "Other genre…";
      var ga = el("button", "ff-btn soft", "+ Add"); ga.style.flex = "none";
      ga.addEventListener("click", function () {
        var v = gi.value.trim(); if (!v) return;
        if (d.genres.indexOf(v) < 0) d.genres.push(v); gi.value = ""; drawGenres();
      });
      gr.appendChild(gi); gr.appendChild(ga); s.appendChild(gr);

      // collections
      s.appendChild(el("label", "", "Collections"));
      var cc = el("div", "ff-chs");
      function drawCols() {
        cc.innerHTML = "";
        if (!S.cols.length) cc.appendChild(el("span", "ff-mt", "No collections yet. Create one below."));
        S.cols.forEach(function (c) {
          var b = el("button", "ff-ch" + (d.cols.indexOf(c.id) >= 0 ? " on" : ""), c.name);
          b.addEventListener("click", function () {
            var i = d.cols.indexOf(c.id); if (i >= 0) d.cols.splice(i, 1); else d.cols.push(c.id); drawCols();
          });
          cc.appendChild(b);
        });
      }
      drawCols(); s.appendChild(cc);
      var cr = el("div", "ff-row2"); cr.style.marginTop = "8px";
      var ci = el("input", "ff-in"); ci.type = "text"; ci.placeholder = "New collection name…";
      var ca = el("button", "ff-btn soft", "+ Create"); ca.style.flex = "none";
      ca.addEventListener("click", function () {
        var v = ci.value.trim(); if (!v) return;
        var c = { id: uid("c"), name: v, desc: "", color: COLORS[S.cols.length % COLORS.length], order: [] };
        S.cols.push(c); d.cols.push(c.id); ci.value = ""; drawCols();
      });
      cr.appendChild(ci); cr.appendChild(ca); s.appendChild(cr);

      // rating
      s.appendChild(el("label", "", "My rating (optional)"));
      var rt = el("div", "ff-stars");
      function drawRt() {
        rt.innerHTML = "";
        for (var i = 1; i <= 5; i++) (function (n) {
          var b = el("button", d.rating >= n ? "on" : "", "★");
          b.addEventListener("click", function () { d.rating = d.rating === n ? 0 : n; drawRt(); });
          rt.appendChild(b);
        })(i);
      }
      drawRt(); s.appendChild(rt);

      s.appendChild(el("label", "", "Short note (optional)"));
      var nt = el("textarea", "ff-ta"); nt.placeholder = "Just a quick note, not a review."; nt.value = d.note || ""; s.appendChild(nt);

      var a = el("div", "ff-acts");
      var sv = el("button", "ff-btn", "Save Film"), cn = el("button", "ff-btn soft", "Cancel");
      cn.addEventListener("click", close);
      sv.addEventListener("click", function () {
        var t = ti.value.trim(); if (!t) { ti.focus(); toast("Title is required"); return; }
        var rec = it || { id: uid("f"), added: Date.now() };
        rec.title = t; rec.year = yi.value ? +yi.value : ""; rec.type = d.type; rec.status = d.status;
        rec.genres = d.genres.slice(); rec.cols = d.cols.slice(); rec.rating = d.rating || 0; rec.fav = !!d.fav; rec.note = nt.value.trim();
        rec.watched = d.status === "watched" ? (dt.value || rec.watched || today()) : (dt.value || "");
        rec.series = {};
        if (d.type === "series") ["ss", "te", "cs", "ce", "ew"].forEach(function (k) { if (sf[k].value !== "") rec.series[k] = +sf[k].value; });
        if (!it) S.items.push(rec);
        if (posterChanged || (!it && poster)) { if (poster) P[rec.id] = poster; else delete P[rec.id]; }
        S.cols.forEach(function (c) {
          c.order = c.order || [];
          var has = rec.cols.indexOf(c.id) >= 0, pos = c.order.indexOf(rec.id);
          if (has && pos < 0) c.order.push(rec.id);
          if (!has && pos >= 0) c.order.splice(pos, 1);
        });
        if (!save()) { if (!it) S.items.pop(); return; }
        close(); toast(it ? "Film updated ✓" : "Film saved ✓"); render();
      });
      a.appendChild(sv); a.appendChild(cn); s.appendChild(a);
    });
  }

  // ===== form koleksi =====
  function openColForm(c) {
    var d = c ? { name: c.name, desc: c.desc || "", color: c.color || COLORS[0] } : { name: "", desc: "", color: COLORS[S.cols.length % COLORS.length] };
    var cover = c ? P["c" + c.id] : null, coverChanged = false;
    modal(function (s, close) {
      s.appendChild(el("h2", "", c ? "Edit Collection" : "Create Collection"));
      s.appendChild(el("label", "", "Name *"));
      var ni = el("input", "ff-in"); ni.type = "text"; ni.placeholder = "e.g. Marvel Cinematic Universe"; ni.value = d.name; s.appendChild(ni);
      if (!c) {
        var sg = el("div", "ff-chs"); sg.style.marginTop = "8px";
        SUGG.forEach(function (n) {
          var b = el("button", "ff-ch", n); b.addEventListener("click", function () { ni.value = n; });
          sg.appendChild(b);
        });
        s.appendChild(sg);
      }
      s.appendChild(el("label", "", "Description (optional)"));
      var di = el("textarea", "ff-ta"); di.value = d.desc; s.appendChild(di);
      s.appendChild(el("label", "", "Cover (optional)"));
      var pp = el("div", "ff-pp"), pv = el("div", "ff-pv"), fi = el("input"); fi.type = "file"; fi.accept = "image/*"; fi.hidden = true;
      pv.style.aspectRatio = "4 / 3"; pv.style.width = "130px";
      function drawPv() { pv.style.backgroundImage = cover ? 'url("' + cover + '")' : ""; pv.textContent = cover ? "" : "🖼"; }
      drawPv();
      var ub = el("button", "ff-btn soft", "Upload cover"), rb = el("button", "ff-btn soft", "Remove"); rb.style.marginTop = "6px";
      ub.addEventListener("click", function () { fi.click(); }); pv.addEventListener("click", function () { fi.click(); });
      rb.addEventListener("click", function () { cover = null; coverChanged = true; drawPv(); });
      fi.addEventListener("change", function () {
        var f = fi.files && fi.files[0]; fi.value = ""; if (!f) return;
        shrinkPoster(f, function (u) { if (u) { cover = u; coverChanged = true; drawPv(); } });
      });
      var rc = el("div"); rc.appendChild(ub); rc.appendChild(document.createElement("br")); rc.appendChild(rb);
      pp.appendChild(pv); pp.appendChild(rc); pp.appendChild(fi); s.appendChild(pp);
      s.appendChild(el("label", "", "Accent color (optional)"));
      var sw = el("div", "ff-sw");
      function drawSw() {
        sw.innerHTML = "";
        COLORS.forEach(function (k) {
          var b = el("button", d.color === k ? "on" : ""); b.style.background = k; b.setAttribute("aria-label", k);
          b.addEventListener("click", function () { d.color = k; drawSw(); }); sw.appendChild(b);
        });
      }
      drawSw(); s.appendChild(sw);
      var a = el("div", "ff-acts");
      var sv = el("button", "ff-btn", c ? "Save" : "Create"), cn = el("button", "ff-btn soft", "Cancel");
      cn.addEventListener("click", close);
      sv.addEventListener("click", function () {
        var n = ni.value.trim(); if (!n) { ni.focus(); toast("Name is required"); return; }
        var rec = c || { id: uid("c"), order: [] };
        rec.name = n; rec.desc = di.value.trim(); rec.color = d.color;
        if (!c) S.cols.push(rec);
        if (coverChanged || (!c && cover)) { if (cover) P["c" + rec.id] = cover; else delete P["c" + rec.id]; }
        if (!save()) { if (!c) S.cols.pop(); return; }
        close(); toast(c ? "Collection updated ✓" : "Collection created ✓"); render();
      });
      a.appendChild(sv); a.appendChild(cn); s.appendChild(a);
    });
  }

  // ===== pilih film untuk koleksi =====
  function openPicker(c) {
    modal(function (s, close) {
      s.appendChild(el("h2", "", "Add films to " + c.name));
      if (!S.items.length) {
        s.appendChild(el("p", "ff-mt", "Your library is empty. Add a film first."));
        var ab = el("button", "ff-btn", "+ Add Film"); ab.addEventListener("click", function () { close(); openForm(null, { cols: [c.id] }); });
        s.appendChild(ab); return;
      }
      var q = el("input", "ff-in"); q.type = "search"; q.placeholder = "Search…"; s.appendChild(q);
      var sel = {}; S.items.forEach(function (i) { sel[i.id] = (i.cols || []).indexOf(c.id) >= 0; });
      var pk = el("div", "ff-pk"); s.appendChild(pk);
      function draw() {
        pk.innerHTML = ""; var t = q.value.trim().toLowerCase();
        S.items.slice().sort(function (a, b) { return a.title < b.title ? -1 : 1; }).forEach(function (i) {
          if (t && i.title.toLowerCase().indexOf(t) < 0) return;
          var l = el("label", "ff-pr"), cb = el("input"); cb.type = "checkbox"; cb.checked = sel[i.id];
          cb.addEventListener("change", function () { sel[i.id] = cb.checked; });
          l.appendChild(cb); l.appendChild(posterNode(i)); l.appendChild(el("span", "", i.title + (i.year ? " (" + i.year + ")" : "")));
          pk.appendChild(l);
        });
      }
      q.addEventListener("input", draw); draw();
      var a = el("div", "ff-acts");
      var sv = el("button", "ff-btn", "Save"), nw = el("button", "ff-btn soft", "+ New film");
      nw.addEventListener("click", function () { close(); openForm(null, { cols: [c.id] }); });
      sv.addEventListener("click", function () {
        c.order = c.order || [];
        S.items.forEach(function (i) {
          i.cols = i.cols || []; var has = i.cols.indexOf(c.id) >= 0;
          if (sel[i.id] && !has) { i.cols.push(c.id); if (c.order.indexOf(i.id) < 0) c.order.push(i.id); }
          if (!sel[i.id] && has) { i.cols.splice(i.cols.indexOf(c.id), 1); c.order = c.order.filter(function (x) { return x !== i.id; }); }
        });
        if (save()) toast("Collection updated ✓"); close(); render();
      });
      a.appendChild(sv); a.appendChild(nw); s.appendChild(a);
    });
  }

  // ===== tampilan koleksi =====
  function colCover(c, items) {
    var v = el("div", "ff-cv"); v.style.setProperty("--ac", c.color || COLORS[0]);
    var cv = P["c" + c.id];
    if (cv) { v.classList.add("one"); v.style.backgroundImage = 'url("' + cv + '")'; return v; }
    var pics = items.filter(function (i) { return P[i.id]; }).slice(0, 4);
    if (pics.length >= 2) {
      pics.forEach(function (i) { var d = el("div"); d.style.backgroundImage = 'url("' + P[i.id] + '")'; v.appendChild(d); });
    } else if (pics.length === 1) { v.classList.add("one"); v.style.backgroundImage = 'url("' + P[pics[0].id] + '")'; }
    else { v.classList.add("one"); var l = el("div", "ff-cl", (c.name || "?").charAt(0).toUpperCase()); v.appendChild(l); }
    return v;
  }
  function colCard(c) {
    var items = itemsOfCol(c), w = items.filter(function (i) { return i.status === "watched"; }).length;
    var b = el("button", "ff-cc");
    b.appendChild(colCover(c, items));
    var inf = el("div", "ff-ci"); inf.appendChild(el("b", "", c.name));
    inf.appendChild(el("span", "", items.length + (items.length === 1 ? " film" : " films") + (items.length ? " · " + w + " watched" : "")));
    b.appendChild(inf);
    b.addEventListener("click", function () { ui.col = c.id; ui.edit = false; render(); });
    return b;
  }
  function renderColDetail(v) {
    var c = colById(ui.col);
    if (!c) { ui.col = null; return renderCollections(v); }
    var items = itemsOfCol(c), w = items.filter(function (i) { return i.status === "watched"; }).length;
    var wl = items.filter(function (i) { return i.status === "watchlist"; }).length;
    var p = items.length ? Math.round(w / items.length * 100) : 0;
    var top = el("div", "ff-top");
    var back = el("button", "ff-back", "← Collections"); back.addEventListener("click", function () { ui.col = null; ui.edit = false; render(); });
    var mn = el("button", "ff-back", "⋯"); mn.addEventListener("click", function () {
      modal(function (s, close) {
        s.appendChild(el("h2", "", c.name));
        var a = el("div", "ff-acts");
        var e = el("button", "ff-btn soft", "Edit"); e.addEventListener("click", function () { close(); openColForm(c); });
        var d = el("button", "ff-btn dng", "Delete"); d.addEventListener("click", async function () { await delCol(c, close); });
        a.appendChild(e); a.appendChild(d); s.appendChild(a);
      });
    });
    top.appendChild(back); top.appendChild(mn); v.appendChild(top);
    var hero = el("div", "ff-hero"); hero.appendChild(colCover(c, items));
    var hb = el("div"); hb.appendChild(el("h2", "", c.name));
    if (c.desc) hb.appendChild(el("p", "", c.desc));
    hb.appendChild(el("p", "ff-mt", items.length + " films · " + w + " watched · " + wl + " in watchlist"));
    hb.appendChild(el("p", "ff-ti", w + " / " + items.length + " watched"));
    var bar = el("div", "ff-bar"), bi = el("i"); bi.style.width = p + "%"; bi.style.background = c.color || ""; bar.appendChild(bi); hb.appendChild(bar);
    hb.appendChild(el("p", "ff-mt", p + "%"));
    hero.appendChild(hb); v.appendChild(hero);
    var tb = el("div", "ff-tool");
    var ad = el("button", "ff-btn", "+ Add films"); ad.addEventListener("click", function () { openPicker(c); });
    var ed = el("button", "ff-tg" + (ui.edit ? " on" : ""), ui.edit ? "Done" : "Reorder / Remove"); ed.addEventListener("click", function () { ui.edit = !ui.edit; render(); });
    tb.appendChild(ad); if (items.length) tb.appendChild(ed); v.appendChild(tb);
    if (!items.length) { v.appendChild(empty("This collection is empty", "Add films to start tracking your progress.", "+ Add films", function () { openPicker(c); })); return; }
    var g = el("div", "ff-grid");
    items.forEach(function (it, i) {
      var cd = card(it, { cols: false });
      if (ui.edit) {
        var rm = el("div", "ff-rm");
        var l = el("button", "", "◀"), x = el("button", "x", "✕"), r = el("button", "", "▶");
        function move(dx) {
          var ids = items.map(function (z) { return z.id; }), j = i + dx;
          if (j < 0 || j >= ids.length) return;
          var t = ids[i]; ids[i] = ids[j]; ids[j] = t; c.order = ids; save(); render();
        }
        l.addEventListener("click", function () { move(-1); }); r.addEventListener("click", function () { move(1); });
        x.addEventListener("click", function () {
          it.cols = (it.cols || []).filter(function (id) { return id !== c.id; });
          c.order = (c.order || []).filter(function (id) { return id !== it.id; });
          save(); toast("Removed from collection"); render();
        });
        rm.appendChild(l); rm.appendChild(x); rm.appendChild(r); cd.appendChild(rm);
      }
      g.appendChild(cd);
    });
    v.appendChild(g);
  }
  function renderCollections(v) {
    var top = el("div", "ff-sech"); top.appendChild(el("h2", "", S.cols.length + (S.cols.length === 1 ? " collection" : " collections")));
    var nb = el("button", "ff-btn", "+ Create Collection"); nb.addEventListener("click", function () { openColForm(null); });
    top.appendChild(nb); v.appendChild(top);
    if (!S.cols.length) { v.appendChild(empty("No collections yet", "Group your films by franchise, universe, studio or anything you like.", "+ Create Collection", function () { openColForm(null); })); return; }
    var g = el("div", "ff-cg"); S.cols.forEach(function (c) { g.appendChild(colCard(c)); }); v.appendChild(g);
  }

  // ===== daftar dengan filter, sort, tampilan =====
  function resetF() { ui.f = { type: "", genre: "", col: "", year: "", rating: "", status: "", fav: false }; ui.sort = "added"; }
  function filtered(base) {
    var q = ui.q.trim().toLowerCase(), f = ui.f;
    var list = S.items.filter(function (i) {
      if (!base(i)) return false;
      if (f.type && i.type !== f.type) return false;
      if (f.genre && (i.genres || []).indexOf(f.genre) < 0) return false;
      if (f.col && (i.cols || []).indexOf(f.col) < 0) return false;
      if (f.year && String(i.year) !== f.year) return false;
      if (f.rating && (i.rating || 0) < +f.rating) return false;
      if (f.status && i.status !== f.status) return false;
      if (f.fav && !i.fav) return false;
      if (q) {
        var hay = [i.title, i.year, (i.genres || []).join(" "), colNames(i).join(" ")].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var s = ui.sort;
    list.sort(function (a, b) {
      if (s === "title") return a.title.toLowerCase() < b.title.toLowerCase() ? -1 : 1;
      if (s === "yearNew") return (+b.year || 0) - (+a.year || 0);
      if (s === "yearOld") return (+a.year || 9999) - (+b.year || 9999);
      if (s === "rating") return (b.rating || 0) - (a.rating || 0);
      if (s === "watched") return String(b.watched || "").localeCompare(String(a.watched || "")) || b.added - a.added;
      return b.added - a.added;
    });
    return list;
  }
  function select(opts, val, onc) {
    var s = el("select", "ff-sel");
    opts.forEach(function (o) { var op = el("option", "", o[1]); op.value = o[0]; if (String(o[0]) === String(val)) op.selected = true; s.appendChild(op); });
    s.addEventListener("change", function () { onc(s.value); });
    return s;
  }
  function renderLibrary(v, title, base, opt) {
    opt = opt || {};
    var t1 = el("div", "ff-sech"); t1.appendChild(el("h2", "", title)); v.appendChild(t1);
    var years = {}, gset = {};
    S.items.filter(base).forEach(function (i) { if (i.year) years[i.year] = 1; (i.genres || []).forEach(function (g) { gset[g] = 1; }); });
    var tool = el("div", "ff-tool");
    var vb = el("button", "ff-tg", ui.view === "grid" ? "▦ Grid" : "☰ List");
    vb.addEventListener("click", function () { ui.view = ui.view === "grid" ? "list" : "grid"; render(); });
    tool.appendChild(vb);
    tool.appendChild(select([["added", "Newest added"], ["watched", "Recently watched"], ["title", "Title A–Z"], ["yearNew", "Year: newest"], ["yearOld", "Year: oldest"], ["rating", "Top rated"]], ui.sort, function (x) { ui.sort = x; render(); }));
    tool.appendChild(select([["", "All types"], ["movie", "Movies"], ["series", "Series"]], ui.f.type, function (x) { ui.f.type = x; render(); }));
    tool.appendChild(select([["", "All genres"]].concat(Object.keys(gset).sort().map(function (g) { return [g, g]; })), ui.f.genre, function (x) { ui.f.genre = x; render(); }));
    if (S.cols.length) tool.appendChild(select([["", "All collections"]].concat(S.cols.map(function (c) { return [c.id, c.name]; })), ui.f.col, function (x) { ui.f.col = x; render(); }));
    tool.appendChild(select([["", "Any year"]].concat(Object.keys(years).sort(function (a, b) { return b - a; }).map(function (y) { return [y, y]; })), ui.f.year, function (x) { ui.f.year = x; render(); }));
    tool.appendChild(select([["", "Any rating"], ["5", "★ 5"], ["4", "★ 4+"], ["3", "★ 3+"], ["2", "★ 2+"], ["1", "★ 1+"]], ui.f.rating, function (x) { ui.f.rating = x; render(); }));
    if (opt.status) tool.appendChild(select([["", "Any status"]].concat(STATUS.map(function (k) { return [k, SLAB[k]]; })), ui.f.status, function (x) { ui.f.status = x; render(); }));
    if (!opt.noFav) { var fg = el("button", "ff-tg" + (ui.f.fav ? " on" : ""), "♥ Favorites"); fg.addEventListener("click", function () { ui.f.fav = !ui.f.fav; render(); }); tool.appendChild(fg); }
    v.appendChild(tool);
    var list = filtered(base);
    v.appendChild(el("p", "ff-count", list.length + (list.length === 1 ? " title" : " titles")));
    if (!list.length) {
      var any = S.items.filter(base).length;
      if (any) v.appendChild(empty("Nothing matches", "Try clearing the search or filters.", "Clear filters", function () { resetF(); ui.q = ""; searchEl.value = ""; render(); }));
      else v.appendChild(opt.empty());
      return;
    }
    var box = el("div", ui.view === "grid" ? "ff-grid" : "ff-list");
    list.forEach(function (it) { box.appendChild(ui.view === "grid" ? card(it, { date: opt.date }) : rowItem(it)); });
    v.appendChild(box);
  }

  // ===== home =====
  function strip(v, title, list, build, more) {
    var sec = el("div", "ff-sec"), h = el("div", "ff-sech"); h.appendChild(el("h2", "", title));
    if (more) { var m = el("button", "ff-more", "See all →"); m.addEventListener("click", more); h.appendChild(m); }
    sec.appendChild(h);
    if (!list.length) sec.appendChild(el("p", "ff-mt", "Nothing here yet."));
    else { var s = el("div", "ff-strip"); list.forEach(function (x) { s.appendChild(build(x)); }); sec.appendChild(s); }
    v.appendChild(sec);
  }
  function renderHome(v) {
    function cnt(k) { return S.items.filter(function (i) { return i.status === k; }).length; }
    var sg = el("div", "ff-stats");
    [["Watched", cnt("watched"), "watched"], ["Watchlist", cnt("watchlist"), "watchlist"], ["Watching", cnt("watching"), null], ["Collections", S.cols.length, "collections"]].forEach(function (x) {
      var b = el("button", "ff-stat"); b.style.cssText = "font:inherit;color:inherit";
      b.appendChild(el("b", "", x[1])); b.appendChild(el("span", "", x[0]));
      b.addEventListener("click", function () {
        if (x[2]) { ui.tab = x[2]; ui.col = null; } else { ui.tab = "search"; ui.f.status = "watching"; }
        render();
      });
      sg.appendChild(b);
    });
    v.appendChild(sg);
    if (!S.items.length && !S.cols.length) {
      v.appendChild(empty("Your archive is empty", "Add your first film or series to start building your shelf.", "+ Add Film", function () { openForm(null); }));
      return;
    }
    var recent = S.items.slice().sort(function (a, b) { return b.added - a.added; }).slice(0, 10);
    strip(v, "Recently Added", recent, function (it) { return card(it); });
    var wt = S.items.filter(function (i) { return i.status === "watching"; });
    var sec = el("div", "ff-sec"), h = el("div", "ff-sech"); h.appendChild(el("h2", "", "Continue Watching")); sec.appendChild(h);
    if (!wt.length) sec.appendChild(el("p", "ff-mt", "Nothing in progress. Set a title to Watching and it shows up here."));
    wt.forEach(function (it) {
      var w = el("div", "ff-cw"), p = posterNode(it); p.addEventListener("click", function () { openDetail(it.id); });
      var b = el("div"); b.style.flex = "1"; b.style.minWidth = "0";
      b.appendChild(el("p", "ff-ti", it.title)); b.appendChild(el("p", "ff-mt", metaLine(it)));
      var sx = it.type === "series" ? serText(it) : ""; if (sx) b.appendChild(el("p", "ff-mt", sx));
      var pc = it.type === "series" ? pct(it) : null;
      if (pc !== null) { var bar = el("div", "ff-bar"), bi = el("i"); bi.style.width = pc + "%"; bar.appendChild(bi); b.appendChild(bar); b.appendChild(el("p", "ff-mt", pc + "%")); }
      var dn = el("button", "ff-tg", "✓ Done"); dn.style.marginTop = "6px"; dn.addEventListener("click", function () { setStatus(it, "watched"); });
      b.appendChild(dn);
      w.appendChild(p); w.appendChild(b); sec.appendChild(w);
    });
    v.appendChild(sec);
    if (S.cols.length) strip(v, "Featured Collections", S.cols.slice(0, 8), colCard, function () { ui.tab = "collections"; render(); });
    var rw = S.items.filter(function (i) { return i.status === "watched"; }).sort(function (a, b) { return String(b.watched || "").localeCompare(String(a.watched || "")) || b.added - a.added; }).slice(0, 10);
    strip(v, "Recently Watched", rw, function (it) { return card(it, { date: true }); }, function () { ui.tab = "watched"; ui.sort = "watched"; render(); });
  }

  // ===== kerangka utama =====
  var top = el("div", "ff-top"), back = el("button", "ff-back", "← Myself"), addb = el("button", "ff-add", "+ Add Film");
  back.addEventListener("click", backToMyself);
  addb.addEventListener("click", function () { openForm(null); });
  top.appendChild(back); top.appendChild(addb); root.appendChild(top);
  root.appendChild(el("h1", "", "Film"));
  root.appendChild(el("p", "subtitle", "My Personal Film Archive. A little archive of stories I've watched."));
  searchEl = el("input", "ff-search"); searchEl.type = "search"; searchEl.placeholder = "Search title, year, genre or collection…";
  searchEl.addEventListener("input", function () { ui.q = searchEl.value; if (ui.q && ui.tab === "home") { ui.tab = "search"; } else if (!ui.q && ui.tab === "search") ui.tab = "home"; render(); });
  root.appendChild(searchEl);
  tabsEl = el("div", "ff-tabs"); root.appendChild(tabsEl);
  viewEl = el("div"); root.appendChild(viewEl);

  var tabBtns = {};
  TABS.forEach(function (t) {
    var b = el("button", "ff-tab"); b.appendChild(el("span", "", t[1])); b.appendChild(el("span", "", t[2]));
    b.addEventListener("click", function () { ui.tab = t[0]; ui.col = null; ui.edit = false; resetF(); render(); });
    tabsEl.appendChild(b); tabBtns[t[0]] = b;
  });

  var lastKey = "";
  function render() {
    Object.keys(tabBtns).forEach(function (k) { tabBtns[k].classList.toggle("on", k === ui.tab); });
    var key = ui.tab + "|" + ui.col;
    var v = el("div", key !== lastKey ? "ff-view" : ""); lastKey = key;
    var tab = ui.tab;
    if (tab === "home") renderHome(v);
    else if (tab === "search") renderLibrary(v, ui.q ? "Search results" : "All films", function () { return true; }, { status: true, empty: function () { return empty("No films yet", "Add one to get started.", "+ Add Film", function () { openForm(null); }); } });
    else if (tab === "watched") renderLibrary(v, "Watched", function (i) { return i.status === "watched"; }, { date: true, empty: function () { return empty("Nothing watched yet", "Mark a film as Watched and it will live here.", "+ Add Film", function () { openForm(null, { status: "watched" }); }); } });
    else if (tab === "watchlist") renderLibrary(v, "Watchlist", function (i) { return i.status === "watchlist"; }, { empty: function () { return empty("Your next story is waiting.", "Add films and series you want to watch.", "+ Add to Watchlist", function () { openForm(null, { status: "watchlist" }); }); } });
    else if (tab === "collections") { if (ui.col) renderColDetail(v); else renderCollections(v); }
    else if (tab === "favorites") renderLibrary(v, "Favorites", function (i) { return i.fav; }, { noFav: true, status: true, empty: function () { return empty("No favorites yet", "Tap the heart on a film to keep it here.", null); } });
    viewEl.innerHTML = ""; viewEl.appendChild(v);
  }

  // ===== sambung kartu Film di halaman Myself =====
  function isFilmCard(n) {
    var t = (n.textContent || "").replace(/^[^A-Za-z]+/, "");
    return t.indexOf("Film") === 0 && t.length < 300;
  }
  document.addEventListener("click", function (e) {
    var m = document.getElementById("page-myself");
    if (!m || !e.target || !m.contains(e.target)) return;
    var n = e.target;
    while (n && n !== m) {
      if (n.nodeType === 1 && isFilmCard(n)) {
        var b = e.target.closest ? e.target.closest("button, a") : null;
        var wl = b && /Watchlist/i.test(b.textContent || "");
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        resetF(); ui.q = ""; searchEl.value = "";
        openFilm(wl ? "watchlist" : "home");
        return;
      }
      n = n.parentNode;
    }
  }, true);

  load(); render();
  }
})();
