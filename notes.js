(function () {
  var KEY = "bloom_notes";
  var bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  function $(s) { return document.querySelector(s); }
  function loadNotes() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }
  function saveNotes(list) { localStorage.setItem(KEY, JSON.stringify(list)); }
  function fmtDate(ts) {
    var d = new Date(ts);
    return d.getDate() + " " + bln[d.getMonth()];
  }

  // ===== Gaya khusus Catatan =====
  var style = document.createElement("style");
  style.textContent = `
    .nt-search { width: 100%; border: none; background: var(--surface); color: var(--text);
      border-radius: 14px; padding: 14px; font-size: 1rem; font-family: inherit;
      box-shadow: 0 2px 8px rgba(0,0,0,0.05); margin-bottom: 14px; }
    .nt-empty { color: var(--text-2); margin: 8px 0 0; }
    .nt-empty[hidden] { display: none; }
    .nt-card { display: flex; gap: 10px; align-items: flex-start; background: var(--surface);
      border-radius: 20px; padding: 14px 16px; margin-bottom: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
    .nt-main { flex: 1; min-width: 0; }
    .nt-title { font-weight: 800; margin: 0 0 4px; word-break: break-word; }
    .nt-prev { color: var(--text-2); margin: 0; font-size: 0.9rem; white-space: pre-line;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
      overflow: hidden; word-break: break-word; }
    .nt-date { color: var(--text-2); font-size: 0.75rem; margin-top: 6px; }
    .nt-star { background: none; border: none; font-size: 1.4rem; line-height: 1;
      color: var(--text-2); padding: 2px 4px; }
    .nt-star.on { color: var(--mid, #D9B26B); }
    .nt-fab { position: fixed; right: 20px; bottom: 88px; z-index: 5; width: 58px; height: 58px;
      border-radius: 50%; border: none; background: var(--primary); color: #fff;
      font-size: 2rem; line-height: 1; box-shadow: 0 6px 16px rgba(0,0,0,0.2); }
    .nt-overlay { position: fixed; inset: 0; z-index: 10; background: rgba(0,0,0,0.35);
      display: flex; align-items: flex-end; justify-content: center; }
    .nt-overlay[hidden] { display: none; }
    .nt-sheet { width: 100%; max-width: 480px; background: var(--surface);
      border-radius: 24px 24px 0 0; padding: 20px 20px 28px; max-height: 90vh; overflow-y: auto; }
    .nt-sheet h2 { margin: 0 0 4px; font-size: 1.3rem; }
    .nt-sheet label { display: block; margin: 16px 0 6px; color: var(--text-2);
      font-size: 0.85rem; font-weight: 700; }
    .nt-input { width: 100%; border: none; background: var(--light-sage); color: var(--text);
      border-radius: 14px; padding: 14px; font-size: 1rem; font-family: inherit; }
    textarea.nt-input { min-height: 170px; resize: vertical; }
    .nt-row { display: flex; gap: 10px; margin-top: 22px; }
    .nt-btn { flex: 1; border: none; background: var(--primary); color: #fff; border-radius: 16px;
      padding: 16px; font-size: 1.05rem; font-weight: 700; font-family: inherit; }
    .nt-btn.soft { background: var(--light-sage); color: var(--text); flex: 0 0 90px; }
    .nt-del { display: block; margin: 16px auto 0; background: none; border: none;
      color: var(--high, #C9826B); font-weight: 700; font-family: inherit; font-size: 0.95rem; }
    .nt-del[hidden] { display: none; }
  `;
  document.head.appendChild(style);

  // ===== Isi halaman Memory =====
  var page = $("#page-memory");
  page.innerHTML = `
    <h1 class="greeting">Memory</h1>
    <input id="nt-search" class="nt-search" type="search" placeholder="Cari catatan...">
    <p class="nt-empty" id="nt-empty"></p>
    <div id="nt-list"></div>
    <button class="nt-fab" id="nt-fab" aria-label="Catatan baru">+</button>
  `;

  // ===== Jendela tulis/edit =====
  var overlay = document.createElement("div");
  overlay.className = "nt-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="nt-sheet">
      <h2 id="nt-sheet-title">Catatan baru</h2>
      <label>Judul (boleh kosong)</label>
      <input id="nt-title" class="nt-input" type="text" placeholder="Contoh: Ide belanja">
      <label>Isi catatan</label>
      <textarea id="nt-body" class="nt-input" placeholder="Tulis apa saja..."></textarea>
      <div class="nt-row">
        <button class="nt-btn" id="nt-save">Simpan</button>
        <button class="nt-btn soft" id="nt-cancel">Batal</button>
      </div>
      <button class="nt-del" id="nt-delete" hidden>Hapus catatan</button>
    </div>
  `;
  document.body.appendChild(overlay);

  var listEl = $("#nt-list");
  var emptyEl = $("#nt-empty");
  var searchEl = $("#nt-search");
  var editingId = null;

  // ===== Tampilkan daftar =====
  function render() {
    var q = searchEl.value.trim().toLowerCase();
    var notes = loadNotes().filter(function (n) {
      return !q || (n.title + " " + n.body).toLowerCase().indexOf(q) !== -1;
    });
    notes.sort(function (a, b) {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return b.updated - a.updated;
    });

    listEl.innerHTML = "";
    emptyEl.hidden = notes.length > 0;
    emptyEl.textContent = q ? "Tidak ada catatan yang cocok." : "Belum ada catatan. Tap + untuk menulis.";

    notes.forEach(function (n) {
      var card = document.createElement("div");
      card.className = "nt-card";

      var main = document.createElement("div");
      main.className = "nt-main";
      var t = document.createElement("p");
      t.className = "nt-title";
      t.textContent = n.title || "Tanpa judul";
      var prev = document.createElement("p");
      prev.className = "nt-prev";
      prev.textContent = n.body;
      var date = document.createElement("div");
      date.className = "nt-date";
      date.textContent = fmtDate(n.updated);
      main.appendChild(t);
      if (n.body) main.appendChild(prev);
      main.appendChild(date);

      var star = document.createElement("button");
      star.className = "nt-star" + (n.pinned ? " on" : "");
      star.textContent = n.pinned ? "★" : "☆";
      star.setAttribute("aria-label", "Tandai penting");
      star.addEventListener("click", function (e) {
        e.stopPropagation();
        var all = loadNotes();
        all.forEach(function (x) { if (x.id === n.id) x.pinned = !x.pinned; });
        saveNotes(all);
        render();
      });

      card.addEventListener("click", function () { openEditor(n.id); });
      card.appendChild(main);
      card.appendChild(star);
      listEl.appendChild(card);
    });
  }

  // ===== Buka/tutup editor =====
  function openEditor(id) {
    editingId = id || null;
    var note = null;
    if (id) {
      loadNotes().forEach(function (x) { if (x.id === id) note = x; });
    }
    $("#nt-sheet-title").textContent = note ? "Edit catatan" : "Catatan baru";
    $("#nt-title").value = note ? note.title : "";
    $("#nt-body").value = note ? note.body : "";
    $("#nt-delete").hidden = !note;
    overlay.hidden = false;
    if (!note) $("#nt-body").focus();
  }
  function closeEditor() { overlay.hidden = true; editingId = null; }

  $("#nt-fab").addEventListener("click", function () { openEditor(null); });
  $("#nt-cancel").addEventListener("click", closeEditor);
  searchEl.addEventListener("input", render);

  $("#nt-save").addEventListener("click", function () {
    var title = $("#nt-title").value.trim();
    var body = $("#nt-body").value.trim();
    if (title === "" && body === "") { $("#nt-body").focus(); return; }
    var all = loadNotes();
    var now = Date.now();
    if (editingId) {
      all.forEach(function (x) {
        if (x.id === editingId) { x.title = title; x.body = body; x.updated = now; }
      });
    } else {
      all.push({ id: now, title: title, body: body, pinned: false, created: now, updated: now });
    }
    saveNotes(all);
    closeEditor();
    render();
  });

  $("#nt-delete").addEventListener("click", async function () {
    if (!(await bloomConfirm("Catatan ini akan dihapus.", { title: "Hapus catatan?" }))) return;
    saveNotes(loadNotes().filter(function (x) { return x.id !== editingId; }));
    closeEditor();
    render();
  });

  var ver = document.getElementById("ver");
  if (ver) ver.textContent = "Bloom v8 ✓";

  render();
})();
