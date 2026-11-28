
// ========================================
// BLOOM APP.JS
// Task Management + Editable Categories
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

if ($("#ver")) $("#ver").textContent = "Bloom v14 ✓";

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
  { id: "religion", name: "Keagamaan", emoji: "🌷", color: "#FFB3C7" },
  { id: "academic", name: "Akademik", emoji: "📚", color: "#A9D8FF" },
  { id: "health", name: "Kesehatan", emoji: "🍀", color: "#A8E6CF" },
  { id: "work", name: "Pekerjaan", emoji: "💼", color: "#FFC99B" },
  { id: "personal", name: "Personal", emoji: "🧸", color: "#C9B8FF" },
  { id: "other", name: "Lainnya", emoji: "✨", color: "#D5D8D1" }
];

var categories = load("bloom_categories", null);

if (!Array.isArray(categories) || categories.length === 0) {
  categories = defaultCategories.map(function (c) {
    return Object.assign({}, c);
  });
  save("bloom_categories", categories);
}

function saveCategories() {
  save("bloom_categories", categories);
}

function getCategory(id) {
  return categories.find(function (c) {
    return c.id === id;
  }) || categories.find(function (c) {
    return c.id === "other";
  }) || categories[0] || defaultCategories[5];
}

function validCategory(id) {
  if (categories.some(function (c) {
    return c.id === id;
  })) return id;

  var fallback = categories.find(function (c) {
    return c.id === "other";
  }) || categories[0];

  return fallback ? fallback.id : "";
}


// ========================================
// CATEGORY DISPLAY
// ========================================

var longPressTriggered = false;
var categoryActionMenu = null;

function closeCategoryActions() {
  if (categoryActionMenu) {
    categoryActionMenu.remove();
    categoryActionMenu = null;
  }
}

function showCategoryActions(category) {
  closeCategoryActions();

  var container = $("#category-options");
  if (!container) return;

  var menu = document.createElement("div");

  menu.style.cssText = [
    "display:flex",
    "gap:8px",
    "margin:10px 0 14px",
    "padding:10px",
    "border-radius:12px",
    "background:#F0F1ED",
    "align-items:center"
  ].join(";");

  var info = document.createElement("span");
  info.textContent = category.emoji + " " + category.name;
  info.style.cssText = "flex:1;font-size:13px;font-weight:700;color:#3F463E;";

  var editButton = document.createElement("button");
  editButton.type = "button";
  editButton.textContent = "Edit";
  editButton.style.cssText =
    "border:0;border-radius:9px;padding:9px 14px;background:#DCE6D9;color:#344333;font-weight:700;";

  var deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.textContent = "Hapus";
  deleteButton.style.cssText =
    "border:0;border-radius:9px;padding:9px 14px;background:#F8DDE1;color:#8B3D4A;font-weight:700;";

  editButton.addEventListener("click", function () {
    closeCategoryActions();
    editCategory(category.id);
  });

  deleteButton.addEventListener("click", function () {
    closeCategoryActions();
    deleteCategory(category.id);
  });

  menu.appendChild(info);
  menu.appendChild(editButton);
  menu.appendChild(deleteButton);

  container.insertAdjacentElement("afterend", menu);
  categoryActionMenu = menu;
}


// ========================================
// EDIT CATEGORY
// ========================================

function editCategory(id) {
  var category = categories.find(function (c) {
    return c.id === id;
  });

  if (!category) return;

  var newName = prompt("Ubah nama kategori:", category.name);
  if (newName === null) return;

  newName = newName.trim();

  if (!newName) {
    alert("Nama kategori tidak boleh kosong.");
    return;
  }

  var duplicate = categories.some(function (c) {
    return c.id !== id &&
      c.name.toLowerCase() === newName.toLowerCase();
  });

  if (duplicate) {
    alert("Nama kategori sudah digunakan.");
    return;
  }

  var newEmoji = prompt("Ubah emoji kategori:", category.emoji);
  if (newEmoji === null) return;

  var newColor = prompt(
    "Ubah warna kategori menggunakan kode HEX (contoh: #FFB3C7):",
    category.color
  );

  if (newColor === null) return;

  newColor = newColor.trim();

  if (!/^#[0-9A-Fa-f]{6}$/.test(newColor)) {
    alert("Kode warna tidak valid. Gunakan format HEX, misalnya #FFB3C7.");
    return;
  }

  category.name = newName;
  category.emoji = newEmoji.trim() || "🌷";
  category.color = newColor;

  saveCategories();
  renderCategoryOptions();
  renderAll();
}


// ========================================
// DELETE CATEGORY
// ========================================

function deleteCategory(id) {
  var category = categories.find(function (c) {
    return c.id === id;
  });

  if (!category) return;

  if (categories.length <= 1) {
    alert("Bloom harus memiliki minimal satu kategori.");
    return;
  }

  var fallback = categories.find(function (c) {
    return c.id !== id && c.id === "other";
  }) || categories.find(function (c) {
    return c.id !== id;
  });

  var confirmed = confirm(
    'Hapus kategori "' + category.name + '"?\n\n' +
    "Tugas yang memakai kategori ini akan dipindahkan ke " +
    fallback.name + "."
  );

  if (!confirmed) return;

  categories = categories.filter(function (c) {
    return c.id !== id;
  });

  var tasks = load("bloom_tasks", []);

  tasks.forEach(function (task) {
    if (task.category === id) {
      task.category = fallback.id;
    }
  });

  saveCategories();
  save("bloom_tasks", tasks);

  closeCategoryActions();
  renderCategoryOptions();
  renderAll();
}


// ========================================
// CATEGORY OPTIONS + LONG PRESS
// ========================================

function renderCategoryOptions() {
  var container = $("#category-options");
  var select = $("#f-category");

  if (!container || !select) return;

  var selectedId = select.value || "other";

  closeCategoryActions();

  container.innerHTML = "";
  select.innerHTML = "";

  categories.forEach(function (category) {
    var option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.emoji + " " + category.name;
    select.appendChild(option);

    var button = document.createElement("button");

    button.type = "button";
    button.className = "category-option";
    button.textContent = category.emoji + " " + category.name;
    button.style.backgroundColor = category.color;

    button.classList.toggle(
      "selected",
      category.id === selectedId
    );

    button.setAttribute(
      "aria-pressed",
      category.id === selectedId ? "true" : "false"
    );

    // Pilih kategori dengan tap biasa
    button.addEventListener("click", function () {
      if (longPressTriggered) {
        longPressTriggered = false;
        return;
      }

      select.value = category.id;
      closeCategoryActions();
      renderCategoryOptions();
    });

    // Tekan lama untuk menampilkan Edit dan Hapus
    var pressTimer = null;

    button.addEventListener("pointerdown", function (event) {
      if (event.button !== undefined && event.button !== 0) return;

      clearTimeout(pressTimer);

      pressTimer = setTimeout(function () {
        longPressTriggered = true;
        showCategoryActions(category);
      }, 600);
    });

    function cancelLongPress() {
      clearTimeout(pressTimer);
    }

    button.addEventListener("pointerup", cancelLongPress);
    button.addEventListener("pointerleave", cancelLongPress);
    button.addEventListener("pointercancel", cancelLongPress);

    button.addEventListener("contextmenu", function (event) {
      event.preventDefault();
    });

    container.appendChild(button);
  });

  select.value = categories.some(function (c) {
    return c.id === selectedId;
  }) ? selectedId : validCategory(selectedId);

  // Reset penanda setelah event klik dari long press selesai
  setTimeout(function () {
    longPressTriggered = false;
  }, 800);
}

function selectCategory(id) {
  var select = $("#f-category");
  if (!select) return;

  select.value = validCategory(id);
  renderCategoryOptions();
}


// ========================================
// CREATE CATEGORY
// ========================================

var categoryToggle = $("#category-create-toggle");
var categoryPanel = $("#category-create-panel");

var categoryNameInput = $("#new-category-name");
var categoryEmojiInput = $("#new-category-emoji");
var categoryColorInput = $("#new-category-color");

var categorySaveButton = $("#new-category-save");
var categoryCancelButton = $("#new-category-cancel");

if (categoryToggle && categoryPanel) {
  categoryToggle.addEventListener("click", function () {
    categoryPanel.hidden = !categoryPanel.hidden;

    if (!categoryPanel.hidden && categoryNameInput) {
      categoryNameInput.focus();
    }
  });
}

function resetCategoryForm() {
  if (categoryNameInput) categoryNameInput.value = "";
  if (categoryEmojiInput) categoryEmojiInput.value = "";

  if (categoryColorInput) {
    categoryColorInput.value = "#FFB3C7";
  }

  var previewName = $("#new-category-preview-name");
  var previewEmoji = $("#new-category-preview-emoji");
  var preview = $("#new-category-preview");

  if (previewName) previewName.textContent = "Nama kategori";
  if (previewEmoji) previewEmoji.textContent = "🌷";
  if (preview) preview.style.backgroundColor = "#FFB3C7";

  document.querySelectorAll("#bloom-palette .swatch").forEach(function (swatch) {
    swatch.classList.toggle(
      "selected",
      swatch.dataset.color === "#FFB3C7"
    );
  });
}

if (categoryCancelButton) {
  categoryCancelButton.addEventListener("click", function () {
    if (categoryPanel) categoryPanel.hidden = true;
    resetCategoryForm();
  });
}

if (categorySaveButton) {
  categorySaveButton.addEventListener("click", function () {
    var name = categoryNameInput.value.trim();
    var emoji = categoryEmojiInput.value.trim() || "🌷";
    var color = categoryColorInput.value || "#FFB3C7";

    if (!name) {
      categoryNameInput.focus();
      alert("Nama kategori belum diisi.");
      return;
    }

    var duplicate = categories.some(function (c) {
      return c.name.toLowerCase() === name.toLowerCase();
    });

    if (duplicate) {
      alert("Nama kategori sudah digunakan.");
      categoryNameInput.focus();
      return;
    }

    var id = "custom_" + Date.now();

    categories.push({
      id: id,
      name: name,
      emoji: emoji,
      color: color
    });

    saveCategories();

    $("#f-category").value = id;
    renderCategoryOptions();

    categoryPanel.hidden = true;
    resetCategoryForm();
  });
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

    if (!categories.some(function (c) {
      return c.id === x.category;
    })) {
      x.category = validCategory(x.category);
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

  var info = [prioLabel(t.priority)];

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
      category: validCategory("other"),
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

  $("#f-category").value = validCategory("other");
  renderCategoryOptions();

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

  if (categoryPanel) categoryPanel.hidden = true;

  resetCategoryForm();
  closeCategoryActions();

  $("#overlay").hidden = false;
  $("#f-name").focus();
}

function closeSheet() {
  $("#overlay").hidden = true;
  closeCategoryActions();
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

drawTime();
renderAll();
showPage("home");
