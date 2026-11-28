function $(s) { return document.querySelector(s); }
function load(key, fallback) {
  try { var v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; }
  catch (e) { return fallback; }
}
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

// ===== Navigasi =====
function showPage(name) {
  document.querySelectorAll(".page").forEach(function (p) {
    p.hidden = p.id !== "page-" + name;
  });
  document.querySelectorAll(".nav button").forEach(function (b) {
    b.classList.toggle("active", b.dataset.page === name || (name === "focus" && b.dataset.page === "home"));
  });
  window.scrollTo(0, 0);
}
document.querySelectorAll(".nav button").forEach(function (b) {
  b.addEventListener("click", function () { showPage(b.dataset.page); });
});
$("#just-start").addEventListener("click", function () { showPage("focus"); });
$("#focus-back").addEventListener("click", function () { showPage("home"); });

// ===== Sapaan, tanggal, deretan hari =====
var hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
var bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
var now = new Date();
var jam = now.getHours();
var sapa = jam < 11 ? "Selamat pagi" : jam < 15 ? "Selamat siang" : jam < 18 ? "Selamat sore" : "Selamat malam";
$("#greeting-text").textContent = sapa + " 🌱";
$("#date-text").textContent = hari[now.getDay()] + ", " + now.getDate() + " " + bulan[now.getMonth()] + " " + now.getFullYear();

(function buildWeek() {
  var start = new Date(now);
  var diff = (now.getDay() + 6) % 7; // mundur ke hari Senin
  start.setDate(now.getDate() - diff);
  var html = "";
  for (var i = 0; i < 7; i++) {
    var d = new Date(start);
    d.setDate(start.getDate() + i);
    var isToday = d.toDateString() === now.toDateString();
    html += '<div class="day' + (isToday ? " today" : "") + '">' +
      hari[d.getDay()].slice(0, 3) + "<b>" + d.getDate() + "</b></div>";
  }
  $("#week").innerHTML = html;
})();

// ===== Tugas =====
var listEl = $("#task-list");
var inputEl = $("#task-input");

function renderTasks() {
  var tasks = load("bloom_tasks", []);
  listEl.innerHTML = "";
  var done = 0;
  tasks.forEach(function (t, i) {
    if (t.done) done++;
    var li = document.createElement("li");
    if (t.done) li.className = "done";

    var check = document.createElement("button");
    check.className = "check";
    check.textContent = t.done ? "✓" : "";
    check.setAttribute("aria-label", "Tandai selesai");
    check.addEventListener("click", function () {
      var cur = load("bloom_tasks", []);
      cur[i].done = !cur[i].done;
      save("bloom_tasks", cur);
      renderTasks();
    });

    var label = document.createElement("span");
    label.className = "label";
    label.textContent = t.text;

    var del = document.createElement("button");
    del.className = "del";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Hapus");
    del.addEventListener("click", function () {
      var cur = load("bloom_tasks", []);
      cur.splice(i, 1);
      save("bloom_tasks", cur);
      renderTasks();
    });

    li.appendChild(check);
    li.appendChild(label);
    li.appendChild(del);
    listEl.appendChild(li);
  });
  $("#empty-text").hidden = tasks.length > 0;
  $("#stat-done").textContent = done;
  $("#stat-left").textContent = tasks.length - done;
}

inputEl.addEventListener("keydown", function (e) {
  if (e.key === "Enter" && inputEl.value.trim() !== "") {
    var tasks = load("bloom_tasks", []);
    tasks.push({ text: inputEl.value.trim(), done: false });
    save("bloom_tasks", tasks);
    inputEl.value = "";
    renderTasks();
  }
});
renderTasks();

// ===== Timer Just Start =====
var minutes = 10;
var remaining = minutes * 60;
var endAt = 0;
var ticker = null;

function fmt(s) {
  var m = Math.floor(s / 60), r = s % 60;
  return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
}
function drawTime() { $("#time").textContent = fmt(remaining); }

function stopTicker() { clearInterval(ticker); ticker = null; }

function tick() {
  remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
  drawTime();
  if (remaining <= 0) {
    stopTicker();
    $("#timer-btn").textContent = "Mulai";
    $("#timer-msg").textContent = "Selesai. Kerja bagus 🌱";
    if (navigator.vibrate) navigator.vibrate(300);
    remaining = minutes * 60;
  }
}

$("#timer-btn").addEventListener("click", function () {
  if (ticker) { // jeda
    stopTicker();
    remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    this.textContent = "Lanjut";
  } else { // mulai atau lanjut
    endAt = Date.now() + remaining * 1000;
    ticker = setInterval(tick, 250);
    this.textContent = "Jeda";
    $("#timer-msg").textContent = "";
  }
});

$("#reset-btn").addEventListener("click", function () {
  stopTicker();
  remaining = minutes * 60;
  drawTime();
  $("#timer-btn").textContent = "Mulai";
  $("#timer-msg").textContent = "";
});

document.querySelectorAll(".chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("active"); });
    c.classList.add("active");
    minutes = parseInt(c.dataset.min, 10);
    stopTicker();
    remaining = minutes * 60;
    drawTime();
    $("#timer-btn").textContent = "Mulai";
    $("#timer-msg").textContent = "";
  });
});
drawTime();
