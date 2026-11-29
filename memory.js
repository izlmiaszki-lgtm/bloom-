/* Bloom Memory: jurnal foto (Monthly / Yearly) + Notes lama.
   Dimuat SETELAH notes.js. Data: localStorage "bloom_memories" (ikut backup.js otomatis). */
(function () {
  var KEY = "bloom_memories";
  var page = document.getElementById("page-memory");
  if (!page) return;
  var HUES = ["--sky", "--pink", "--mint", "--peach", "--yellow", "--sky", "--pink", "--mint", "--peach", "--yellow", "--sky", "--pink"];
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function $(s, r) { return (r || document).querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function getMem() {
    try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function setMem(l) {
    try { localStorage.setItem(KEY, JSON.stringify(l)); return true; }
    catch (e) { alert("Penyimpanan HP penuh. Hapus beberapa kenangan atau simpan backup dulu."); return false; }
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
    .mm-mhd { display: flex; align-items: center; justify-content: space-between; }
    .mm-mt { display: inline-block; border: 2.5px solid var(--ink); border-radius: 999px; padding: 1px 12px;
      font-family: "Fredoka", sans-serif; font-weight: 700; font-size: .95rem; color: var(--on); box-shadow: 0 2px 0 var(--ink); }
    .mm-col { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 8px 2px; padding: 10px 0 4px; }
    .mm-tile { flex: none; aspect-ratio: 1; padding: 0; margin: 0 3px; border: 2.5px solid var(--ink); border-radius: 6px;
      background-size: cover; background-position: center; box-shadow: inset 0 0 0 3px var(--surface), 0 3px 0 var(--ink); }
    .mm-tile.more { background: var(--light-sage); color: var(--primary); font-family: "Fredoka", sans-serif; font-weight: 700; box-shadow: 0 3px 0 var(--ink); }
    .mm-empty { display: block; width: 100%; margin-top: 8px; padding: 16px; text-align: center; background: none;
      border: 2px dashed var(--text-2); border-radius: 12px; color: var(--text-2); font-family: inherit; font-size: .85rem; }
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
    h.appendChild(p); h.appendChild(el("b", cls, title)); h.appendChild(n);
    return h;
  }

  // ===== Monthly =====
  function renderMonth() {
    var y = vm.y, m = vm.m, map = {};
    sorted(getMem()).forEach(function (x) { (map[x.date] = map[x.date] || []).push(x); });
    pm.innerHTML = "";
    var card = el("section", "card");
    card.appendChild(head(MONTHS[m] + " " + y, "", function () { shiftM(-1); }, function () { shiftM(1); }));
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
        var box = el("div", "mm-ph mm-n" + Math.min(list.length, 4));
        list.slice(0, 4).forEach(function (p, k) {
          var t = el("div"); bg(t, p.photo);
          if (list.length > 4 && k === 3) t.appendChild(el("span", "mm-more", "+" + (list.length - 3)));
          box.appendChild(t);
        });
        c.appendChild(box);
      }
      c.appendChild(el("span", "mm-d", d));
      c.addEventListener("click", function () { if (list) openViewer(list, 0); else openAdd(ds); });
      grid.appendChild(c);
    })(d);
    card.appendChild(grid);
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
  function renderYear() {
    py.innerHTML = "";
    var by = {};
    sorted(getMem()).forEach(function (x) { if (x.date.slice(0, 4) === String(vy)) (by[+x.date.slice(5, 7) - 1] = by[+x.date.slice(5, 7) - 1] || []).push(x); });
    var top = el("section", "card");
    top.appendChild(head(String(vy), "mm-year", function () { vy--; renderYear(); }, function () { vy++; renderYear(); }));
    py.appendChild(top);
    for (var mo = 0; mo < 12; mo++) (function (mo) {
      var list = by[mo] || [], sec = el("section", "card");
      var hd = el("div", "mm-mhd");
      var chip = el("span", "mm-mt", MONTHS[mo]); chip.style.background = "var(" + HUES[mo] + ")";
      hd.appendChild(chip); hd.appendChild(el("span", "small", list.length ? list.length + (list.length > 1 ? " memories" : " memory") : ""));
      sec.appendChild(hd);
      if (!list.length) {
        var em = el("button", "mm-empty", "🌱 Nothing here yet. Tap to add one.");
        em.addEventListener("click", function () { openAdd(defDate(vy, mo)); });
        sec.appendChild(em);
      } else {
        var col = el("div", "mm-col");
        list.slice(0, 8).forEach(function (p, i) {
          var h = (p.id % 97 + i * 7) % 97, w = [84, 100, 72][h % 3];
          var t = el("button", "mm-tile"); bg(t, p.photo);
          t.style.width = w + "px"; t.style.transform = "rotate(" + ((h % 9) - 4) + "deg)";
          t.setAttribute("aria-label", p.title || "Memory");
          t.addEventListener("click", function () { openViewer(list, i); });
          col.appendChild(t);
        });
        if (list.length > 8) {
          var mb = el("button", "mm-tile more", "+" + (list.length - 8)); mb.style.width = "72px";
          mb.addEventListener("click", function () { vm = { y: vy, m: mo }; setTab("month"); });
          col.appendChild(mb);
        }
        sec.appendChild(col);
      }
      py.appendChild(sec);
    })(mo);
  }

  // ===== Overlay, viewer, form =====
  function overlay() {
    var o = el("div", "overlay"); o.hidden = true;
    var s = el("div", "sheet"); o.appendChild(s);
    o.addEventListener("click", function (e) { if (e.target === o) o.hidden = true; });
    document.body.appendChild(o);
    return { o: o, s: s };
  }
  var V = overlay(), F = overlay(), C = overlay();

  function openViewer(list, i) {
    var p = list[i], s = V.s;
    s.innerHTML = "";
    var big = el("div", "mm-big"), img = el("img"); img.src = p.photo; img.alt = p.title || "Memory";
    big.appendChild(img); s.appendChild(big);
    if (list.length > 1) {
      var nv = el("div", "mm-nav");
      var pr = el("button", "cal-nav", "‹"), nx = el("button", "cal-nav", "›");
      pr.addEventListener("click", function () { openViewer(list, (i + list.length - 1) % list.length); });
      nx.addEventListener("click", function () { openViewer(list, (i + 1) % list.length); });
      nv.appendChild(pr); nv.appendChild(el("span", "", (i + 1) + " / " + list.length)); nv.appendChild(nx);
      s.appendChild(nv);
    }
    s.appendChild(el("h2", "", p.title || "Untitled"));
    s.appendChild(el("p", "mm-dt", longDate(p.date)));
    if (p.desc) s.appendChild(el("p", "mm-ds", p.desc));
    var row = el("div", "row");
    var ed = el("button", "btn-main", "Edit"), cl = el("button", "btn-main btn-soft", "Close");
    ed.addEventListener("click", function () { V.o.hidden = true; openForm(p, p.photo, p.date); });
    cl.addEventListener("click", function () { V.o.hidden = true; });
    row.appendChild(ed); row.appendChild(cl); s.appendChild(row);
    V.o.hidden = false;
  }

  // pilih sumber foto: kamera atau galeri
  var camIn = el("input"), galIn = el("input"), pendingDate = ymd(new Date());
  camIn.type = galIn.type = "file"; camIn.accept = galIn.accept = "image/*"; camIn.setAttribute("capture", "environment");
  camIn.hidden = galIn.hidden = true;
  document.body.appendChild(camIn); document.body.appendChild(galIn);
  [camIn, galIn].forEach(function (inp) {
    inp.addEventListener("change", function () {
      var f = inp.files && inp.files[0]; inp.value = "";
      if (!f) return;
      shrink(f, function (data) {
        if (!data) { alert("Foto tidak bisa dibaca. Coba foto lain."); return; }
        openForm(null, data, pendingDate);
      });
    });
  });
  function openAdd(date) {
    pendingDate = date || ymd(new Date());
    var s = C.s; s.innerHTML = "";
    s.appendChild(el("h2", "", "New memory"));
    s.appendChild(el("p", "small", "Pick a photo to keep with its story."));
    var a = el("button", "btn-main mm-pick", "📷 Take a photo"), b = el("button", "btn-main btn-soft mm-pick", "🖼️ Choose from gallery");
    b.style.width = "100%";
    var c = el("button", "linkbtn mm-pick", "Cancel");
    a.addEventListener("click", function () { C.o.hidden = true; camIn.click(); });
    b.addEventListener("click", function () { C.o.hidden = true; galIn.click(); });
    c.addEventListener("click", function () { C.o.hidden = true; });
    s.appendChild(a); s.appendChild(b); s.appendChild(c);
    C.o.hidden = false;
  }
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

  function openForm(mem, photo, date) {
    var s = F.s; s.innerHTML = "";
    s.appendChild(el("h2", "", mem ? "Edit memory" : "New memory"));
    var pv = el("div", "mm-big sm"), im = el("img"); im.src = photo; pv.appendChild(im); s.appendChild(pv);
    function field(label, node) { s.appendChild(el("label", "", label)); s.appendChild(node); return node; }
    var ti = el("input", "capture"); ti.type = "text"; ti.placeholder = "e.g. Sunday at the park"; ti.value = mem ? mem.title || "" : "";
    var ds = el("textarea", "capture"); ds.placeholder = "The story behind this photo..."; ds.value = mem ? mem.desc || "" : "";
    var dt = el("input", "capture"); dt.type = "date"; dt.value = date;
    field("Title (optional)", ti); field("Story", ds); field("Date", dt);
    var row = el("div", "row");
    var sv = el("button", "btn-main", "Save"), cn = el("button", "btn-main btn-soft", "Cancel");
    cn.addEventListener("click", function () { F.o.hidden = true; });
    sv.addEventListener("click", function () {
      if (!dt.value) { dt.focus(); return; }
      var all = getMem(), n = Date.now();
      if (mem) {
        all.forEach(function (x) { if (x.id === mem.id) { x.title = ti.value.trim(); x.desc = ds.value.trim(); x.date = dt.value; } });
      } else {
        all.push({ id: n, title: ti.value.trim(), desc: ds.value.trim(), date: dt.value, photo: photo, created: n });
      }
      if (!setMem(all)) return;
      F.o.hidden = true;
      vm = { y: +dt.value.slice(0, 4), m: +dt.value.slice(5, 7) - 1 }; vy = vm.y;
      render();
    });
    row.appendChild(sv); row.appendChild(cn); s.appendChild(row);
    if (mem) {
      var dl = el("button", "linkbtn mm-del", "Delete memory");
      dl.addEventListener("click", function () {
        if (!confirm("Delete this memory?")) return;
        if (!setMem(getMem().filter(function (x) { return x.id !== mem.id; }))) return;
        F.o.hidden = true; render();
      });
      s.appendChild(dl);
    }
    F.o.hidden = false;
  }

  // Dari Home, "Latest note" harus tetap membuka Notes
  var hn = document.getElementById("hm-note");
  if (hn) hn.addEventListener("click", function () { setTab("notes"); });

  setTab("month");
})();
