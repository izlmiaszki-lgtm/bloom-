/* Bloom Memory v2: jurnal foto (Monthly / Yearly) + Notes lama.
   Dimuat SETELAH notes.js. Data: localStorage "bloom_memories" (ikut backup.js otomatis). */
(function () {
  var my = document.getElementById("page-myself");
  if (!my || document.getElementById("mm-entry")) return;
  var c = document.createElement("section");
  c.className = "card c-pink"; c.id = "mm-entry";
  var h = document.createElement("h2"); h.textContent = "Memory 📸";
  var p = document.createElement("p"); p.id = "mm-entry-note"; p.className = "empty";
  p.style.color = "var(--on)"; p.style.marginBottom = "8px"; p.textContent = "Photos and the stories behind them. (memory.js v2)";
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
    pin: '<path d="M12 14v8" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="9" r="6" fill="var(--high)" stroke="var(--ink)" stroke-width="1.8"/>'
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
  window.bloomMemoryTab = setTab;
  setTab("month");
})();
} catch (err) {
  var ep = document.getElementById("mm-entry-note");
  if (ep) { ep.textContent = "Memory error: " + (err && err.message ? err.message : err); ep.style.fontWeight = "800"; }
}
