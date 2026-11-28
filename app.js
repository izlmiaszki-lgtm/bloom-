
// ========================================
// BLOOM APP.JS
// Task Management + Custom Category System
// ========================================

function $(s) {
  return document.querySelector(s);
}

function load(key, fallback) {
  try {
    var v = JSON.parse(localStorage.getItem(key));
    return v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function pad(n) {
  return (n < 10 ? "0" : "") + n;
}

function ymd(d) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function parseYmd(s) {
  var p = s.split("-");
  return new Date(+p[0], +p[1] - 1, +p[2]);
}

if ($("#ver")) $("#ver").textContent = "Bloom v12 ✓";

var hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

var bulan = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
];

var now = new Date();
var todayStr = ymd(now);

var currentPage = "home";
var currentView = "tasks";
var currentFilter = "today";

var calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
var selDate = todayStr;


// ========================================
// CATEGORY SYSTEM
// ========================================

var defaultCategories = [
  { id: "religion", name: "Keagamaan", emoji: "🌷", color: "#F5B9C8" },
  { id: "academic", name: "Akademik", emoji: "📚", color: "#AFC9F5" },
  { id: "health", name: "Kesehatan", emoji: "🍀", color: "#B9DDAF" },
  { id: "work", name: "Pekerjaan", emoji: "💼", color: "#F5D18E" },
  { id: "personal", name: "Personal", emoji: "🧸", color: "#D4B8ED" },
  { id: "other", name: "Lainnya", emoji: "✨", color: "#D5D8D1" }
];

var categories = load("bloom_categories", null);

if (!Array.isArray(categories) || categories.length === 0) {
  categories = defaultCategories.slice();
  save("bloom_categories", categories);
}

function getCategory(id) {
  return categories.find(function (c) {
    return c.id === id;
  }) || categories.find(function (c) {
    return c.id === "other";
  }) || defaultCategories[5];
}

function categoryLabel(id) {
  var c = getCategory(id);
  return c.emoji + " " + c.name;
}

function categoryColor(id) {
  return getCategory(id).color;
}

function validCategory(id) {
  return categories.some(function (c) {
    return c.id === id;
  }) ? id : "other";
}

function saveCategories() {
  save("bloom_categories", categories);
}

function renderCategoryOptions() {
  var select = $("#f-category");
  if (!select) return;

  var previous = select.value;

  select.innerHTML = '<option value="">Pilih kategori</option>';

  categories.forEach(function (c) {
    var option = document.createElement("option");
    option.value = c.id;
    option.textContent = c.emoji + " " + c.name;
    select.appendChild(option);
  });

  select.value = categories.some(function (c) {
    return c.id === previous;
  }) ? previous : "other";
}

function createCategoryUI() {
  var select = $("#f-category");
  if (!select || $("#category-tools")) return;

  var wrapper = document.createElement("div");
  wrapper.id = "category-tools";
  wrapper.style.marginTop = "8px";

  var addButton = document.createElement("button");
  addButton.type = "button";
  addButton.textContent = "+ Buat kategori";
  addButton.style.cssText =
    "border:0;background:none;color:#788D75;padding:6px 0;" +
    "font:inherit;font-size:13px;font-weight:700;cursor:pointer;";

  var panel = document.createElement("div");
  panel.id = "category-create-panel";
  panel.hidden = true;
  panel.style.cssText =
    "margin-top:8px;padding:12px;border:1px solid #EAECE8;" +
    "border-radius:12px;background:#F7F7F4;";

  var nameLabel = document.createElement("label");
  nameLabel.textContent = "Nama kategori";
  nameLabel.style.cssText = "display:block;font-size:12px;margin-bottom:5px;";

  var nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.placeholder = "Contoh: Belajar bahasa";
  nameInput.maxLength = 24;
  nameInput.className = "capture";
  nameInput.style.width = "100%";

  var emojiLabel = document.createElement("label");
  emojiLabel.textContent = "Emoji";
  emojiLabel.style.cssText =
    "display:block;font-size:12px;margin:10px 0 5px;";

  var emojiInput = document.createElement("input");
  emojiInput.type = "text";
  emojiInput.placeholder = "🌼";
  emojiInput.maxLength = 4;
  emojiInput.className = "capture";
  emojiInput.style.width = "100%";

  var colorLabel = document.createElement("label");
  colorLabel.textContent = "Pilih warna";
  colorLabel.style.cssText =
    "display:block;font-size:12px;margin:10px 0 7px;";

  var palette = [
    "#F5B9C8", "#F7C6A5", "#F5D18E",
    "#DCE79C", "#B9DDAF", "#A8DCD2",
    "#AFC9F5", "#C5B8F0", "#D4B8ED",
    "#E8B9D9", "#D5D8D1", "#B9C5B8"
  ];

  var selectedColor = palette[0];

  var colors = document.createElement("div");
  colors.style.cssText =
    "display:flex;flex-wrap:wrap;gap:9px;align-items:center;";

  palette.forEach(function (color) {
    var swatch = document.createElement("button");
    swatch.type = "button";
    swatch.setAttribute("aria-label", "Pilih warna " + color);
    swatch.style.cssText =
      "width:27px;height:27px;border-radius:50%;border:2px solid transparent;" +
      "background:" + color + ";cursor:pointer;";

    swatch.addEventListener("click", function () {
      selectedColor = color;

      colors.querySelectorAll("button").forEach(function (b) {
        b.style.borderColor = "transparent";
      });

      swatch.style.borderColor = "#3F463E";
    });

    colors.appendChild(swatch);
  });

  var customColor = document.createElement("input");
  customColor.type = "color";
  customColor.value = selectedColor;
  customColor.title = "Pilih warna sendiri";
  customColor.style.cssText =
    "width:30px;height:30px;padding:0;border:0;background:none;cursor:pointer;";

  customColor.addEventListener("input", function () {
    selectedColor = customColor.value;

    colors.querySelectorAll("button").forEach(function (b) {
      b.style.borderColor = "transparent";
    });
  });

  colors.appendChild(customColor);

  var actions = document.createElement("div");
  actions.style.cssText =
    "display:flex;gap:8px;margin-top:13px;";

  var cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Batal";
  cancel.className = "chip";

  var create = document.createElement("button");
  create.type = "button";
  create.textContent = "Simpan kategori";
  create.className = "btn-main";

  cancel.addEventListener("click", function () {
    panel.hidden = true;
    nameInput.value = "";
    emojiInput.value = "";
  });

  create.addEventListener("click", function () {
    var name = nameInput.value.trim();
    var emoji = emojiInput.value.trim() || "🌼";

    if (!name) {
      nameInput.focus();
      return;
    }

    var duplicate = categories.some(function (c) {
      return c.name.toLowerCase() === name.toLowerCase();
    });

    if (duplicate) {
      alert("Nama kategori sudah digunakan.");
      nameInput.focus();
      return;
    }

    var id = "custom_" + Date.now();

    categories.push({
      id: id,
      name: name,
      emoji: emoji,
      color: selectedColor
    });

    saveCategories();
    renderCategoryOptions();

    $("#f-category").value = id;

    panel.hidden = true;
    nameInput.value = "";
    emojiInput.value = "";

    selectedColor = palette[0];
    customColor.value = selectedColor;
  });

  actions.appendChild(cancel);
  actions.appendChild(create);

  panel.appendChild(nameLabel);
  panel.appendChild(nameInput);
  panel.appendChild(emojiLabel);
  panel.appendChild(emojiInput);
  panel.appendChild(colorLabel);
  panel.appendChild(colors);
  panel.appendChild(actions);

  addButton.addEventListener("click", function () {
    panel.hidden = !panel.hidden;

    if (!panel.hidden) {
      nameInput.focus();
    }
  });

  wrapper.appendChild(addButton);
  wrapper.appendChild(panel);

  select.insertAdjacentElement("afterend", wrapper);
}


// ========================================
// NAVIGATION
// ========================================

function showPage(name) {
  currentPage = name;

  document.querySelectorAll(".page").forEach(function (p) {
    p.hidden = p.id !== "page-" + name;
  });

  document.querySelectorAll(".nav button").forEach(function (b) {
    b.classList.toggle(
      "active",
      b.dataset.page === name ||
      (name === "focus" && b.dataset.page === "home")
    );
  });

  $("#fab").hidden = !(name === "home" || name === "plan");

  window.scrollTo(0, 0);
}

document.querySelectorAll(".nav button").forEach(function (b) {
  b.addEventListener("click", function () {
    showPage(b.dataset.page);
  });
});

$("#just-start").addEventListener("click", function () {
  showPage("focus");
});

$("#focus-back").addEventListener("click", function () {
  showPage("home");
});


// ========================================
// GREETING AND DATE
// ========================================

var jam = now.getHours();

var sapa =
  jam < 11 ? "Selamat pagi" :
  jam < 15 ? "Selamat siang" :
  jam < 18 ? "Selamat sore" :
  "Selamat malam";

$("#greeting-text").textContent = sapa + " 🌱";

$("#date-text").textContent =
  hari[now.getDay()] + ", " +
  now.getDate() + " " +
  bulan[now.getMonth()] + " " +
  now.getFullYear();


// ========================================
// WEEKLY CALENDAR
// ========================================

(function buildWeek() {
  var start = new Date(now);

  start.setDate(
    now.getDate() - ((now.getDay() + 6) % 7)
  );

  var html = "";

  for (var i = 0; i < 7; i++) {
    var d = new Date(start);
    d.setDate(start.getDate() + i);

    var isToday = d.toDateString() === now.toDateString();

    html +=
      '<div class="day' + (isToday ? " today" : "") + '">' +
      hari[d.getDay()].slice(0, 3) +
      "<b>" + d.getDate() + "</b></div>";
  }

  $("#week").innerHTML = html;
})();


// ========================================
// TASK DATA AND STORAGE
// ========================================

function getTasks() {
  var t = load("bloom_tasks", []);
  var changed = false;

  t.forEach(function (x, i) {
    if (!x.id) {
      x.id = Date.now() + i;
      changed = true;
    }

    if (!x.priority) {
      x.priority = "medium";
      changed = true;
    }

    if (x.date === undefined) {
      x.date = "";
      changed = true;
    }

    if (x.est === undefined) {
      x.est = 0;
      changed = true;
    }

    if (x.done === undefined) {
      x.done = false;
      changed = true;
    }

    // Preserve old category IDs when possible.
    // Unknown categories become "other".
    var oldCategory = x.category;

    if (!categories.some(function (c) {
      return c.id === oldCategory;
    })) {
      x.category = "other";
      changed = true;
    }
  });

  if (changed) save("bloom_tasks", t);

  return t;
}

function setTasks(t) {
  save("bloom_tasks", t);
}


// ========================================
// TASK HELPERS
// ========================================

var rank = {
  high: 0,
  medium: 1,
  low: 2
};

function sortTasks(list) {
  return list.slice().sort(function (a, b) {
    return rank[a.priority] - rank[b.priority];
  });
}

function prioLabel(p) {
  return p === "high"
    ? "Tinggi"
    : p === "low"
    ? "Rendah"
    : "Sedang";
}

function dateLabel(s) {
  if (!s) return "";

  if (s === todayStr) return "Hari ini";

  var p = s.split("-");

  return parseInt(p[2], 10) + " " +
    bulan[parseInt(p[1], 10) - 1].slice(0, 3);
}


// ========================================
// CREATE TASK ITEM
// ========================================

function makeItem(t) {
  var li = document.createElement("li");

  if (t.done) li.className = "done";

  li.dataset.category = validCategory(t.category);

  var check = document.createElement("button");

  check.className = "check";
  check.textContent = t.done ? "✓" : "";
  check.setAttribute("aria-label", "Tandai selesai");

  check.addEventListener("click", function () {
    var all = getTasks();

    all.forEach(function (x) {
      if (x.id === t.id) {
        x.done = !x.done;
        x.doneDate = x.done ? todayStr : "";
      }
    });

    setTasks(all);
    renderAll();
  });

  var body = document.createElement("div");
  body.className = "body";

  var label = document.createElement("span");
  label.className = "label";
  label.textContent = t.text;

  var meta = document.createElement("div");
  meta.className = "meta";

  var category = getCategory(t.category);

  var categoryTag = document.createElement("span");
  categoryTag.textContent = category.emoji + " " + category.name;
  categoryTag.style.cssText =
    "display:inline-block;padding:2px 7px;border-radius:6px;" +
    "background:" + category.color + ";color:#3F463E;" +
    "font-size:11px;font-weight:700;";

  var dot = document.createElement("span");
  dot.className = "dot " + t.priority;

  var info = [
    prioLabel(t.priority)
  ];

  if (t.date) info.push(dateLabel(t.date));
  if (t.est) info.push(t.est + " mnt");

  var metaText = document.createElement("span");
  metaText.textContent = info.join(" · ");

  meta.appendChild(categoryTag);
  meta.appendChild(dot);
  meta.appendChild(metaText);

  body.appendChild(label);
  body.appendChild(meta);

  var del = document.createElement("button");
  del.className = "del";
  del.textContent = "✕";
  del.setAttribute("aria-label", "Hapus");

  del.addEventListener("click", function () {
    setTasks(
      getTasks().filter(function (x) {
        return x.id !== t.id;
      })
    );

    renderAll();
  });

  li.appendChild(check);
  li.appendChild(body);
  li.appendChild(del);

  return li;
}


// ========================================
// RENDER HOME
// ========================================

function renderHome() {
  var tasks = getTasks();

  var open = tasks.filter(function (t) {
    return !t.done && (!t.date || t.date <= todayStr);
  });

  var doneToday = tasks.filter(function (t) {
    return t.done && t.doneDate === todayStr;
  });

  var listEl = $("#task-list");
  listEl.innerHTML = "";

  sortTasks(open)
    .concat(doneToday)
    .forEach(function (t) {
      listEl.appendChild(makeItem(t));
    });

  $("#empty-text").hidden =
    open.length + doneToday.length > 0;

  $("#stat-done").textContent = doneToday.length;
  $("#stat-left").textContent = open.length;
}


// ========================================
// RENDER PLAN
// ========================================

function renderPlan() {
  var tasks = getTasks();

  var list = tasks.filter(function (t) {
    if (currentFilter === "done") return t.done;
    if (t.done) return false;

    if (currentFilter === "today") {
      return t.date && t.date <= todayStr;
    }

    if (currentFilter === "upcoming") {
      return t.date && t.date > todayStr;
    }

    return !t.date;
  });

  var listEl = $("#plan-list");
  listEl.innerHTML = "";

  sortTasks(list).forEach(function (t) {
    listEl.appendChild(makeItem(t));
  });

  var msgs = {
    today: "Tidak ada tugas bertanggal hari ini.",
    upcoming: "Belum ada tugas mendatang.",
    none: "Tidak ada tugas tanpa jadwal.",
    done: "Belum ada tugas selesai."
  };

  $("#plan-empty").textContent = msgs[currentFilter];
  $("#plan-empty").hidden = list.length > 0;
}


// ========================================
// RENDER CALENDAR
// ========================================

function renderCalendar() {
  var y = calMonth.getFullYear();
  var m = calMonth.getMonth();

  $("#cal-title").textContent = bulan[m] + " " + y;

  var offset = (new Date(y, m, 1).getDay() + 6) % 7;
  var total = new Date(y, m + 1, 0).getDate();

  var tasks = getTasks();
  var has = {};

  tasks.forEach(function (t) {
    if (t.date && !t.done) has[t.date] = true;
  });

  var grid = $("#cal-grid");
  var html = "";

  for (var i = 0; i < offset; i++) {
    html += '<div class="cell"></div>';
  }

  for (var d = 1; d <= total; d++) {
    var ds = y + "-" + pad(m + 1) + "-" + pad(d);

    var cls = "cell";

    if (ds === todayStr) cls += " today";
    if (ds === selDate) cls += " sel";
    if (has[ds]) cls += " has";

    html +=
      '<button type="button" class="' + cls +
      '" data-date="' + ds + '">' +
      d + "<i></i></button>";
  }

  grid.innerHTML = html;

  // Event delegation keeps date selection reliable after rerender.
  grid.onclick = function (e) {
    var button = e.target.closest("button[data-date]");
    if (!button) return;

    selDate = button.dataset.date;
    renderCalendar();
  };

  var sd = parseYmd(selDate);

  $("#day-title").textContent =
    hari[sd.getDay()] + ", " +
    sd.getDate() + " " +
    bulan[sd.getMonth()];

  var dayTasks = tasks.filter(function (t) {
    return t.date === selDate;
  });

  var dayList = $("#day-list");
  dayList.innerHTML = "";

  sortTasks(dayTasks).forEach(function (t) {
    dayList.appendChild(makeItem(t));
  });

  $("#day-empty").textContent =
    "Belum ada tugas di tanggal ini. Tap + untuk menambah.";

  $("#day-empty").hidden = dayTasks.length > 0;
}


function renderAll() {
  renderHome();
  renderPlan();
  renderCalendar();
}


// ========================================
// TASK / CALENDAR TABS
// ========================================

document.querySelectorAll("#views .chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll("#views .chip").forEach(function (x) {
      x.classList.remove("active");
    });

    c.classList.add("active");
    currentView = c.dataset.v;

    $("#view-tasks").hidden = currentView !== "tasks";
    $("#view-calendar").hidden = currentView !== "calendar";
  });
});


$("#cal-prev").addEventListener("click", function () {
  calMonth = new Date(
    calMonth.getFullYear(),
    calMonth.getMonth() - 1,
    1
  );

  renderCalendar();
});


$("#cal-next").addEventListener("click", function () {
  calMonth = new Date(
    calMonth.getFullYear(),
    calMonth.getMonth() + 1,
    1
  );

  renderCalendar();
});


// ========================================
// QUICK ADD
// ========================================

$("#task-input").addEventListener("keydown", function (e) {
  var v = this.value.trim();

  if (e.key === "Enter" && v !== "") {
    var tasks = getTasks();

    tasks.push({
      id: Date.now(),
      text: v,
      done: false,
      priority: "medium",
      category: "other",
      date: "",
      est: 0
    });

    setTasks(tasks);
    this.value = "";

    renderAll();
  }
});


// ========================================
// PLAN FILTERS
// ========================================

document.querySelectorAll("#filters .chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll("#filters .chip").forEach(function (x) {
      x.classList.remove("active");
    });

    c.classList.add("active");
    currentFilter = c.dataset.f;

    renderPlan();
  });
});


// ========================================
// ADD TASK FORM
// ========================================

var chosenPrio = "medium";

function openSheet() {
  $("#f-name").value = "";

  renderCategoryOptions();
  createCategoryUI();

  $("#f-category").value = "other";

  var defDate = "";

  if (currentPage === "home") {
    defDate = todayStr;
  } else if (
    currentPage === "plan" &&
    currentView === "calendar"
  ) {
    defDate = selDate;
  }

  $("#f-date").value = defDate;
  $("#f-est").value = "";

  chosenPrio = "medium";

  document.querySelectorAll("#prio .chip").forEach(function (x) {
    x.classList.toggle("active", x.dataset.p === "medium");
  });

  var panel = $("#category-create-panel");
  if (panel) panel.hidden = true;

  $("#overlay").hidden = false;
  $("#f-name").focus();
}

function closeSheet() {
  $("#overlay").hidden = true;
}

$("#fab").addEventListener("click", openSheet);
$("#f-cancel").addEventListener("click", closeSheet);

$("#overlay").addEventListener("click", function (e) {
  if (e.target === this) closeSheet();
});


// PRIORITY SELECTION

document.querySelectorAll("#prio .chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll("#prio .chip").forEach(function (x) {
      x.classList.remove("active");
    });

    c.classList.add("active");
    chosenPrio = c.dataset.p;
  });
});


// SAVE TASK

$("#f-save").addEventListener("click", function () {
  var name = $("#f-name").value.trim();

  if (name === "") {
    $("#f-name").focus();
    return;
  }

  var tasks = getTasks();

  tasks.push({
    id: Date.now(),
    text: name,
    done: false,
    priority: chosenPrio,
    category: validCategory($("#f-category").value),
    date: $("#f-date").value,
    est: parseInt($("#f-est").value, 10) || 0
  });

  setTasks(tasks);

  closeSheet();
  renderAll();
});


// ========================================
// FOCUS TIMER
// ========================================

var minutes = 10;
var remaining = minutes * 60;
var endAt = 0;
var ticker = null;

function fmt(s) {
  var m = Math.floor(s / 60);
  var r = s % 60;

  return pad(m) + ":" + pad(r);
}

function drawTime() {
  $("#time").textContent = fmt(remaining);
}

function stopTicker() {
  clearInterval(ticker);
  ticker = null;
}

function tick() {
  remaining = Math.max(
    0,
    Math.round((endAt - Date.now()) / 1000)
  );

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
  if (ticker) {
    stopTicker();

    remaining = Math.max(
      0,
      Math.round((endAt - Date.now()) / 1000)
    );

    this.textContent = "Lanjut";
  } else {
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

document.querySelectorAll("#chips .chip").forEach(function (c) {
  c.addEventListener("click", function () {
    document.querySelectorAll("#chips .chip").forEach(function (x) {
      x.classList.remove("active");
    });

    c.classList.add("active");

    minutes = parseInt(c.dataset.min, 10);

    stopTicker();

    remaining = minutes * 60;
    drawTime();

    $("#timer-btn").textContent = "Mulai";
    $("#timer-msg").textContent = "";
  });
});


// ========================================
// INITIALIZE BLOOM
// ========================================

renderCategoryOptions();
createCategoryUI();

drawTime();
renderAll();
showPage("home");
