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
  var navName = (name === "focus" || name === "memory") ? "home" : name;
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
    if (!x.priority) { x.priority = "medium"; changed = true; }
    if (x.date === undefined) { x.date = ""; changed = true; }
    if (x.est === undefined) { x.est = 0; changed = true; }
  });
  if (changed) save("bloom_tasks", t);
  return t;
}
function setTasks(t) { save("bloom_tasks", t); }
var rank = { high: 0, medium: 1, low: 2 };
function sortTasks(list) {
  return list.slice().sort(function (a, b) { return rank[a.priority] - rank[b.priority]; });
}
function prioLabel(p) { return p === "high" ? "High" : p === "low" ? "Low" : "Medium"; }
function dateLabel(s) {
  if (!s) return "";
  if (s === todayStr) return "Today";
  var p = s.split("-");
  return parseInt(p[2], 10) + " " + MONTHS[parseInt(p[1], 10) - 1].slice(0, 3);
}
function toggleTask(id) {
  var all = getTasks();
  all.forEach(function (x) {
    if (x.id === id) { x.done = !x.done; x.doneDate = x.done ? todayStr : ""; }
  });
  setTasks(all);
  renderAll();
}
function deleteTask(id) {
  setTasks(getTasks().filter(function (x) { return x.id !== id; }));
  renderAll();
}

function taskRow(t, full) {
  var row = document.createElement("div");
  row.className = "tk" + (t.done ? " done" : "");
  var cb = document.createElement("button");
  cb.className = "cb";
  cb.textContent = t.done ? "✓" : "";
  cb.setAttribute("aria-label", "Tandai selesai");
  cb.addEventListener("click", function () { toggleTask(t.id); });
  var lb = document.createElement("div");
  lb.className = "lb";
  var tx = document.createElement("span");
  tx.className = "tx";
  tx.textContent = t.text;
  lb.appendChild(tx);
  if (full) {
    var meta = document.createElement("div");
    meta.className = "meta";
    var dot = document.createElement("span");
    dot.className = "dot " + t.priority;
    var info = [prioLabel(t.priority)];
    if (t.date) info.push(dateLabel(t.date));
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
    row.appendChild(x);
  }
  return row;
}

function todayLists() {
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
  var tasks = getTasks();
  return {
    open: sortTasks(tasks.filter(function (t) { return !t.done && (!t.date || t.date <= todayStr); })),
    done: tasks.filter(function (t) { return t.done && t.doneDate === todayStr; }),
    all: tasks
  };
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
  $("#hm-nexttext").textContent = next ? next.text + (next.est ? " · " + next.est + " min" : "") : "All clear for now";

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
  tasks.forEach(function (t) { if (t.date && !t.done) has[t.date] = true; });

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
  var dayTasks = sortTasks(tasks.filter(function (t) { return t.date === selDate; }));
  var dl = $("#day-list");
  dl.innerHTML = "";
  dayTasks.forEach(function (t) { dl.appendChild(taskRow(t, true)); });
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

// ===== Form tugas baru =====
var chosenPrio = "medium";
function openSheet() {
  $("#f-name").value = "";
  var def = todayStr;
  if (currentPage === "plan" && currentView === "calendar") def = selDate;
  $("#f-date").value = def;
  $("#f-est").value = "";
  chosenPrio = "medium";
  document.querySelectorAll("#prio .chip").forEach(function (x) {
    x.classList.toggle("active", x.dataset.p === "medium");
  });
  $("#overlay").hidden = false;
  $("#f-name").focus();
}
function closeSheet() { $("#overlay").hidden = true; }
$("#hm-add").addEventListener("click", openSheet);
$("#pl-add").addEventListener("click", openSheet);
$("#fab").addEventListener("click", openSheet);
$("#f-cancel").addEventListener("click", closeSheet);
$("#overlay").addEventListener("click", function (e) { if (e.target === this) closeSheet(); });
document.querySelectorAll("#prio .chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll("#prio .chip").forEach(function (x) { x.classList.remove("active"); });
    c.classList.add("active");
    chosenPrio = c.dataset.p;
  });
});
$("#f-save").addEventListener("click", function () {
  var name = $("#f-name").value.trim();
  if (name === "") { $("#f-name").focus(); return; }
  var tasks = getTasks();
  tasks.push({
    id: Date.now(), text: name, done: false, priority: chosenPrio,
    date: $("#f-date").value, est: parseInt($("#f-est").value, 10) || 0
  });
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

drawTime();
renderAll();
showPage("home");
