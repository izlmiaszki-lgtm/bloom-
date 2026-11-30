(function () {
  var KEY = "bloom_goals";
  var CATS = [
    { id: "education", label: "Education", icon: "🎓" },
    { id: "career", label: "Career", icon: "💼" },
    { id: "spiritual", label: "Spiritual", icon: "🌙" },
    { id: "health", label: "Health", icon: "💪" },
    { id: "finance", label: "Finance", icon: "💰" },
    { id: "growth", label: "Personal Growth", icon: "🌱" },
    { id: "hobbies", label: "Hobbies", icon: "🎨" }
  ];
  var LABEL = { annual: "Annual", monthly: "Monthly", weekly: "Weekly", someday: "Someday" };
  var RANK = { annual: 0, monthly: 1, weekly: 2, someday: 3 };
  var CHILD = { annual: "monthly", monthly: "weekly" };
  var PRIOS = [{ id: "high", label: "High" }, { id: "medium", label: "Medium" }, { id: "low", label: "Low" }];
  var PRANK = { high: 0, medium: 1, low: 2 };
  var LEVEL_CHIPS = [
    { id: "annual", label: "Annual" }, { id: "monthly", label: "Monthly" },
    { id: "weekly", label: "Weekly" }, { id: "someday", label: "Someday" }
  ];
  var TABS = [
    { id: "annual", label: "Annual" }, { id: "monthly", label: "Monthly" },
    { id: "weekly", label: "Weekly" }, { id: "daily", label: "Daily" }
  ];
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function $(s) { return document.querySelector(s); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function opt(v, t) {
    var o = document.createElement("option");
    o.value = v; o.textContent = t;
    return o;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function ymd2(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }

  // ===== Data =====
  function saveG(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }
  function loadG() {
    var list;
    try { list = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { list = []; }
    var changed = false;
    list.forEach(function (g) {
      if (!g.level) {
        g.level = g.horizon === "year" ? "annual" : g.horizon === "month" ? "monthly" : g.horizon === "week" ? "weekly" : "someday";
        changed = true;
      }
      if (!g.priority) { g.priority = "medium"; changed = true; }
      if (g.parentId === undefined) { g.parentId = null; changed = true; }
      if (!g.steps) { g.steps = []; changed = true; }
    });
    if (changed) saveG(list);
    return list;
  }
  function tasksAll() { return typeof getTasks === "function" ? getTasks() : []; }
  function catOf(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
    return CATS[0];
  }
  function findIn(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function dateLabel(s) {
    if (!s) return "";
    var p = s.split("-");
    return parseInt(p[2], 10) + " " + MON[parseInt(p[1], 10) - 1] + " " + p[0];
  }

  // ===== Progres: tugas/langkah dihitung sekali di goal-nya, induk = rata-rata anak =====
  function pctOf(g, all, tasks) {
    var parts = [];
    all.forEach(function (c) { if (c.parentId === g.id) parts.push(pctOf(c, all, tasks)); });
    var t = 0, d = 0;
    (g.steps || []).forEach(function (s) { t++; if (s.done) d++; });
    tasks.forEach(function (k) { if (k.goalId === g.id) { t++; if (k.done) d++; } });
    if (t > 0) parts.push(Math.round((d / t) * 100));
    if (parts.length === 0) return g.progress || 0;
    var sum = 0;
    parts.forEach(function (p) { sum += p; });
    return Math.round(sum / parts.length);
  }
  function sortGoals(list, all, tasks) {
    return list.slice().sort(function (a, b) {
      var ad = pctOf(a, all, tasks) >= 100 ? 1 : 0, bd = pctOf(b, all, tasks) >= 100 ? 1 : 0;
      if (ad !== bd) return ad - bd;
      var da = a.date || "9999", db = b.date || "9999";
      if (da !== db) return da < db ? -1 : 1;
      if (PRANK[a.priority] !== PRANK[b.priority]) return PRANK[a.priority] - PRANK[b.priority];
      return a.id - b.id;
    });
  }
  function update(id, fn) {
    var list = loadG();
    list.forEach(function (g) { if (g.id === id) fn(g); });
    saveG(list);
    render();
  }

  var page = $("#page-goals");
  if (!page) return;

  // ===== Gaya =====
  var style = document.createElement("style");
  style.textContent = `
    .gl-stats { display: flex; gap: 8px; margin-bottom: 10px; }
    .gl-st { flex: 1; border: 2.5px solid var(--ink); border-radius: 14px; box-shadow: 0 2px 0 var(--ink);
      padding: 5px 6px; text-align: center; color: var(--on); }
    .gl-st span { display: block; font-size: 0.66rem; font-weight: 800; }
    .gl-st b { font-family: "Fredoka", sans-serif; font-size: 1.1rem; }
    .gl-card { padding: 10px 14px; }
    .gl-head { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; cursor: pointer; }
    .gl-ic { width: 38px; height: 38px; flex: none; border: 2.5px solid var(--ink); border-radius: 12px;
      background: var(--light-sage); display: flex; align-items: center; justify-content: center; font-size: 1.2rem; }
    .gl-mid { flex: 1; min-width: 0; }
    .gl-title { font-weight: 800; word-break: break-word; font-size: 0.98rem; }
    .gl-sub { color: var(--text-2); font-size: 0.72rem; margin-top: 1px; }
    .gl-pct { font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 1.05rem; }
    .gl-detail { margin-top: 10px; border-top: 2px dashed var(--light-sage); padding-top: 6px; }
    .gl-sec { font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 0.85rem; margin: 10px 0 2px; }
    .gl-link { display: block; border: none; background: none; color: var(--primary); font-family: inherit;
      font-weight: 800; font-size: 0.85rem; padding: 6px 0; text-align: left; }
    .gl-add { display: flex; gap: 8px; margin-top: 6px; align-items: center; }
    .gl-add .capture { flex: 1; }
    .gl-slider { width: 100%; accent-color: var(--primary); margin: 6px 0 2px; }
    .gl-hint { color: var(--text-2); font-size: 0.8rem; margin: 6px 0 0; }
    .gl-origin { color: var(--text-2); font-size: 0.7rem; margin-top: 1px; }
    .gl-kid { display: flex; gap: 8px; align-items: center; padding: 6px 0; border-top: 2px dashed var(--light-sage); cursor: pointer; font-size: 0.9rem; }
    .gl-kid .t { flex: 1; min-width: 0; font-weight: 700; word-break: break-word; }
    .gl-kid b { font-family: "Fredoka", sans-serif; }
    .gl-btns { display: flex; gap: 14px; padding-top: 8px; }
    .gl-del { color: var(--high); }
    .gl-wrap { flex-wrap: wrap; overflow: visible; }
    textarea.capture { min-height: 64px; resize: vertical; }
    select.capture { appearance: auto; }
    .gl-fab { position: fixed; right: 16px; bottom: 74px; z-index: 5; width: 48px; height: 48px;
      border-radius: 50%; border: 2.5px solid var(--ink); background: var(--peach); color: var(--on);
      font-size: 1.7rem; line-height: 1; box-shadow: 0 3px 0 var(--ink); }
    .gl-row { padding: 6px 0; border-top: 2px dashed var(--light-sage); cursor: pointer; }
    .gl-row:first-child { border-top: none; }
    .gl-rtop { display: flex; gap: 8px; align-items: center; margin-bottom: 4px; font-size: 0.92rem; }
    .gl-rtop .t { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 700; }
    .gl-rtop b { font-family: "Fredoka", sans-serif; }
  `;
  document.head.appendChild(style);

  // ===== Kerangka halaman =====
  page.innerHTML = `
    <h1 class="greeting">My Goals</h1>
    <p class="subtitle">Every big achievement starts with a small step.</p>
    <div class="gl-stats" id="gl-stats"></div>
    <div class="chips" id="gl-tabs"></div>
    <div id="gl-body"></div>
    <button class="gl-fab" id="gl-fab" aria-label="Add">+</button>
  `;

  var tab = "annual";
  var openId = null;

  function chipRow(container, items, getSel, onSel) {
    container.innerHTML = "";
    items.forEach(function (it) {
      var b = el("button", "chip" + (getSel() === it.id ? " active" : ""), (it.icon ? it.icon + " " : "") + it.label);
      b.addEventListener("click", function () {
        onSel(it.id);
        chipRow(container, items, getSel, onSel);
      });
      container.appendChild(b);
    });
  }

  function go(g) {
    tab = g.level === "someday" ? "annual" : g.level;
    openId = g.id;
    render();
    window.scrollTo(0, 0);
  }

  // ===== Ringkasan progres =====
  function drawStats(all, tasks) {
    var d = new Date();
    var idx = (d.getDay() + 6) % 7;
    var ws = ymd2(new Date(d.getFullYear(), d.getMonth(), d.getDate() - idx));
    var we = ymd2(new Date(d.getFullYear(), d.getMonth(), d.getDate() - idx + 6));
    var ms = d.getFullYear() + "-" + pad2(d.getMonth() + 1);
    function frac(fn) {
      var t = 0, dn = 0;
      tasks.forEach(function (k) { if (k.date && fn(k.date)) { t++; if (k.done) dn++; } });
      return t ? Math.round((dn / t) * 100) + "%" : "–";
    }
    var an = all.filter(function (g) { return g.level === "annual"; });
    var anTxt = "–";
    if (an.length) {
      var s = 0;
      an.forEach(function (g) { s += pctOf(g, all, tasks); });
      anTxt = Math.round(s / an.length) + "%";
    }
    var box = $("#gl-stats");
    box.innerHTML = "";
    [["This week", frac(function (x) { return x >= ws && x <= we; }), "c-mint"],
     ["This month", frac(function (x) { return x.slice(0, 7) === ms; }), "c-sky"],
     ["Annual goals", anTxt, "c-yellow"]].forEach(function (r) {
      var c = el("div", "gl-st " + r[2]);
      c.appendChild(el("span", "", r[0]));
      c.appendChild(el("b", "", r[1]));
      box.appendChild(c);
    });
  }

  // ===== Kartu goal =====
  function trail(g, all) {
    var out = [], cur = g, n = 0;
    while (cur.parentId && n < 5) {
      var p = findIn(all, cur.parentId);
      if (!p) break;
      out.unshift(p);
      cur = p;
      n++;
    }
    return out;
  }

  function goalCard(g, all, tasks) {
    var c = catOf(g.cat);
    var p = pctOf(g, all, tasks);
    var card = el("section", "card gl-card");

    var head = el("div", "gl-head");
    head.appendChild(el("div", "gl-ic", c.icon));
    var mid = el("div", "gl-mid");
    mid.appendChild(el("div", "gl-title", g.title));
    var bits = [LABEL[g.level], c.label];
    if (g.date) bits.push(dateLabel(g.date));
    mid.appendChild(el("div", "gl-sub", bits.join(" · ")));
    head.appendChild(mid);
    head.appendChild(el("div", "gl-pct", p + "%"));
    head.addEventListener("click", function () {
      openId = openId === g.id ? null : g.id;
      render();
    });
    card.appendChild(head);

    var bar = el("div", "bar");
    var fill = el("i");
    fill.style.width = p + "%";
    bar.appendChild(fill);
    card.appendChild(bar);

    if (openId === g.id) card.appendChild(goalDetail(g, all, tasks, fill));
    return card;
  }

  function goalDetail(g, all, tasks, fill) {
    var d = el("div", "gl-detail");

    var tr = trail(g, all);
    if (tr.length) {
      var up = el("button", "gl-link", "↑ Part of: " + tr.map(function (x) { return x.title; }).join(" › "));
      up.addEventListener("click", function () { go(tr[tr.length - 1]); });
      d.appendChild(up);
    }
    if (g.indicator) d.appendChild(el("p", "gl-hint", "✓ Done when: " + g.indicator));
    if (g.notes) d.appendChild(el("p", "gl-hint", g.notes));

    // anak
    var kids = all.filter(function (x) { return x.parentId === g.id; });
    kids.sort(function (a, b) { return (a.date || "9999") < (b.date || "9999") ? -1 : 1; });
    if (kids.length) {
      d.appendChild(el("div", "gl-sec", "Breaks down into"));
      kids.forEach(function (k) {
        var r = el("div", "gl-kid");
        r.appendChild(el("span", "t", k.title));
        r.appendChild(el("b", "", pctOf(k, all, tasks) + "%"));
        r.addEventListener("click", function () { go(k); });
        d.appendChild(r);
      });
    }
    if (CHILD[g.level]) {
      var addKid = el("button", "gl-link", "+ Add " + LABEL[CHILD[g.level]].toLowerCase() + " goal");
      addKid.addEventListener("click", function () { openEditor({ level: CHILD[g.level], parentId: g.id }); });
      d.appendChild(addKid);
    }

    // langkah
    var steps = g.steps || [];
    d.appendChild(el("div", "gl-sec", "Steps"));
    steps.forEach(function (s) {
      var row = el("div", "tk" + (s.done ? " done" : ""));
      var cb = el("button", "cb", s.done ? "✓" : "");
      cb.setAttribute("aria-label", "Tandai langkah selesai");
      cb.addEventListener("click", function () {
        update(g.id, function (x) { x.steps.forEach(function (t) { if (t.id === s.id) t.done = !t.done; }); });
      });
      var lb = el("div", "lb");
      lb.appendChild(el("span", "tx", s.text));
      var x = el("button", "x", "✕");
      x.setAttribute("aria-label", "Hapus langkah");
      x.addEventListener("click", function () {
        update(g.id, function (y) { y.steps = y.steps.filter(function (t) { return t.id !== s.id; }); });
      });
      row.appendChild(cb); row.appendChild(lb); row.appendChild(x);
      d.appendChild(row);
    });
    var addRow = el("div", "gl-add");
    var inp = el("input", "capture");
    inp.type = "text";
    inp.placeholder = "Add a small step...";
    var addBtn = el("button", "chip", "Add");
    function addStep() {
      var v = inp.value.trim();
      if (!v) return;
      update(g.id, function (x) { x.steps.push({ id: Date.now(), text: v, done: false }); });
    }
    addBtn.addEventListener("click", addStep);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") addStep(); });
    addRow.appendChild(inp); addRow.appendChild(addBtn);
    d.appendChild(addRow);

    // tugas harian terhubung
    var mine = tasks.filter(function (k) { return k.goalId === g.id; });
    mine.sort(function (a, b) { return (a.date || "9999") < (b.date || "9999") ? -1 : 1; });
    d.appendChild(el("div", "gl-sec", "Daily tasks"));
    if (mine.length === 0) d.appendChild(el("p", "gl-hint", "No tasks linked yet."));
    mine.slice(0, 8).forEach(function (k) {
      d.appendChild(baseTaskRow ? baseTaskRow(k, true) : el("div", "", k.text));
    });
    if (mine.length > 8) d.appendChild(el("p", "gl-hint", "+ " + (mine.length - 8) + " more in Plan"));
    var addTask = el("button", "gl-link", "+ Add daily task");
    addTask.addEventListener("click", function () { openTaskSheet(g.id); });
    d.appendChild(addTask);

    // slider hanya jika tidak ada anak, langkah, atau tugas
    if (kids.length === 0 && steps.length === 0 && mine.length === 0) {
      var lab = el("p", "gl-hint", "Progress: " + (g.progress || 0) + "%  (or add steps/tasks and it follows them)");
      var sl = el("input", "gl-slider");
      sl.type = "range"; sl.min = 0; sl.max = 100; sl.step = 5; sl.value = g.progress || 0;
      sl.addEventListener("input", function () {
        lab.textContent = "Progress: " + sl.value + "%  (or add steps/tasks and it follows them)";
        fill.style.width = sl.value + "%";
      });
      sl.addEventListener("change", function () {
        update(g.id, function (x) { x.progress = parseInt(sl.value, 10); });
      });
      d.appendChild(lab);
      d.appendChild(sl);
    }

    var btns = el("div", "gl-btns");
    var ed1 = el("button", "gl-link", "Edit");
    ed1.addEventListener("click", function () { openEditor({ goal: g }); });
    var del = el("button", "gl-link gl-del", "Delete");
    del.addEventListener("click", async function () {
      if (!(await bloomConfirm("Tujuan yang terhubung dan tugasnya akan tetap ada, tetapi tidak lagi terhubung.", { title: "Hapus tujuan?" }))) return;
      var list = loadG().filter(function (x) { return x.id !== g.id; });
      list.forEach(function (x) { if (x.parentId === g.id) x.parentId = null; });
      saveG(list);
      var ts = tasksAll();
      ts.forEach(function (t) { if (t.goalId === g.id) delete t.goalId; });
      if (typeof setTasks === "function") setTasks(ts);
      openId = null;
      if (typeof renderAll === "function") renderAll(); else render();
    });
    btns.appendChild(ed1); btns.appendChild(del);
    d.appendChild(btns);
    return d;
  }

  // ===== Tab Daily =====
  function renderDaily(body) {
    var card = el("section", "card");
    var hd = el("div", "hd-row");
    hd.appendChild(el("h2", "", "Today's tasks"));
    var add = el("button", "linkbtn", "+ Add");
    add.addEventListener("click", function () { openTaskSheet(""); });
    hd.appendChild(add);
    card.appendChild(hd);
    var L = typeof todayLists === "function" ? todayLists() : { open: [], done: [] };
    var rows = L.open.concat(L.done);
    if (rows.length === 0) card.appendChild(el("p", "empty", "Nothing planned for today."));
    rows.forEach(function (t) { card.appendChild(taskRow(t, true)); });
    body.appendChild(card);
    body.appendChild(el("p", "gl-hint", "Tasks from your weekly goals show up here and on Home. Finishing one moves every goal above it."));
  }

  // ===== Tampilkan =====
  function drawTabs() {
    chipRow($("#gl-tabs"), TABS, function () { return tab; }, function (id) {
      tab = id; openId = null; render();
    });
  }
  function render() {
    var all = loadG(), tasks = tasksAll();
    drawTabs();
    drawStats(all, tasks);
    var body = $("#gl-body");
    body.innerHTML = "";
    if (tab === "daily") {
      renderDaily(body);
    } else {
      var list = all.filter(function (g) {
        return tab === "annual" ? (g.level === "annual" || g.level === "someday") : g.level === tab;
      });
      list = sortGoals(list, all, tasks);
      if (list.length === 0) {
        var msgs = {
          annual: "No annual goals yet. Tap + to write your first one.",
          monthly: "No monthly goals yet. Open an annual goal and add one, or tap +.",
          weekly: "No weekly goals yet. Open a monthly goal and add one, or tap +."
        };
        body.appendChild(el("p", "empty", msgs[tab]));
      }
      list.forEach(function (g) { body.appendChild(goalCard(g, all, tasks)); });
    }
    renderHomeCard(all, tasks);
  }

  // ===== Kartu My goals di Home =====
  var homeBtn = $("#hm-goals");
  var homeCard = homeBtn ? homeBtn.closest(".card") : null;
  var homeBox = null;
  if (homeCard) {
    var oldP = homeCard.querySelector("p.empty");
    homeBox = el("div");
    if (oldP) oldP.replaceWith(homeBox); else homeCard.appendChild(homeBox);
    homeCard.style.display = "block";
  }
  function renderHomeCard(all, tasks) {
    if (!homeBox) return;
    var act = all.filter(function (g) { return g.level !== "someday" && pctOf(g, all, tasks) < 100; });
    act.sort(function (a, b) {
      var r = RANK[a.level] - RANK[b.level];
      if (r) return r;
      var da = a.date || "9999", db = b.date || "9999";
      if (da !== db) return da < db ? -1 : 1;
      return a.id - b.id;
    });
    act = act.slice(0, 2);
    homeBox.innerHTML = "";
    if (act.length === 0) {
      homeBox.appendChild(el("p", "empty", "No goals yet. Tap See all to add your first one."));
      return;
    }
    act.forEach(function (g) {
      var pc = pctOf(g, all, tasks);
      var row = el("div", "gl-row");
      var top = el("div", "gl-rtop");
      top.appendChild(el("span", "", catOf(g.cat).icon));
      top.appendChild(el("span", "t", g.title));
      top.appendChild(el("b", "", pc + "%"));
      row.appendChild(top);
      var bar = el("div", "bar");
      var f = el("i");
      f.style.width = pc + "%";
      bar.appendChild(f);
      row.appendChild(bar);
      row.addEventListener("click", function () {
        if (typeof showPage === "function") showPage("goals");
        go(g);
      });
      homeBox.appendChild(row);
    });
  }

  // ===== Editor goal =====
  var ed = { id: null, level: "annual", cat: "education", prio: "medium", parentId: null };
  var overlay = el("div", "overlay");
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="sheet">
      <h2 id="ge-title">New goal</h2>
      <label>What do you want to grow?</label>
      <input id="ge-name" class="capture" type="text" maxlength="80" placeholder="e.g. Improve my English to B2">
      <div id="ge-levelwrap"><label>Level</label><div class="chips gl-wrap" id="ge-levels"></div></div>
      <div id="ge-parentwrap"><label>Part of (optional)</label><select id="ge-parent" class="capture"></select></div>
      <label>Category</label>
      <div class="chips gl-wrap" id="ge-cats"></div>
      <label>Priority</label>
      <div class="chips gl-wrap" id="ge-prio"></div>
      <div id="ge-datewrap"><label>Deadline (optional)</label><input id="ge-date" class="capture" type="date"></div>
      <label>How will you know it's done? (optional)</label>
      <input id="ge-ind" class="capture" type="text" maxlength="120" placeholder="e.g. Pass the B2 practice test">
      <label>Notes (optional)</label>
      <textarea id="ge-notes" class="capture"></textarea>
      <div id="ge-stepswrap"><label>Small steps (optional, one per line)</label><textarea id="ge-steps" class="capture"></textarea></div>
      <div class="row">
        <button class="btn-main" id="ge-save">Save</button>
        <button class="btn-main btn-soft" id="ge-cancel">Cancel</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  function fillParent(selected) {
    var sel = $("#ge-parent");
    sel.innerHTML = "";
    if (ed.level === "annual" || ed.level === "someday") { $("#ge-parentwrap").hidden = true; return; }
    $("#ge-parentwrap").hidden = false;
    sel.appendChild(opt("", "None (standalone)"));
    loadG().filter(function (g) {
      return g.level !== "someday" && RANK[g.level] < RANK[ed.level] && g.id !== ed.id;
    }).forEach(function (g) { sel.appendChild(opt(String(g.id), LABEL[g.level] + " · " + g.title)); });
    sel.value = selected ? String(selected) : "";
  }
  function drawEditorChips() {
    chipRow($("#ge-levels"), LEVEL_CHIPS, function () { return ed.level; }, function (id) {
      ed.level = id;
      fillParent(null);
      $("#ge-datewrap").hidden = id === "someday";
    });
    chipRow($("#ge-cats"), CATS, function () { return ed.cat; }, function (id) { ed.cat = id; });
    chipRow($("#ge-prio"), PRIOS, function () { return ed.prio; }, function (id) { ed.prio = id; });
  }
  function openEditor(o) {
    o = o || {};
    var g = o.goal || null;
    ed.id = g ? g.id : null;
    ed.level = g ? g.level : (o.level || (tab === "monthly" ? "monthly" : tab === "weekly" ? "weekly" : "annual"));
    ed.cat = g ? g.cat : "education";
    ed.prio = g ? g.priority : "medium";
    $("#ge-title").textContent = g ? "Edit goal" : "New goal";
    $("#ge-name").value = g ? g.title : "";
    $("#ge-date").value = g ? (g.date || "") : "";
    $("#ge-ind").value = g ? (g.indicator || "") : "";
    $("#ge-notes").value = g ? (g.notes || "") : "";
    $("#ge-steps").value = "";
    $("#ge-levelwrap").hidden = !!g;
    $("#ge-stepswrap").hidden = !!g;
    $("#ge-datewrap").hidden = ed.level === "someday";
    drawEditorChips();
    fillParent(g ? g.parentId : (o.parentId || null));
    overlay.hidden = false;
    $("#ge-name").focus();
  }
  function closeEditor() { overlay.hidden = true; }
  $("#ge-cancel").addEventListener("click", closeEditor);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeEditor(); });

  $("#ge-save").addEventListener("click", function () {
    var title = $("#ge-name").value.trim();
    if (!title) { $("#ge-name").focus(); return; }
    var parent = (ed.level === "annual" || ed.level === "someday") ? null : (parseInt($("#ge-parent").value, 10) || null);
    var date = ed.level === "someday" ? "" : $("#ge-date").value;
    var ind = $("#ge-ind").value.trim();
    var notes = $("#ge-notes").value.trim();
    var list = loadG();
    if (ed.id) {
      list.forEach(function (g) {
        if (g.id === ed.id) {
          g.title = title; g.cat = ed.cat; g.priority = ed.prio; g.date = date;
          g.indicator = ind; g.notes = notes; g.parentId = parent;
        }
      });
    } else {
      var now = Date.now();
      var steps = $("#ge-steps").value.split("\n")
        .map(function (s) { return s.trim(); })
        .filter(function (s) { return s; })
        .map(function (s, i) { return { id: now + i + 1, text: s, done: false }; });
      list.push({
        id: now, title: title, level: ed.level, cat: ed.cat, priority: ed.prio,
        date: date, indicator: ind, notes: notes, parentId: parent,
        progress: 0, steps: steps, created: now
      });
      tab = ed.level === "someday" ? "annual" : ed.level;
      openId = now;
    }
    saveG(list);
    closeEditor();
    render();
  });

  // ===== Hubungkan form tugas yang sudah ada dengan goal =====
  var taskSel = null;
  function ensureTaskSelect() {
    if (taskSel) return;
    var sheet = $("#overlay .sheet");
    if (!sheet) return;
    var row = sheet.querySelector(".row");
    var lab = el("label", "", "Linked goal (optional)");
    taskSel = el("select", "capture");
    sheet.insertBefore(lab, row);
    sheet.insertBefore(taskSel, row);
  }
  function fillTaskSelect(val) {
    ensureTaskSelect();
    if (!taskSel) return;
    taskSel.innerHTML = "";
    taskSel.appendChild(opt("", "No goal (manual task)"));
    loadG().filter(function (g) { return g.level !== "someday"; })
      .sort(function (a, b) { return RANK[b.level] - RANK[a.level]; })
      .forEach(function (g) { taskSel.appendChild(opt(String(g.id), LABEL[g.level] + " · " + g.title)); });
    taskSel.value = val || "";
  }
  function openTaskSheet(gid) {
    if (typeof openSheet !== "function") return;
    openSheet();
    fillTaskSelect(gid ? String(gid) : "");
  }
  ["#hm-add", "#pl-add", "#fab"].forEach(function (sel) {
    var b = $(sel);
    if (b) b.addEventListener("click", function () { fillTaskSelect(""); });
  });
  var saveBtn = $("#f-save");
  if (saveBtn) {
    saveBtn.addEventListener("click", function () {
      if (!taskSel || !taskSel.value) return;
      var name = $("#f-name").value.trim();
      if (!name) return;
      var ts = tasksAll();
      for (var i = ts.length - 1; i >= 0; i--) {
        if (ts[i].text === name && !ts[i].goalId) { ts[i].goalId = parseInt(taskSel.value, 10); break; }
      }
      if (typeof setTasks === "function") setTasks(ts);
      if (typeof renderAll === "function") renderAll(); else render();
    });
  }

  // ===== Tampilkan asal goal di daftar tugas =====
  var baseTaskRow = typeof taskRow === "function" ? taskRow : null;
  if (baseTaskRow) {
    taskRow = function (t, full) {
      var row = baseTaskRow(t, full);
      var lb = row.querySelector(".lb");
      if (lb) {
        var bits = [];
        if (!full && t.est) bits.push(t.est + " min");
        if (t.goalId) {
          var g = findIn(loadG(), t.goalId);
          if (g) bits.push(g.title + " · " + LABEL[g.level] + " goal");
        }
        if (bits.length) lb.appendChild(el("div", "gl-origin", bits.join(" · ")));
      }
      return row;
    };
  }

  // ===== Sambungkan ke app.js =====
  if (typeof renderAll === "function") {
    var origAll = renderAll;
    renderAll = function () { origAll(); render(); };
  }
  $("#gl-fab").addEventListener("click", function () {
    if (tab === "daily") openTaskSheet(""); else openEditor({});
  });

  render();
})();
