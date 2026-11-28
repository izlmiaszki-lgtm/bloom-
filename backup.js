(function () {
  var PREFIX = "bloom_";
  var LAST = "bloom_lastbackup";
  var bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  function $(s) { return document.querySelector(s); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  // ===== Ambil semua data Bloom =====
  function collect() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf(PREFIX) === 0 && k !== LAST) data[k] = localStorage.getItem(k);
    }
    return { app: "bloom", version: 1, exported: new Date().toISOString(), data: data };
  }

  function countOf(data, key) {
    try { return (JSON.parse(data[key]) || []).length; }
    catch (e) { return 0; }
  }

  // ===== Gaya =====
  var style = document.createElement("style");
  style.textContent = `
    .bk-text { color: var(--text-2); margin: 0 0 12px; font-size: 0.95rem; }
    .bk-btn { width: 100%; border: none; background: var(--primary); color: #fff;
      border-radius: 16px; padding: 15px; font-size: 1rem; font-weight: 700;
      font-family: inherit; margin-top: 10px; }
    .bk-btn.soft { background: var(--light-sage); color: var(--text); }
    .bk-msg { color: var(--primary); font-weight: 700; min-height: 1.4em; margin: 12px 0 0; }
  `;
  document.head.appendChild(style);

  // ===== Kartu di halaman Myself =====
  var page = $("#page-myself");
  var card = document.createElement("section");
  card.className = "card";
  card.innerHTML = `
    <h2>Data &amp; Backup</h2>
    <p class="bk-text">Data Bloom hanya tersimpan di HP ini. Simpan backup secara berkala, lalu taruh salinannya di tempat aman (Google Drive, atau kirim ke diri sendiri).</p>
    <p class="bk-text" id="bk-last"></p>
    <button class="bk-btn" id="bk-save">Simpan backup</button>
    <button class="bk-btn soft" id="bk-restore">Pulihkan dari file</button>
    <input type="file" id="bk-file" accept=".json,application/json,text/plain" hidden>
    <p class="bk-msg" id="bk-msg"></p>
  `;
  page.appendChild(card);

  function showLast() {
    var ts = localStorage.getItem(LAST);
    if (!ts) { $("#bk-last").textContent = "Belum pernah backup."; return; }
    var d = new Date(parseInt(ts, 10));
    $("#bk-last").textContent = "Backup terakhir: " + d.getDate() + " " + bln[d.getMonth()] + " " + d.getFullYear() + ", " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function msg(t) { $("#bk-msg").textContent = t; }
  function markDone() {
    localStorage.setItem(LAST, String(Date.now()));
    showLast();
    msg("Backup selesai ✓");
  }

  // ===== Simpan backup =====
  function download(text, name) {
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    markDone();
    msg("Backup selesai ✓ Cek folder Download atau Unduhan di HP.");
  }

  $("#bk-save").addEventListener("click", function () {
    var now = new Date();
    var name = "bloom-backup-" + now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + ".json";
    var text = JSON.stringify(collect(), null, 2);
    try {
      var file = new File([text], name, { type: "text/plain" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "Backup Bloom" })
          .then(markDone)
          .catch(function (e) {
            if (e && e.name !== "AbortError") download(text, name);
          });
        return;
      }
    } catch (e) {}
    download(text, name);
  });

  // ===== Pulihkan =====
  $("#bk-restore").addEventListener("click", function () { $("#bk-file").click(); });

  $("#bk-file").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () { handleRestore(String(reader.result)); };
    reader.readAsText(f);
    this.value = "";
  });

  function handleRestore(text) {
    var obj;
    try { obj = JSON.parse(text); }
    catch (e) { msg("File tidak bisa dibaca. Pastikan ini file backup Bloom."); return; }
    if (!obj || obj.app !== "bloom" || !obj.data || typeof obj.data !== "object") {
      msg("Ini bukan file backup Bloom.");
      return;
    }
    var tasks = countOf(obj.data, "bloom_tasks");
    var notes = countOf(obj.data, "bloom_notes");
    var ok = confirm(
      "Pulihkan backup ini?\n\n" + tasks + " tugas, " + notes + " catatan.\n\n" +
      "Data Bloom yang ada sekarang akan DIGANTI."
    );
    if (!ok) { msg("Dibatalkan. Data tidak berubah."); return; }

    // hapus data Bloom saat ini, lalu isi dari backup
    var remove = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf(PREFIX) === 0 && k !== LAST) remove.push(k);
    }
    remove.forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(obj.data).forEach(function (k) {
      if (k.indexOf(PREFIX) === 0 && k !== LAST && typeof obj.data[k] === "string") {
        localStorage.setItem(k, obj.data[k]);
      }
    });
    msg("Berhasil dipulihkan ✓ Memuat ulang...");
    setTimeout(function () { location.reload(); }, 900);
  }

  var ver = document.getElementById("ver");
  if (ver) ver.textContent = "Bloom v9 ✓";
  showLast();
})();
