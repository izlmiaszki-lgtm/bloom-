(function () {
  var KEY = "bloom_habits";
  var DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

  function $(s) { return document.querySelector(s); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function loadH() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }
  function saveH(l) { localStorage.setItem(KEY, JSON.stringify(l)); }

  var today = new Date();
  var todayStr = ymd(today);
  var todayIdx = (today.getDay() + 6) % 7; // 0 = Senin

  // tanggal Senin sampai Minggu pekan ini
  var week = [];
  for (var i = 0; i < 7; i++) {
    week.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() - todayIdx + i));
  }

  // ===== Gaya =====
  var style = document.createElement("style");
  style.textContent = `
    .hk-empty { color: var(--text-2); margin: 0; }
    .hk-row { display: flex; align-items: center; gap: 12px; padding: 12px 0;
      border-top: 1px solid var(--light-sage); }
    .hk-row:first-of-type { border-top: none; }
    .hk-check { width: 28px; height: 28px; border-radius: 50%; flex: none;
      border: 2px solid var(--primary); background: none; padding: 0;
      color: #fff; font-size: 0.95rem; line-height: 1; }
    .hk-check.on { background: var(--primary); }
    .hk-name { flex: 1; min-width: 0; word-break: break-word; font-weight: 700; }
    .hk-sub { color: var(--text-2); font-size: 0.75rem; font-weight: 400; display: block; margin-top: 2px; }
    .hk-hint { color: var(--text-2); font-size: 0.85rem; margin: 0 0 8px; }
    .hk-wk { padding: 12px 0; border-top: 1px solid var(--light-sage); }
    .hk-wk:first-of-type { border-top: none; }
    .hk-wkhead { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .hk-del { background: none; border: none; color: var(--text-2); font-size: 1rem; padding: 2px 8px; }
    .hk-days { display: flex; gap: 6px; }
    .hk-day { flex: 1; text-align: center; font-size: 0.65rem; color: var(--text-2); }
    .hk-dot { display: block; width: 100%; aspect-ratio: 1; max-width: 38px; margin: 4px auto 0;
      border-radius: 50%; border: 2px solid var(--light-sage); background: none; padding: 0;
      color: #fff; font-size: 0.8rem; }
    .hk-dot.sched { border-color: var(--primary); }
    .hk-dot.done { background: var(--primary); border-color: var(--primary); }
    .hk-dot.future { opacity: 0.35; }
    .hk-day.today { color: var(--primary); font-weight: 800; }
    .hk-add { width: 100%; border: none; background: var(--primary); color: #fff;
      border-radius: 16px; padding: 15px; font-size: 1rem; font-weight: 700;
      font-family: inherit; margin-bottom: 14px; }
    .hk-overlay { position: fixed; inset: 0; z-index: 10; background: rgba(0,0,0,0.35);
      display: flex; align-items: flex-end; justify-content: center; }
    .hk-overlay[hidden] { display: none; }
    .hk-sheet { width: 100%; max-width: 480px; background: var(--surface);
      border-radius: 24px 24px 0 0; padding: 20px 20px 28px; max-height: 90vh; overflow-y: auto; }
    .hk-sheet h2 { margin: 0 0 4px; font-size: 1.3rem; }
    .hk-sheet label { display: block; margin: 16px 0 6px; color: var(--text-2);
      font-size: 0.85rem; font-weight: 700; }
    .hk-input { width: 100%; border: none; background: var(--light-sage); color: var(--text);
      border-radius: 14px; padding: 14px; font-size: 1rem; font-family: inherit; }
    .hk-chips { display: flex; gap: 6px; }
    .hk-chip { flex: 1; border: none; background: var(--light-sage); color: var(--text);
      border-radius: 12px; padding: 10px 0; font-weight: 700; font-family: inherit; font-size: 0.8rem; }
    .hk-chip.on { background: var(--primary); color: #fff; }
    .hk-btnrow { display: flex; gap: 10px; margin-top: 22px; }
    .hk-btn { flex: 1; border: none; background: var(--primary); color: #fff; border-radius: 16px;
      padding: 16px; font-size: 1.05rem; font-weight: 700; font-family: inherit; }
    .hk-btn.soft { background: var(--light-sage); color: var(--text); flex: 0 0 90px; }
  `;
  document.head.appendChild(style);

  // ===== Tempat di halaman Myself =====
  var page = $("#page-myself");
  var sub = page.querySelector(".subtitle");
  if (sub) sub.textContent = "Kebiasaan kecil, tanpa tekanan.";
  var wrap = document.createElement("div");
  wrap.innerHTML = `
    <section class="card">
      <h2>Kebiasaan hari ini</h2>
      <div id="hk-today"></div>
    </section>
    <section class="card">
      <h2>Pekan ini</h2>
      <p class="hk-hint">Tap sebuah hari untuk mencatat. Hari yang terlewat tidak apa-apa.</p>
      <div id="hk-week"></div>
    </section>
    <button class="hk-add" id="hk-add">+ Kebiasaan baru</button>
  `;
  if (sub) sub.insertAdjacentElement("afterend", wrap);
  else page.appendChild(wrap);

  // ===== Jendela tambah kebiasaan =====
  var overlay = document.createElement("div");
  overlay.className = "hk-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="hk-sheet">
      <h2>Kebiasaan baru</h2>
      <label>Nama kebiasaan</label>
      <input id="hk-name" class="hk-input" type="text" placeholder="Contoh: Minum air putih">
      <label>Hari apa saja</label>
      <div class="hk-chips" id="hk-chips"></div>
      <div class="hk-btnrow">
        <button class="hk-btn" id="hk-save">Simpan</button>
        <button class="hk-btn soft" id="hk-cancel">Batal</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  var chosen = [0, 1, 2, 3, 4, 5, 6];
  var chipsEl = $("#hk-chips");
  function drawChips() {
    chipsEl.innerHTML = "";
    DAYS.forEach(function (name, idx) {
      var b = document.createElement("button");
      b.className = "hk-chip" + (chosen.indexOf(idx) !== -1 ? " on" : "");
      b.textContent = name;
      b.addEventListener("click", function () {
        var p = chosen.indexOf(idx);
        if (p === -1) chosen.push(idx); else chosen.splice(p, 1);
        drawChips();
      });
      chipsEl.appendChild(b);
    });
  }

  function openSheet() {
    $("#hk-name").value = "";
    chosen = [0, 1, 2, 3, 4, 5, 6];
    drawChips();
    overlay.hidden = false;
    $("#hk-name").focus();
  }
  function closeSheet() { overlay.hidden = true; }

  $("#hk-add").addEventListener("click", openSheet);
  $("#hk-cancel").addEventListener("click", closeSheet);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeSheet(); });

  $("#hk-save").addEventListener("click", function () {
    var name = $("#hk-name").value.trim();
    if (name === "") { $("#hk-name").focus(); return; }
    if (chosen.length === 0) { chosen = [0, 1, 2, 3, 4, 5, 6]; }
    var list = loadH();
    list.push({ id: Date.now(), name: name, days: chosen.slice().sort(), log: {} });
    saveH(list);
    closeSheet();
    render();
  });

  // ===== Catat / batalkan satu hari =====
  function toggle(id, dateStr) {
    var list = loadH();
    list.forEach(function (h) {
      if (h.id === id) {
        h.log = h.log || {};
        if (h.log[dateStr]) delete h.log[dateStr]; else h.log[dateStr] = true;
      }
    });
    saveH(list);
    render();
  }

  function doneThisWeek(h) {
    var n = 0;
    week.forEach(function (d) { if (h.log && h.log[ymd(d)]) n++; });
    return n;
  }

  // ===== Tampilkan =====
  function render() {
    var list = loadH();
    var todayEl = $("#hk-today");
    var weekEl = $("#hk-week");
    todayEl.innerHTML = "";
    weekEl.innerHTML = "";

    if (list.length === 0) {
      todayEl.innerHTML = '<p class="hk-empty">Belum ada kebiasaan. Tap tombol di bawah untuk menambah satu.</p>';
      weekEl.innerHTML = '<p class="hk-empty">Belum ada data.</p>';
      return;
    }

    var scheduled = list.filter(function (h) { return h.days.indexOf(todayIdx) !== -1; });
    if (scheduled.length === 0) {
      todayEl.innerHTML = '<p class="hk-empty">Tidak ada kebiasaan terjadwal hari ini. Istirahat dulu 🌿</p>';
    }
    scheduled.forEach(function (h) {
      var isDone = !!(h.log && h.log[todayStr]);
      var row = document.createElement("div");
      row.className = "hk-row";
      var b = document.createElement("button");
      b.className = "hk-check" + (isDone ? " on" : "");
      b.textContent = isDone ? "✓" : "";
      b.setAttribute("aria-label", "Catat hari ini");
      b.addEventListener("click", function () { toggle(h.id, todayStr); });
      var name = document.createElement("div");
      name.className = "hk-name";
      name.textContent = h.name;
      var s = document.createElement("span");
      s.className = "hk-sub";
      s.textContent = doneThisWeek(h) + " dari " + h.days.length + " hari pekan ini";
      name.appendChild(s);
      row.appendChild(b);
      row.appendChild(name);
      todayEl.appendChild(row);
    });

    list.forEach(function (h) {
      var box = document.createElement("div");
      box.className = "hk-wk";
      var head = document.createElement("div");
      head.className = "hk-wkhead";
      var t = document.createElement("div");
      t.className = "hk-name";
      t.textContent = h.name;
      var del = document.createElement("button");
      del.className = "hk-del";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Hapus kebiasaan");
      del.addEventListener("click", function () {
        if (!confirm("Hapus kebiasaan \"" + h.name + "\" beserta riwayatnya?")) return;
        saveH(loadH().filter(function (x) { return x.id !== h.id; }));
        render();
      });
      head.appendChild(t);
      head.appendChild(del);
      box.appendChild(head);

      var days = document.createElement("div");
      days.className = "hk-days";
      week.forEach(function (d, idx) {
        var ds = ymd(d);
        var cell = document.createElement("div");
        cell.className = "hk-day" + (idx === todayIdx ? " today" : "");
        cell.appendChild(document.createTextNode(DAYS[idx]));
        var dot = document.createElement("button");
        var cls = "hk-dot";
        if (h.days.indexOf(idx) !== -1) cls += " sched";
        if (h.log && h.log[ds]) cls += " done";
        var future = idx > todayIdx;
        if (future) cls += " future";
        dot.className = cls;
        dot.textContent = h.log && h.log[ds] ? "✓" : "";
        dot.disabled = future;
        dot.addEventListener("click", function () { toggle(h.id, ds); });
        cell.appendChild(dot);
        days.appendChild(cell);
      });
      box.appendChild(days);
      weekEl.appendChild(box);
    });
  }

  var ver = document.getElementById("ver");
  if (ver) ver.textContent = "Bloom v10 ✓";
  render();
})();
