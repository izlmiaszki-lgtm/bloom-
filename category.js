/* Bloom - kategori tugas: pilih, tambah, edit, hapus, warna.
   Butuh app.js (getCats, setCats, catOf, hexRgb, CAT_COLORS, getTasks, setTasks, renderAll, chosenCat). */
(function () {
  "use strict";

  var ov = null;

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function btn(cls, text, fn) {
    var b = h("button", cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function countFor(id) {
    return getTasks().filter(function (t) { return catOf(t).id === id; }).length;
  }
  function chip(c, active, fn) {
    var b = h("button", "chip cat-chip" + (active ? " active" : ""));
    b.type = "button";
    b.style.setProperty("--hl-rgb", hexRgb(c.color));
    b.appendChild(h("i", "cat-dot"));
    b.appendChild(document.createTextNode(c.name));
    b.addEventListener("click", fn);
    return b;
  }

  // ===== Sheet kategori (di atas form New Task) =====
  function show(node) {
    if (!ov) {
      ov = h("div", "overlay cat-ov");
      ov.hidden = true;
      ov.addEventListener("click", function (e) { if (e.target === ov) closeCat(); });
      document.body.appendChild(ov);
    }
    ov.innerHTML = "";
    var s = h("div", "sheet");
    s.appendChild(node);
    ov.appendChild(s);
    ov.hidden = false;
  }
  function closeCat() {
    if (ov) ov.hidden = true;
    renderCatChips();
  }

  // ===== Chip kategori di form New Task =====
  function renderCatChips() {
    var box = document.getElementById("cat-chips");
    if (!box) return;
    var cats = getCats();
    if (!cats.some(function (c) { return c.id === chosenCat; })) chosenCat = "other";
    box.innerHTML = "";
    cats.forEach(function (c) {
      box.appendChild(chip(c, c.id === chosenCat, function () {
        chosenCat = c.id;
        renderCatChips();
      }));
    });
    var add = btn("chip cat-chip cat-add", "+ New", function () { openEditor(null, closeCat); });
    box.appendChild(add);
  }
  window.renderCatChips = renderCatChips;

  // ===== Daftar kategori =====
  function openManager() {
    var wrap = h("div");
    wrap.appendChild(h("h2", "", "Categories"));
    getCats().forEach(function (c) {
      var n = countFor(c.id);
      var row = btn("cat-row", "", function () { openEditor(c.id, openManager); });
      var dot = h("i", "cat-dot");
      dot.style.background = c.color;
      row.appendChild(dot);
      row.appendChild(h("span", "cat-nm", c.name));
      row.appendChild(h("span", "cat-n", n + (n === 1 ? " task" : " tasks")));
      wrap.appendChild(row);
    });
    var row2 = h("div", "row");
    row2.appendChild(btn("btn-main", "+ New", function () { openEditor(null, openManager); }));
    row2.appendChild(btn("btn-main btn-soft", "Done", closeCat));
    wrap.appendChild(row2);
    show(wrap);
  }

  // ===== Tambah / edit kategori =====
  function openEditor(id, back) {
    var cats = getCats();
    var cur = id ? cats.filter(function (c) { return c.id === id; })[0] : null;
    var color = cur ? cur.color : CAT_COLORS[0];

    var wrap = h("div");
    wrap.appendChild(h("h2", "", cur ? "Edit category" : "New category"));
    wrap.appendChild(h("label", "", "Name"));
    var inp = h("input", "capture");
    inp.type = "text";
    inp.maxLength = 20;
    inp.placeholder = "e.g. Reading";
    inp.value = cur ? cur.name : "";
    wrap.appendChild(inp);

    wrap.appendChild(h("label", "", "Color"));
    var pal = h("div", "cat-pal");
    CAT_COLORS.forEach(function (hex) {
      var s = h("button", "cat-sw" + (hex === color ? " on" : ""));
      s.type = "button";
      s.style.background = hex;
      s.setAttribute("aria-label", "Color " + hex);
      s.addEventListener("click", function () {
        color = hex;
        pal.querySelectorAll(".cat-sw").forEach(function (x) { x.classList.toggle("on", x === s); });
      });
      pal.appendChild(s);
    });
    wrap.appendChild(pal);

    var msg = h("p", "msg", "");
    wrap.appendChild(msg);

    function doSave() {
      var name = inp.value.trim();
      if (!name) { msg.textContent = "Give it a name 🌱"; inp.focus(); return; }
      var dupe = cats.some(function (c) {
        return (!cur || c.id !== cur.id) && c.name.toLowerCase() === name.toLowerCase();
      });
      if (dupe) { msg.textContent = "That name is already used."; inp.focus(); return; }
      if (cur) {
        cur.name = name;
        cur.color = color;
      } else {
        var nc = { id: "c" + Date.now(), name: name, color: color, custom: true };
        cats.push(nc);
        chosenCat = nc.id;
      }
      setCats(cats);
      renderAll();
      back();
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") doSave(); });

    var row = h("div", "row");
    row.appendChild(btn("btn-main", "Save", doSave));
    row.appendChild(btn("btn-main btn-soft", "Cancel", back));
    wrap.appendChild(row);

    if (cur && cur.custom) {
      wrap.appendChild(btn("linkbtn cat-del", "Delete this category", function () { openDelete(cur, back); }));
    }
    show(wrap);
    if (!cur) inp.focus();
  }

  // ===== Hapus kategori (tugasnya dipindah, tidak pernah error) =====
  function openDelete(cur, back) {
    var cats = getCats().filter(function (c) { return c.id !== cur.id; });
    var n = countFor(cur.id);
    var target = "other";

    var wrap = h("div");
    wrap.appendChild(h("h2", "", "Delete \u201C" + cur.name + "\u201D?"));

    if (n > 0) {
      wrap.appendChild(h("p", "subtitle", n + (n === 1 ? " task uses" : " tasks use") + " this category. Move them to:"));
      var box = h("div", "chips cat-chips");
      var draw = function () {
        box.innerHTML = "";
        cats.forEach(function (c) {
          box.appendChild(chip(c, c.id === target, function () { target = c.id; draw(); }));
        });
      };
      draw();
      wrap.appendChild(box);
    } else {
      wrap.appendChild(h("p", "subtitle", "No tasks use this category."));
    }

    var row = h("div", "row");
    row.appendChild(btn("btn-main", "Delete", function () {
      if (n > 0) {
        var all = getTasks();
        all.forEach(function (t) { if (catOf(t).id === cur.id) t.cat = target; });
        setTasks(all);
      }
      setCats(getCats().filter(function (c) { return c.id !== cur.id; }));
      if (chosenCat === cur.id) chosenCat = "other";
      renderAll();
      back();
    }));
    row.appendChild(btn("btn-main btn-soft", "Cancel", function () { openEditor(cur.id, back); }));
    wrap.appendChild(row);
    show(wrap);
  }

  var mb = document.getElementById("cat-manage");
  if (mb) mb.addEventListener("click", openManager);
})();
