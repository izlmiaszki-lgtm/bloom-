/* Bloom - My Little Library: koleksi buku pribadi, dibuka dari kartu di halaman Myself.
   Data: localStorage "bloom_books" (daftar buku + cover terkompres) dan "bloom_book_goal" (target tahunan). */
(function () {
  "use strict";

  var KEY = "bloom_books";
  var GOAL_KEY = "bloom_book_goal";
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var TAPES = ["247 185 139", "249 187 208", "185 230 204", "182 215 244", "255 224 138", "205 184 240"];
  var STATUS = {
    want: { label: "Want to read", icon: "♡" },
    reading: { label: "Reading", icon: "📖" },
    done: { label: "Finished", icon: "✓" }
  };
  var filter = "all";

  // ===== Gaya =====
  var css = `
    #page-books > .chip { margin-bottom: 6px; }
    .bk-stats { margin: 8px 0 0; font-size: .8rem; font-weight: 700; }
    .bk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px 12px; margin-top: 8px; }
    .bk { cursor: pointer; min-width: 0; }
    .bk-cover { position: relative; aspect-ratio: 2 / 3; border: 2.5px solid var(--ink);
      border-radius: 8px 12px 12px 8px; box-shadow: 0 3px 0 var(--ink); background: var(--surface); }
    .bk-img { position: absolute; inset: 0; overflow: hidden; border-radius: 5px 9px 9px 5px;
      display: flex; align-items: center; justify-content: center; }
    .bk-img::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 7px;
      background: linear-gradient(90deg, rgba(0,0,0,.14), transparent); }
    .bk-img img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .bk-ph { font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 2.2rem; color: var(--ink); opacity: .7; }
    .bk-cover::before { content: ""; position: absolute; z-index: 2; top: -8px; left: 50%; width: 46%; height: 15px;
      transform: translateX(-50%) rotate(-4deg); border-radius: 3px; box-shadow: 0 1px 0 rgba(0,0,0,.1);
      background: repeating-linear-gradient(45deg, rgb(var(--tp) / .85) 0 6px, rgb(var(--tp) / .55) 6px 12px); }
    .bk-st { position: absolute; z-index: 2; right: -8px; bottom: -8px; width: 28px; height: 28px; border-radius: 50%;
      border: 2px solid var(--ink); display: flex; align-items: center; justify-content: center;
      font-size: .85rem; font-weight: 800; color: var(--ink); }
    .bk-done { background: var(--mint); } .bk-reading { background: var(--yellow); } .bk-want { background: var(--pink); }
    .bk-date { position: absolute; z-index: 2; left: -4px; bottom: 6px; background: var(--surface); color: var(--text);
      border: 1.5px solid var(--ink); border-radius: 8px; padding: 1px 6px; font-size: .62rem; font-weight: 800; }
    .bk-t { margin: 10px 0 0; font-weight: 800; font-size: .82rem; line-height: 1.25; overflow: hidden;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-word; }
    .bk-a { margin: 2px 0 0; color: var(--text-2); font-size: .72rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bk-r { margin: 2px 0 0; color: var(--mid); font-size: .75rem; letter-spacing: 1px; }
    .bk-empty { text-align: center; }
    .bk-empty .big { font-size: 2.6rem; margin: 0; }
    .lib-fab { position: fixed; right: 16px; bottom: 74px; z-index: 5; width: 48px; height: 48px; border-radius: 50%;
      border: 2.5px solid var(--ink); background: var(--peach); color: var(--on); font-size: 1.7rem; line-height: 1;
      box-shadow: 0 3px 0 var(--ink); }
    .lib-entry { display: flex; align-items: center; gap: 12px; cursor: pointer; margin-top: 4px; }
    .lib-em { font-size: 1.8rem; }
    .lib-tx { flex: 1; min-width: 0; }
    .lib-tx b { display: block; font-family: "Fredoka", sans-serif; font-size: 1.05rem; }
    .lib-tx span { font-size: .8rem; }
    .lib-go { font-size: 1.5rem; font-weight: 800; }
    .bk-top { display: flex; gap: 14px; align-items: center; margin-top: 8px; }
    .bk-prev { width: 84px; flex: none; aspect-ratio: 2 / 3; border: 2.5px solid var(--ink); border-radius: 8px 12px 12px 8px;
      overflow: hidden; background: var(--light-sage); display: flex; align-items: center; justify-content: center; font-size: 1.8rem; }
    .bk-prev img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .bk-side { flex: 1; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
    .bk-two { display: flex; gap: 10px; }
    .bk-two > div { flex: 1; min-width: 0; }
    .bk-stars { display: flex; gap: 4px; }
    .bk-star { background: none; border: none; font-size: 1.7rem; line-height: 1; color: var(--text-2); padding: 2px; }
    .bk-star.on { color: var(--mid); }
    .bk-del { color: var(--high); }
  `;
  var styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ===== Helper =====
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function btn(cls, text, fn) {
    var b = h("button", cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function today() { var d = new Date(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function shortDate(s) { if (!s) return ""; var p = s.split("-"); return +p[2] + " " + MON[+p[1] - 1]; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }

  function loadBooks() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function saveBooks(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }
  function getGoal() {
    try { var g = parseInt(localStorage.getItem(GOAL_KEY), 10); return g > 0 ? g : 12; }
    catch (e) { return 12; }
  }
  function setGoal(g) { try { localStorage.setItem(GOAL_KEY, String(g)); } catch (e) {} }

  function stats(books) {
    var y = String(new Date().getFullYear());
    var s = { year: 0, pages: 0, reading: 0, total: 0 };
    books.forEach(function (b) {
      if (b.status === "reading") s.reading++;
      if (b.status === "done") {
        s.total++;
        if ((b.end || "").slice(0, 4) === y) { s.year++; s.pages += b.pages || 0; }
      }
    });
    return s;
  }

  // Cover: dikecilkan dan dikompres supaya hemat penyimpanan; file asli tidak diubah
  function compress(file, cb) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var r = Math.min(300 / img.width, 450 / img.height, 1);
      var w = Math.max(1, Math.round(img.width * r));
      var ht = Math.max(1, Math.round(img.height * r));
      var c = document.createElement("canvas");
      c.width = w; c.height = ht;
      c.getContext("2d").drawImage(img, 0, 0, w, ht);
      URL.revokeObjectURL(url);
      cb(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = function () { URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }

  // ===== Sheet (form) =====
  var ov = null;
  function show(node) {
    if (!ov) {
      ov = h("div", "overlay bk-ov");
      ov.hidden = true;
      ov.addEventListener("click", function (e) { if (e.target === ov) closeSheet(); });
      document.body.appendChild(ov);
    }
    ov.innerHTML = "";
    var s = h("div", "sheet");
    s.appendChild(node);
    ov.appendChild(s);
    ov.hidden = false;
  }
  function closeSheet() { if (ov) ov.hidden = true; }

  // ===== Halaman buku =====
  var page = h("main", "page");
  page.id = "page-books";
  page.hidden = true;
  document.body.appendChild(page);

  function tile(b) {
    var t = h("div", "bk");
    t.setAttribute("role", "button");
    t.tabIndex = 0;

    var cover = h("div", "bk-cover");
    cover.style.setProperty("--tp", TAPES[(b.id + 2) % TAPES.length]);
    var img = h("div", "bk-img");
    if (b.cover) {
      var im = document.createElement("img");
      im.src = b.cover;
      im.alt = "";
      img.appendChild(im);
    } else {
      img.style.background = "rgb(" + TAPES[b.id % TAPES.length] + ")";
      img.appendChild(h("span", "bk-ph", (b.title || "?").charAt(0).toUpperCase()));
    }
    cover.appendChild(img);

    var d = b.status === "done" ? b.end : b.status === "reading" ? b.start : "";
    if (d) cover.appendChild(h("span", "bk-date", shortDate(d)));
    var st = STATUS[b.status] || STATUS.want;
    cover.appendChild(h("span", "bk-st bk-" + (STATUS[b.status] ? b.status : "want"), st.icon));
    t.appendChild(cover);

    t.appendChild(h("p", "bk-t", b.title));
    if (b.author) t.appendChild(h("p", "bk-a", b.author));
    if (b.rating > 0) t.appendChild(h("p", "bk-r", "★".repeat(b.rating)));

    t.addEventListener("click", function () { openForm(b.id); });
    t.addEventListener("keydown", function (e) { if (e.key === "Enter") openForm(b.id); });
    return t;
  }

  function renderPage() {
    var books = loadBooks();
    var s = stats(books);
    var goal = getGoal();
    page.innerHTML = "";

    page.appendChild(btn("chip", "← Myself", function () { showPage("myself"); }));
    page.appendChild(h("h1", "greeting", "My Little Library"));
    page.appendChild(h("p", "subtitle", "Every book is a little treasure."));

    // Reading tracker
    var card = h("section", "card c-mint");
    var top = h("div", "prog-top");
    top.appendChild(h("span", "", new Date().getFullYear() + " reading goal"));
    top.appendChild(btn("linkbtn", "Edit goal", openGoal));
    card.appendChild(top);
    var row = h("div", "prog-row");
    var big = h("b", "", s.year + " / " + goal);
    big.style.minWidth = "92px";
    big.style.fontSize = "1.5rem";
    var bar = h("div", "bar");
    var fill = document.createElement("i");
    fill.style.width = Math.min(100, Math.round((s.year / goal) * 100)) + "%";
    bar.appendChild(fill);
    row.appendChild(big);
    row.appendChild(bar);
    card.appendChild(row);
    card.appendChild(h("p", "bk-stats",
      "📄 " + s.pages.toLocaleString() + " pages this year  ·  📖 " + s.reading + " reading  ·  ✓ " + s.total + " finished in total"));
    page.appendChild(card);

    if (books.length === 0) {
      var em = h("section", "card c-pink bk-empty");
      em.appendChild(h("p", "big", "📚"));
      em.appendChild(h("h2", "", "Your shelf is waiting"));
      em.appendChild(h("p", "empty", "Add a book and it becomes part of your little library."));
      var first = btn("btn-main", "Add your first book", function () { openForm(null); });
      first.style.marginTop = "10px";
      em.appendChild(first);
      page.appendChild(em);
      return;
    }

    // Filter status
    var chips = h("div", "chips");
    [["all", "All"], ["reading", "Reading"], ["done", "Finished"], ["want", "Want to read"]].forEach(function (f) {
      chips.appendChild(btn("chip" + (filter === f[0] ? " active" : ""), f[1], function () {
        filter = f[0];
        renderPage();
      }));
    });
    page.appendChild(chips);

    // Rak buku
    var list = books.filter(function (b) { return filter === "all" || b.status === filter; })
      .sort(function (a, b) { return (b.added || 0) - (a.added || 0); });
    if (list.length === 0) {
      page.appendChild(h("p", "empty", "Nothing on this shelf yet."));
    } else {
      var grid = h("div", "bk-grid");
      list.forEach(function (b) { grid.appendChild(tile(b)); });
      page.appendChild(grid);
    }

    var fab = btn("lib-fab", "+", function () { openForm(null); });
    fab.setAttribute("aria-label", "Add a book");
    page.appendChild(fab);
  }

  // ===== Target tahunan =====
  function openGoal() {
    var wrap = h("div");
    wrap.appendChild(h("h2", "", "Reading goal"));
    wrap.appendChild(h("p", "subtitle", "How many books would you like to read this year?"));
    var inp = h("input", "capture");
    inp.type = "number";
    inp.inputMode = "numeric";
    inp.min = "1";
    inp.max = "999";
    inp.value = String(getGoal());
    wrap.appendChild(inp);
    var row = h("div", "row");
    row.appendChild(btn("btn-main", "Save", function () {
      var g = parseInt(inp.value, 10);
      if (g > 0) setGoal(Math.min(g, 999));
      closeSheet();
      refresh();
    }));
    row.appendChild(btn("btn-main btn-soft", "Cancel", closeSheet));
    wrap.appendChild(row);
    show(wrap);
    inp.focus();
  }

  // ===== Tambah / edit buku =====
  function openForm(id) {
    var cur = id ? loadBooks().filter(function (b) { return b.id === id; })[0] : null;
    var f = cur ? Object.assign({}, cur)
      : { id: Date.now(), title: "", author: "", status: "want", pages: 0, start: "", end: "", rating: 0, cover: "", added: Date.now() };

    var wrap = h("div");
    wrap.appendChild(h("h2", "", cur ? "Edit book" : "Add a book"));

    // Cover
    var top = h("div", "bk-top");
    var prev = h("div", "bk-prev");
    var side = h("div", "bk-side");
    var file = document.createElement("input");
    file.type = "file";
    file.accept = "image/*";
    file.hidden = true;
    var pick = btn("chip", "", function () { file.click(); });
    var rm = btn("linkbtn", "Remove cover", function () { f.cover = ""; drawPrev(); });
    function drawPrev() {
      prev.innerHTML = "";
      if (f.cover) {
        var im = document.createElement("img");
        im.src = f.cover;
        im.alt = "";
        prev.appendChild(im);
      } else {
        prev.textContent = "📚";
      }
      pick.textContent = f.cover ? "Change cover" : "📷 Add cover";
      rm.hidden = !f.cover;
    }
    side.appendChild(pick);
    side.appendChild(rm);
    side.appendChild(file);
    top.appendChild(prev);
    top.appendChild(side);
    wrap.appendChild(top);

    var msg = h("p", "msg", "");
    file.addEventListener("change", function () {
      var fl = file.files && file.files[0];
      if (!fl) return;
      msg.textContent = "";
      compress(fl, function (data) {
        if (!data) { msg.textContent = "Couldn't read that photo. Try another one."; return; }
        f.cover = data;
        drawPrev();
      });
      file.value = "";
    });

    wrap.appendChild(h("label", "", "Title"));
    var tIn = h("input", "capture");
    tIn.type = "text";
    tIn.maxLength = 80;
    tIn.placeholder = "e.g. Laskar Pelangi";
    tIn.value = f.title;
    wrap.appendChild(tIn);

    wrap.appendChild(h("label", "", "Author"));
    var aIn = h("input", "capture");
    aIn.type = "text";
    aIn.maxLength = 60;
    aIn.placeholder = "e.g. Andrea Hirata";
    aIn.value = f.author;
    wrap.appendChild(aIn);

    // Status
    wrap.appendChild(h("label", "", "Reading status"));
    var stBox = h("div", "chips");
    var sIn = h("input", "capture");
    var eIn = h("input", "capture");
    function drawStatus() {
      stBox.innerHTML = "";
      ["want", "reading", "done"].forEach(function (k) {
        stBox.appendChild(btn("chip" + (f.status === k ? " active" : ""), STATUS[k].label, function () {
          f.status = k;
          if (k === "reading" && !sIn.value) sIn.value = today();
          if (k === "done" && !eIn.value) eIn.value = today();
          drawStatus();
        }));
      });
    }
    wrap.appendChild(stBox);

    wrap.appendChild(h("label", "", "Pages (optional)"));
    var pIn = h("input", "capture");
    pIn.type = "number";
    pIn.inputMode = "numeric";
    pIn.placeholder = "320";
    pIn.value = f.pages ? String(f.pages) : "";
    wrap.appendChild(pIn);

    // Tanggal
    var two = h("div", "bk-two");
    var c1 = h("div");
    var c2 = h("div");
    c1.appendChild(h("label", "", "Started"));
    c2.appendChild(h("label", "", "Finished"));
    sIn.type = "date";
    sIn.value = f.start;
    eIn.type = "date";
    eIn.value = f.end;
    c1.appendChild(sIn);
    c2.appendChild(eIn);
    two.appendChild(c1);
    two.appendChild(c2);
    wrap.appendChild(two);
    drawStatus();

    // Rating (opsional)
    wrap.appendChild(h("label", "", "Rating (optional)"));
    var stars = h("div", "bk-stars");
    function drawStars() {
      stars.innerHTML = "";
      for (var i = 1; i <= 5; i++) {
        (function (n) {
          var s = btn("bk-star" + (n <= f.rating ? " on" : ""), n <= f.rating ? "★" : "☆", function () {
            f.rating = f.rating === n ? 0 : n;
            drawStars();
          });
          s.setAttribute("aria-label", n + " star" + (n === 1 ? "" : "s"));
          stars.appendChild(s);
        })(i);
      }
    }
    drawStars();
    wrap.appendChild(stars);

    wrap.appendChild(msg);

    function doSave() {
      var title = tIn.value.trim();
      if (!title) { msg.textContent = "Give your book a title 🌱"; tIn.focus(); return; }
      f.title = title;
      f.author = aIn.value.trim();
      f.pages = parseInt(pIn.value, 10) || 0;
      f.start = sIn.value;
      f.end = eIn.value;
      if (f.status === "done" && !f.end) f.end = today();
      if (f.status === "reading" && !f.start) f.start = today();

      var list = loadBooks();
      if (cur) {
        list = list.map(function (b) { return b.id === f.id ? f : b; });
      } else {
        list.push(f);
      }
      if (!saveBooks(list)) {
        msg.textContent = "Storage is full. Try a smaller cover or remove a book.";
        return;
      }
      closeSheet();
      refresh();
    }

    var row = h("div", "row");
    row.appendChild(btn("btn-main", "Save", doSave));
    row.appendChild(btn("btn-main btn-soft", "Cancel", closeSheet));
    wrap.appendChild(row);

    if (cur) {
      wrap.appendChild(btn("linkbtn bk-del", "Remove this book", async function () {
        if (!(await bloomConfirm("Buku ini akan dihapus dari perpustakaanmu.", { title: "Hapus buku?" }))) return;
        saveBooks(loadBooks().filter(function (b) { return b.id !== cur.id; }));
        closeSheet();
        refresh();
      }));
    }

    drawPrev();
    show(wrap);
  }

  // ===== Kartu masuk di halaman Myself =====
  var entry = h("div", "card c-pink lib-entry");
  entry.setAttribute("role", "button");
  entry.tabIndex = 0;
  var em = h("span", "lib-em", "📚");
  var tx = h("div", "lib-tx");
  var etitle = h("b", "", "My Little Library");
  var esub = h("span", "", "");
  tx.appendChild(etitle);
  tx.appendChild(esub);
  entry.appendChild(em);
  entry.appendChild(tx);
  entry.appendChild(h("span", "lib-go", "›"));
  entry.addEventListener("click", function () { showPage("books"); });
  entry.addEventListener("keydown", function (e) { if (e.key === "Enter") showPage("books"); });

  function updateEntry() {
    var books = loadBooks();
    var s = stats(books);
    esub.textContent = books.length === 0
      ? "Start your collection"
      : plural(books.length, "book") + " · " + s.year + " finished this year";
  }

  function refresh() {
    renderPage();
    updateEntry();
  }

  var my = document.getElementById("page-myself");
  if (my) {
    var sub = my.querySelector(".subtitle");
    if (sub) sub.insertAdjacentElement("afterend", entry);
    else my.appendChild(entry);
  }

  // ===== Sambungkan ke navigasi =====
  if (typeof window.showPage === "function") {
    var baseShow = window.showPage;
    window.showPage = function (name) {
      baseShow(name);
      if (name === "books") {
        document.querySelectorAll(".nav button").forEach(function (b) {
          b.classList.toggle("active", b.dataset.page === "myself");
        });
        renderPage();
      }
      if (name === "myself") updateEntry();
    };
  }

  updateEntry();
})();
