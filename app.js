function $(s) { return document.querySelector(s); }
function load(key, fb) {
  try { var v = JSON.parse(localStorage.getItem(key)); return v === null ? fb : v; }
  catch (e) { return fb; }
}
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function parseYmd(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }

var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var now = new Date();
var todayStr = ymd(now);
var currentPage = "home";
var currentView = "daily";
var calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
var selDate = todayStr;

// ===== Navigasi =====
function showPage(name) {
  currentPage = name;
  document.querySelectorAll(".page").forEach(function (p) { p.hidden = p.id !== "page-" + name; });
  var navName = (name === "focus" || name === "memory") ? "home" : (name === "film" ? "myself" : name);
  document.querySelectorAll(".nav button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.page === navName);
  });
  $("#backbar").hidden = !(name === "focus" || name === "memory");
  $("#fab").hidden = name !== "plan";
  if (name === "home" || name === "plan") renderAll();
  window.scrollTo(0, 0);
}
document.querySelectorAll(".nav button").forEach(function (b) {
  b.addEventListener("click", function () { showPage(b.dataset.page); });
});
$("#back-btn").addEventListener("click", function () { showPage("home"); });
$("#hm-gear").addEventListener("click", function () { showPage("myself"); });
$("#hm-seeall").addEventListener("click", function () { showPage("plan"); });
$("#hm-next").addEventListener("click", function () { showPage("plan"); });
$("#hm-goals").addEventListener("click", function () { showPage("goals"); });
$("#hm-note").addEventListener("click", function () { showPage("memory"); });
$("#just-start").addEventListener("click", function () { showPage("focus"); });

// ===== Data tugas =====
function getTasks() {
  var t = load("bloom_tasks", []);
  var changed = false;
  t.forEach(function (x, i) {
    if (!x.id) { x.id = Date.now() + i; changed = true; }
    if (!x.cat) { x.cat = "other"; changed = true; }
    if (x.date === undefined) { x.date = ""; changed = true; }
    if (x.est === undefined) { x.est = 0; changed = true; }
    if (x.time === undefined) { x.time = ""; changed = true; }
    if (!x.repeat) { x.repeat = "none"; changed = true; }
    if (!Array.isArray(x.days)) { x.days = []; changed = true; }
    if (x.until === undefined) { x.until = ""; changed = true; }
  });
  if (changed) save("bloom_tasks", t);
  return t;
}
function setTasks(t) { save("bloom_tasks", t); }

// ===== Kategori (data) =====
var CAT_COLORS = ["#B6D7F4", "#CDB8F0", "#B9E6CC", "#F7B98B", "#F9BBD0", "#FFE08A", "#A9DDD8", "#D6CFE0"];
var CAT_DEFAULTS = [
  { id: "cleaning", name: "Cleaning", color: "#B6D7F4" },
  { id: "study", name: "Study", color: "#CDB8F0" },
  { id: "personal", name: "Personal", color: "#F9BBD0" },
  { id: "health", name: "Health", color: "#B9E6CC" },
  { id: "worship", name: "Worship", color: "#FFE08A" },
  { id: "other", name: "Other", color: "#D6CFE0" }
];
function getCats() {
  var saved = load("bloom_cats", null);
  var out = [];
  if (Array.isArray(saved)) {
    saved.forEach(function (c) {
      if (c && c.id && c.name) {
        out.push({
          id: String(c.id), name: String(c.name),
          color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : CAT_COLORS[7],
          custom: !!c.custom
        });
      }
    });
  }
  CAT_DEFAULTS.forEach(function (d) {
    if (!out.some(function (c) { return c.id === d.id; })) {
      out.push({ id: d.id, name: d.name, color: d.color, custom: false });
    }
  });
  return out;
}
function setCats(c) { save("bloom_cats", c); }
function catOf(t) {
  var cats = getCats();
  for (var i = 0; i < cats.length; i++) if (cats[i].id === t.cat) return cats[i];
  return cats.filter(function (c) { return c.id === "other"; })[0];
}
function hexRgb(h) {
  return parseInt(h.slice(1, 3), 16) + " " + parseInt(h.slice(3, 5), 16) + " " + parseInt(h.slice(5, 7), 16);
}
function taskNameEl(t) {
  var tx = document.createElement("span");
  tx.className = "tx hl";
  tx.style.setProperty("--hl-rgb", hexRgb(catOf(t).color));
  tx.textContent = t.text;
  return tx;
}

// Tugas berulang: repeat = "none" | "daily" | "weekly" (days = 0..6, 0 = Minggu). Selesai per tanggal ada di doneDates.
var WD3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function isRep(t) { return t.repeat === "daily" || t.repeat === "weekly"; }
function occursOn(t, ds) {
  if (!isRep(t)) return t.date === ds;
  if (t.date && ds < t.date) return false;
  if (t.until && ds > t.until) return false;
  if (t.repeat === "daily") return true;
  return (t.days || []).indexOf(parseYmd(ds).getDay()) !== -1;
}
function isDone(t, ds) {
  return isRep(t) ? !!(t.doneDates && t.doneDates[ds || todayStr]) : !!t.done;
}
function repLabel(t) {
  if (t.repeat === "daily") return "Every day";
  if (t.repeat === "weekly" && t.days && t.days.length) {
    return t.days.slice().sort(function (a, b) { return (a + 6) % 7 - (b + 6) % 7; }).map(function (d) { return WD3[d]; }).join(", ");
  }
  return "";
}
// Shared Bloom confirmation dialog (replaces browser-native confirm for destructive actions).
window.bloomConfirm = function (message, opts) {
  opts = opts || {};
  return new Promise(function (resolve) {
    var old = document.getElementById("bloom-confirm");
    if (old) old.remove();
    var overlay = document.createElement("div"); overlay.id = "bloom-confirm"; overlay.className = "bc-overlay";
    overlay.innerHTML = '<div class="bc-card" role="dialog" aria-modal="true" aria-labelledby="bc-title" aria-describedby="bc-message"><h2 id="bc-title"></h2><p id="bc-message"></p><div class="bc-actions"><button type="button" class="bc-cancel">Batal</button><button type="button" class="bc-ok">' + (opts.confirmText || "Hapus") + '</button></div></div>';
    overlay.querySelector("#bc-title").textContent = opts.title || "Konfirmasi";
    overlay.querySelector("#bc-message").textContent = message || "Apakah kamu yakin ingin melanjutkan?";
    document.body.appendChild(overlay);
    var settled = false;
    function finish(value) { if (settled) return; settled = true; document.removeEventListener("keydown", key); overlay.remove(); resolve(value); }
    function key(e) { if (e.key === "Escape") finish(false); if (e.key === "Enter") finish(true); }
    overlay.querySelector(".bc-cancel").addEventListener("click", function () { finish(false); });
    overlay.querySelector(".bc-ok").addEventListener("click", function () { finish(true); });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) finish(false); });
    document.addEventListener("keydown", key); overlay.querySelector(".bc-cancel").focus();
  });
};

function sortTasks(list) {
  return list.slice().sort(function (a, b) {
    if (a.time && b.time) return a.time < b.time ? -1 : a.time > b.time ? 1 : 0;
    return a.time ? -1 : b.time ? 1 : 0;
  });
}
function dateLabel(s) {
  if (!s) return "";
  if (s === todayStr) return "Today";
  var p = s.split("-");
  return parseInt(p[2], 10) + " " + MONTHS[parseInt(p[1], 10) - 1].slice(0, 3);
}
function toggleTask(id, ds) {
  ds = ds || todayStr;
  var all = getTasks();
  all.forEach(function (x) {
    if (x.id !== id) return;
    if (isRep(x)) {
      x.doneDates = x.doneDates || {};
      if (x.doneDates[ds]) delete x.doneDates[ds]; else x.doneDates[ds] = true;
    } else { x.done = !x.done; x.doneDate = x.done ? todayStr : ""; }
  });
  setTasks(all);
  renderAll();
}
async function deleteTask(id) {
  var cur = getTasks().filter(function (x) { return x.id === id; })[0];
  if (cur && isRep(cur) && !(await bloomConfirm("Tugas berulang ini akan dihapus dari seluruh hari.", { title: "Hapus tugas berulang?" }))) return;
  setTasks(getTasks().filter(function (x) { return x.id !== id; }));
  renderAll();
}

function taskRow(t, full, ds) {
  ds = ds || todayStr;
  var dn = isDone(t, ds);
  var row = document.createElement("div");
  row.className = "tk" + (dn ? " done" : "");
  var cb = document.createElement("button");
  cb.className = "cb";
  cb.textContent = dn ? "✓" : "";
  cb.setAttribute("aria-label", "Tandai selesai");
  cb.addEventListener("click", function () { toggleTask(t.id, ds); });
  var lb = document.createElement("div");
  lb.className = "lb";
  lb.appendChild(taskNameEl(t));
  if (!full && t.time) {
    var tm = document.createElement("span");
    tm.className = "small"; tm.textContent = " " + t.time;
    lb.appendChild(tm);
  }
  if (full) {
    var meta = document.createElement("div");
    meta.className = "meta";
    var cat = catOf(t);
    var dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = cat.color;
    var info = [cat.name];
    if (t.time) info.push(t.time);
    if (isRep(t)) { info.push(repLabel(t)); if (t.until) info.push("until " + dateLabel(t.until)); }
    else if (t.date) info.push(dateLabel(t.date));
    if (t.est) info.push(t.est + " min");
    var mt = document.createElement("span");
    mt.textContent = info.join(" · ");
    meta.appendChild(dot);
    meta.appendChild(mt);
    lb.appendChild(meta);
  }
  row.appendChild(cb);
  row.appendChild(lb);
  if (full) {
    var x = document.createElement("button");
    x.className = "x";
    x.textContent = "✕";
    x.setAttribute("aria-label", "Hapus");
    x.addEventListener("click", function () { deleteTask(t.id); });
    var ed = document.createElement("button");
    ed.className = "x";
    ed.textContent = "✎";
    ed.setAttribute("aria-label", "Edit");
    ed.addEventListener("click", function () { openEdit(t); });
    lb.addEventListener("click", function () { openEdit(t); });
    row.appendChild(ed);
    row.appendChild(x);
  }
  return row;
}

function todayLists() {
  var tasks = getTasks(), open = [], done = [];
  tasks.forEach(function (t) {
    if (isRep(t)) {
      if (occursOn(t, todayStr)) (isDone(t, todayStr) ? done : open).push(t);
    } else if (t.done) {
      if (t.doneDate === todayStr) done.push(t);
    } else if (!t.date || t.date <= todayStr) open.push(t);
  });
  return { open: sortTasks(open), done: done, all: tasks };
}

// ===== Lipat tugas selesai =====
var doneOpen = load("bloom_done_open", false);
function doneBlock(list, doneTasks, full) {
  if (doneTasks.length === 0) return;
  var btn = document.createElement("button");
  btn.className = "dn-toggle";
  btn.setAttribute("aria-expanded", doneOpen ? "true" : "false");
  btn.textContent = "Completed (" + doneTasks.length + ") " + (doneOpen ? "▴" : "▾");
  btn.addEventListener("click", function () {
    doneOpen = !doneOpen;
    save("bloom_done_open", doneOpen);
    renderAll();
  });
  list.appendChild(btn);
  if (doneOpen) {
    doneTasks.forEach(function (t) { list.appendChild(taskRow(t, full)); });
  }
}

// ===== Home =====
function renderHome() {
  var h = now.getHours();
  $("#hm-hello").textContent = h < 5 ? "Good night!" : h < 12 ? "Good morning!" : h < 17 ? "Good afternoon!" : h < 21 ? "Good evening!" : "Good night!";
  $("#hm-date").textContent = (DAYS[now.getDay()] + ", " + now.getDate() + " " + MONTHS[now.getMonth()]).toUpperCase();

  var L = todayLists();
  var total = L.open.length + L.done.length;
  var done = L.done.length;
  var pct = total ? Math.round((done / total) * 100) : 0;
  $("#hm-pct").textContent = pct + "%";
  $("#hm-fill").style.width = pct + "%";
  $("#hm-count").textContent = done + " / " + total + " completed";

  var list = $("#hm-tasks");
  list.innerHTML = "";
  var openShown = L.open.slice(0, 4);
  if (openShown.length === 0) {
    var p = document.createElement("p");
    p.className = "empty";
    p.textContent = L.done.length ? "All done for today 🌿" : "Nothing planned yet. Add one small task.";
    list.appendChild(p);
  }
  openShown.forEach(function (t) { list.appendChild(taskRow(t, false)); });
  doneBlock(list, L.done, false);

  var next = L.open[0];
  var nt = $("#hm-nexttext");
  nt.textContent = "";
  if (next) {
    nt.appendChild(taskNameEl(next));
    if (next.time) nt.appendChild(document.createTextNode(" · " + next.time));
    if (next.est) nt.appendChild(document.createTextNode(" · " + next.est + " min"));
  } else {
    nt.textContent = "All clear for now";
  }

  var notes = load("bloom_notes", []);
  notes.sort(function (a, b) { return b.updated - a.updated; });
  var n = notes[0];
  $("#hm-notetext").textContent = n ? (n.title || n.body || "Untitled") : "No notes yet";

  var msg;
  if (total === 0) msg = "A fresh start. Add one small task whenever you're ready.";
  else if (done === 0) msg = "One small step is enough to begin. 🌱";
  else if (done < total) msg = "You're doing great! Keep going, you've got this ♡";
  else msg = "Everything done for today. Rest well 🌿";
  $("#hm-msg").textContent = msg;
}

// ===== Plan: Daily =====
function renderPlan() {
  var L = todayLists();
  var total = L.open.length + L.done.length;
  var done = L.done.length;
  $("#pl-date").textContent = DAYS[now.getDay()] + ", " + now.getDate() + " " + MONTHS[now.getMonth()];
  $("#pl-count").textContent = done + " / " + total;
  $("#pl-fill").style.width = (total ? Math.round((done / total) * 100) : 0) + "%";

  var list = $("#pl-list");
  list.innerHTML = "";
  L.open.forEach(function (t) { list.appendChild(taskRow(t, true)); });
  doneBlock(list, L.done, true);
  $("#pl-empty").hidden = total > 0;

  var up = L.all.filter(function (t) { return !t.done && t.date && t.date > todayStr; });
  up.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  var upEl = $("#pl-up");
  upEl.innerHTML = "";
  if (up.length === 0) {
    var p = document.createElement("p");
    p.className = "empty";
    p.style.color = "var(--on)";
    p.textContent = "Nothing scheduled ahead.";
    upEl.appendChild(p);
  }
  up.slice(0, 5).forEach(function (t) { upEl.appendChild(taskRow(t, true)); });
}

// ===== Plan: Calendar =====
function renderCalendar() {
  var y = calMonth.getFullYear();
  var m = calMonth.getMonth();
  $("#cal-title").textContent = MONTHS[m] + " " + y;
  var offset = (new Date(y, m, 1).getDay() + 6) % 7;
  var total = new Date(y, m + 1, 0).getDate();
  var tasks = getTasks();
  var has = {};
  for (var k = 1; k <= total; k++) {
    var dk = y + "-" + pad(m + 1) + "-" + pad(k);
    has[dk] = tasks.some(function (t) { return occursOn(t, dk) && !isDone(t, dk); });
  }

  var html = "";
  for (var i = 0; i < offset; i++) html += '<div class="cell"></div>';
  for (var d = 1; d <= total; d++) {
    var ds = y + "-" + pad(m + 1) + "-" + pad(d);
    var cls = "cell";
    if (ds === todayStr) cls += " today";
    if (ds === selDate) cls += " sel";
    if (has[ds]) cls += " has";
    html += '<button class="' + cls + '" data-date="' + ds + '">' + d + "<i></i></button>";
  }
  var grid = $("#cal-grid");
  grid.innerHTML = html;
  grid.querySelectorAll("button").forEach(function (b) {
    b.addEventListener("click", function () { selDate = b.dataset.date; renderCalendar(); });
  });

  var sd = parseYmd(selDate);
  $("#day-title").textContent = DAYS[sd.getDay()] + ", " + sd.getDate() + " " + MONTHS[sd.getMonth()];
  var dayTasks = sortTasks(tasks.filter(function (t) { return occursOn(t, selDate); }));
  var dl = $("#day-list");
  dl.innerHTML = "";
  dayTasks.forEach(function (t) { dl.appendChild(taskRow(t, true, selDate)); });
  $("#day-empty").textContent = "Nothing on this day. Tap + to add.";
  $("#day-empty").hidden = dayTasks.length > 0;
}

function renderAll() { renderHome(); renderPlan(); renderCalendar(); }

document.querySelectorAll("#views .chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll("#views .chip").forEach(function (x) { x.classList.remove("active"); });
    c.classList.add("active");
    currentView = c.dataset.v;
    $("#view-daily").hidden = currentView !== "daily";
    $("#view-calendar").hidden = currentView !== "calendar";
  });
});
$("#cal-prev").addEventListener("click", function () {
  calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1);
  renderCalendar();
});
$("#cal-next").addEventListener("click", function () {
  calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1);
  renderCalendar();
});

// ===== Form tugas (baru / edit): jam, tanggal, ulang =====
var chosenCat = "other";
var editingId = null, chosenRep = "none", chosenDays = [];
var DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
var REP_OPTS = [["none", "No repeat"], ["daily", "Every day"], ["weekly", "Certain days"]];

// kolom tambahan disisipkan lewat JS supaya index.html tidak perlu diubah
(function buildExtra() {
  var row = $("#overlay .row"), box = row.parentNode;
  function lab(t) { var l = document.createElement("label"); l.id = "f-lab-" + t.toLowerCase().replace(/\W+/g, ""); l.textContent = t; return l; }
  var time = document.createElement("input");
  time.id = "f-time"; time.type = "time"; time.className = "capture"; time.hidden = true;
  var timeButton = document.createElement("button");
  timeButton.type = "button"; timeButton.id = "f-time-open"; timeButton.className = "capture time-open";
  timeButton.textContent = "Pilih waktu (opsional)";
  timeButton.setAttribute("aria-haspopup", "dialog");
  var rep = document.createElement("div"); rep.className = "chips"; rep.id = "f-rep";
  REP_OPTS.forEach(function (o) {
    var c = document.createElement("button");
    c.type = "button"; c.className = "chip"; c.dataset.r = o[0]; c.textContent = o[1];
    c.addEventListener("click", function () { chosenRep = o[0]; renderRepeat(); });
    rep.appendChild(c);
  });
  var days = document.createElement("div"); days.className = "chips"; days.id = "f-days";
  DAY_ORDER.forEach(function (d) {
    var c = document.createElement("button");
    c.type = "button"; c.className = "chip"; c.dataset.d = d; c.textContent = WD3[d];
    c.addEventListener("click", function () {
      var i = chosenDays.indexOf(d);
      if (i === -1) chosenDays.push(d); else chosenDays.splice(i, 1);
      renderRepeat();
    });
    days.appendChild(c);
  });
  var uLab = lab("Repeat until (optional)"); uLab.id = "f-lab-until";
  var until = document.createElement("input");
  until.id = "f-until"; until.type = "date"; until.className = "capture";
  [lab("Time (optional)"), timeButton, time, lab("Repeat"), rep, days, uLab, until].forEach(function (n) { box.insertBefore(n, row); });
})();

// ===== Bloom-style time picker (keeps the original HH:MM value for reminders) =====
(function buildTimePicker() {
  var selectedHour = 0, selectedMinute = 0, pickerValue = "";
  var overlay = document.createElement("div");
  overlay.className = "bt-overlay"; overlay.id = "bloom-time-picker"; overlay.hidden = true;
  overlay.innerHTML = '<section class="bt-card" role="dialog" aria-modal="true" aria-labelledby="bt-title">' +
    '<div class="bt-kicker">BLOOM PLANNER</div><h2 id="bt-title">Choose a time</h2>' +
    '<p class="bt-subtitle">Atur jam pengingat tugasmu</p>' +
    '<div class="bt-preview"><span id="bt-preview-hour">--</span><i>:</i><span id="bt-preview-minute">--</span><small>24-hour</small></div>' +
    '<div class="bt-columns"><div class="bt-column-wrap"><label>JAM</label><div class="bt-options" id="bt-hours"></div></div>' +
    '<div class="bt-colon">:</div><div class="bt-column-wrap"><label>MENIT</label><div class="bt-options" id="bt-minutes"></div></div></div>' +
    '<div class="bt-actions"><button type="button" class="bt-cancel" id="bt-cancel">Cancel</button><button type="button" class="bt-save" id="bt-save">Save time</button></div>' +
    '</section>';
  document.body.appendChild(overlay);
  var hourList = overlay.querySelector("#bt-hours"), minuteList = overlay.querySelector("#bt-minutes");
  function padTime(n) { return String(n).padStart(2, "0"); }
  function updatePreview() {
    overlay.querySelector("#bt-preview-hour").textContent = padTime(selectedHour);
    overlay.querySelector("#bt-preview-minute").textContent = padTime(selectedMinute);
  }
  function makeOptions(container, max, kind) {
    container.innerHTML = "";
    for (var n = 0; n < max; n++) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "bt-option"; b.textContent = padTime(n); b.dataset.value = n;
      b.addEventListener("click", function () {
        var value = +this.dataset.value;
        if (kind === "hour") selectedHour = value; else selectedMinute = value;
        updatePreview(); renderOptions();
      });
      container.appendChild(b);
    }
  }
  function centerSelected(container, value) {
    var active = container.querySelector('.bt-option[data-value="' + value + '"]');
    if (active) active.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function renderOptions() {
    hourList.querySelectorAll(".bt-option").forEach(function (b) { b.classList.toggle("active", +b.dataset.value === selectedHour); });
    minuteList.querySelectorAll(".bt-option").forEach(function (b) { b.classList.toggle("active", +b.dataset.value === selectedMinute); });
  }
  makeOptions(hourList, 24, "hour"); makeOptions(minuteList, 60, "minute");
  function openPicker() {
    pickerValue = $("#f-time").value || "";
    if (pickerValue) {
      var parts = pickerValue.split(":"); selectedHour = +parts[0]; selectedMinute = +parts[1];
    } else {
      var now = new Date(); selectedHour = now.getHours(); selectedMinute = Math.round(now.getMinutes() / 5) * 5;
      if (selectedMinute >= 60) { selectedMinute = 0; selectedHour = (selectedHour + 1) % 24; }
    }
    updatePreview(); renderOptions();
    overlay.hidden = false;
    requestAnimationFrame(function () { centerSelected(hourList, selectedHour); centerSelected(minuteList, selectedMinute); });
  }
  function closePicker() { overlay.hidden = true; }
  $("#f-time-open").addEventListener("click", openPicker);
  overlay.querySelector("#bt-cancel").addEventListener("click", closePicker);
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closePicker(); });
  overlay.querySelector("#bt-save").addEventListener("click", function () {
    var value = padTime(selectedHour) + ":" + padTime(selectedMinute);
    $("#f-time").value = value;
    $("#f-time-open").textContent = value + "  ·  Ubah waktu";
    closePicker();
  });
  window.bloomTimePickerReset = function () {
    $("#f-time-open").textContent = "Pilih waktu (opsional)";
  };
  window.bloomTimePickerSync = function () {
    var value = $("#f-time").value;
    $("#f-time-open").textContent = value ? value + "  ·  Ubah waktu" : "Pilih waktu (opsional)";
  };
})();
function renderRepeat() {
  document.querySelectorAll("#f-rep .chip").forEach(function (c) { c.classList.toggle("active", c.dataset.r === chosenRep); });
  $("#f-days").hidden = chosenRep !== "weekly";
  $("#f-lab-until").hidden = $("#f-until").hidden = chosenRep === "none";
  document.querySelectorAll("#f-days .chip").forEach(function (c) { c.classList.toggle("active", chosenDays.indexOf(+c.dataset.d) !== -1); });
  var dl = $("#f-date").previousElementSibling;
  if (dl) dl.textContent = chosenRep === "none" ? "Date (optional)" : "Starts on (optional)";
}
function showSheet(title) {
  $("#overlay h2").textContent = title;
  $("#f-save").textContent = editingId ? "Save changes" : "Save";
  if (typeof renderCatChips === "function") renderCatChips();
  renderRepeat();
  $("#overlay").hidden = false;
  $("#f-name").focus();
}
function openSheet() {
  editingId = null;
  $("#f-name").value = "";
  var def = todayStr;
  if (currentPage === "plan" && currentView === "calendar") def = selDate;
  $("#f-date").value = def;
  $("#f-est").value = "";
  $("#f-time").value = "";
  if (window.bloomTimePickerReset) window.bloomTimePickerReset();
  $("#f-until").value = "";
  chosenCat = "other"; chosenRep = "none"; chosenDays = [];
  showSheet("New task");
}
function openEdit(t) {
  editingId = t.id;
  $("#f-name").value = t.text;
  $("#f-date").value = t.date || "";
  $("#f-est").value = t.est || "";
  $("#f-time").value = t.time || "";
  if (window.bloomTimePickerSync) window.bloomTimePickerSync();
  $("#f-until").value = t.until || "";
  chosenCat = t.cat || "other"; chosenRep = t.repeat || "none"; chosenDays = (t.days || []).slice();
  showSheet("Edit task");
}
function closeSheet() { $("#overlay").hidden = true; editingId = null; }
$("#hm-add").addEventListener("click", openSheet);
$("#pl-add").addEventListener("click", openSheet);
$("#fab").addEventListener("click", openSheet);
$("#f-cancel").addEventListener("click", closeSheet);
$("#overlay").addEventListener("click", function (e) { if (e.target === this) closeSheet(); });
$("#f-save").addEventListener("click", function () {
  var name = $("#f-name").value.trim();
  if (name === "") { $("#f-name").focus(); return; }
  var days = chosenRep === "weekly" ? chosenDays.slice() : [];
  if (chosenRep === "weekly" && !days.length) days = [parseYmd($("#f-date").value || todayStr).getDay()];
  var until = chosenRep === "none" ? "" : $("#f-until").value, start = $("#f-date").value;
  if (until && start && until < start) { alert("The end date must be on or after the start date."); $("#f-until").focus(); return; }
  var data = {
    until: until, text: name, cat: chosenCat, date: $("#f-date").value, est: parseInt($("#f-est").value, 10) || 0,
    time: $("#f-time").value || "", repeat: chosenRep, days: days
  };
  var tasks = getTasks();
  if (editingId) {
    tasks.forEach(function (x) {
      if (x.id !== editingId) return;
      for (var k in data) x[k] = data[k];
      if (isRep(x)) { x.done = false; x.doneDate = ""; } else { delete x.doneDates; }
    });
  } else {
    data.id = Date.now(); data.done = false;
    tasks.push(data);
  }
  setTasks(tasks);
  closeSheet();
  renderAll();
});

// ===== Timer Just Start =====
var minutes = 10;
var remaining = minutes * 60;
var endAt = 0;
var ticker = null;
function fmt(s) { return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
function drawTime() { $("#time").textContent = fmt(remaining); }
function stopTicker() { clearInterval(ticker); ticker = null; }
function tick() {
  remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
  drawTime();
  if (remaining <= 0) {
    stopTicker();
    $("#timer-btn").textContent = "Start";
    $("#timer-msg").textContent = "Done. Nice work 🌱";
    if (navigator.vibrate) navigator.vibrate(300);
    remaining = minutes * 60;
    drawTime();
  }
}
$("#timer-btn").addEventListener("click", function () {
  if (ticker) {
    stopTicker();
    remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    this.textContent = "Resume";
  } else {
    endAt = Date.now() + remaining * 1000;
    ticker = setInterval(tick, 250);
    this.textContent = "Pause";
    $("#timer-msg").textContent = "";
  }
});
$("#reset-btn").addEventListener("click", function () {
  stopTicker();
  remaining = minutes * 60;
  drawTime();
  $("#timer-btn").textContent = "Start";
  $("#timer-msg").textContent = "";
});
document.querySelectorAll("#chips .chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll("#chips .chip").forEach(function (x) { x.classList.remove("active"); });
    c.classList.add("active");
    minutes = parseInt(c.dataset.min, 10);
    stopTicker();
    remaining = minutes * 60;
    drawTime();
    $("#timer-btn").textContent = "Start";
    $("#timer-msg").textContent = "";
  });
});

// ===== Ganti hari otomatis kalau app dibiarkan terbuka lewat tengah malam =====
function refreshDate() {
  var n = new Date();
  var t = ymd(n);
  if (t === todayStr) return;
  now = n;
  todayStr = t;
  renderAll();
}
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) refreshDate();
});

drawTime();
renderAll();
showPage("home");
