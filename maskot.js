(function () {
  "use strict";

  function $(s) { return document.querySelector(s); }

  var NAME_KEY = "bloom_name";
  var ASKED_KEY = "bloom_name_asked";

  function getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function getName() { return getItem(NAME_KEY) || ""; }

  var MSG = {
    idle: "Ready for a good day? Add one small task.",
    sleepy: "Let's start small! One step is enough.",
    happy: "You're doing great! Keep going ♡",
    party: "All done for today! Time to rest 🌿"
  };
  var CHEERS = ["Hehe, hi! 👋", "You've got this!", "Small steps count 🌱", "I'm proud of you ♡", "Water break? 💧"];

  // ===== CSS: TEMPEL CSS LAMA DI SINI (tidak berubah) =====
  var style = document.createElement("style");
  style.textContent = `/* ...CSS lama... */`;
  document.head.appendChild(style);

  // ===== SVG: TEMPEL STAR + SVG LAMA DI SINI (tidak berubah) =====
  var STAR = "M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2Z";
  var SVG = `<svg class="mc mc-idle" ...>...</svg>`;

  var cheering = false;

  // ===== Pasang maskot (aman dipanggil berulang) =====
  function mount() {
    var hero = $(".hero");
    if (!hero) return false;
    if (hero.querySelector(".mc-wrap")) return false; // sudah ada

    var wrap = document.createElement("div");
    wrap.className = "mc-wrap";
    wrap.innerHTML = SVG;

    var old = hero.querySelector(".hero-art");
    if (old) old.replaceWith(wrap);
    else hero.prepend(wrap); // cadangan kalau .hero-art tidak ada

    return true; // true = baru dipasang
  }

  // ===== Perbarui ekspresi =====
  function update() {
    var svg = $(".mc-wrap svg");
    if (!svg) return;

    var total = 0, done = 0;
    if (typeof todayLists === "function") {
      try {
        var l = todayLists();
        done = l.done.length;
        total = l.open.length + l.done.length;
      } catch (e) {
        console.error("BLOOM: gagal membaca daftar tugas", e);
      }
    }

    var mood = total === 0 ? "idle" : done === 0 ? "sleepy" : done < total ? "happy" : "party";
    svg.classList.remove("mc-idle", "mc-sleepy", "mc-happy", "mc-party");
    svg.classList.add("mc-" + mood);

    var tag = $(".hm-tag");
    if (tag && !cheering) tag.textContent = MSG[mood];

    var hello = $("#hm-hello");
    var name = getName();
    if (hello) hello.textContent = name ? "Hey, " + name + "!" : "Hey, there!";
  }

  function ensure() {
    if (mount()) update();
  }

  // ===== Klik maskot (delegation) =====
  function onMascotClick() {
    var svg = $(".mc-wrap svg");
    if (!svg) return;

    svg.classList.remove("mc-hop");
    void svg.getBoundingClientRect();
    svg.classList.add("mc-hop");
    setTimeout(function () { svg.classList.remove("mc-hop"); }, 650);

    cheering = true;
    var tag = $(".hm-tag");
    if (tag) tag.textContent = CHEERS[Math.floor(Math.random() * CHEERS.length)];
    setTimeout(function () { cheering = false; update(); }, 2500);
  }

  // ===== Form nama =====
  var overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="sheet">
      <h2>What should I call you?</h2>
      <p class="subtitle" style="margin:4px 0 0">A first name or nickname. It stays on your phone.</p>
      <label>Your name</label>
      <input id="nm-input" class="capture" type="text" maxlength="16" placeholder="e.g. Lukman" autocomplete="off">
      <div class="row">
        <button class="btn-main" id="nm-save">Save</button>
        <button class="btn-main btn-soft" id="nm-skip">Later</button>
      </div>
    </div>`;

  function init() {
    document.body.appendChild(overlay);

    var nameInput = $("#nm-input");

    function openName() {
      nameInput.value = getName();
      overlay.hidden = false;
      nameInput.focus();
    }
    function closeName() {
      setItem(ASKED_KEY, "1");
      overlay.hidden = true;
    }
    function saveName() {
      setItem(NAME_KEY, nameInput.value.trim().slice(0, 16));
      closeName();
      update();
    }

    $("#nm-save").addEventListener("click", saveName);
    $("#nm-skip").addEventListener("click", closeName);
    nameInput.addEventListener("keydown", function (e) { if (e.key === "Enter") saveName(); });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closeName(); });

    // delegation: tetap jalan walau hero dirender ulang
    document.addEventListener("click", function (e) {
      if (e.target.closest(".mc-wrap")) onMascotClick();
      else if (e.target.closest("#hm-hello")) openName();
    });

    // sambungkan ke renderHome (kalau bisa ditimpa)
    if (typeof renderHome === "function") {
      var original = renderHome;
      try {
        renderHome = function () {
          original.apply(this, arguments);
          ensure();
          update();
        };
      } catch (e) {
        console.warn("BLOOM: renderHome tidak bisa ditimpa, pakai observer saja", e);
      }
    }

    // jaring pengaman: kalau hero dirender ulang dengan cara lain
    new MutationObserver(ensure).observe(document.body, { childList: true, subtree: true });

    var ver = $("#ver");
    if (ver) ver.textContent = "Bloom v14 ✓";

    ensure();
    update();

    if (!getName() && !getItem(ASKED_KEY)) setTimeout(openName, 600);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
