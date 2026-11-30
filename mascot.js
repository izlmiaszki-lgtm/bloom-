/* Bloom mascot v16 - ditulis ulang, lebih sederhana */
(function () {
  "use strict";

  console.log("BLOOM mascot.js v16 dimuat");

  var VERSION = "Bloom v16 ✓";
  var NAME_KEY = "bloom_name";
  var ASKED_KEY = "bloom_name_asked";

  function q(s) { return document.querySelector(s); }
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

  // ===== CSS =====
  var css = `
    .mc-wrap { width: 88px; height: 88px; flex: none; cursor: pointer; }
    .mc { width: 100%; height: 100%; overflow: visible; }
    .hm-hello { overflow: hidden; text-overflow: ellipsis; cursor: pointer; }

    .mc .shadow { fill: var(--ink, #4A3550); opacity: .15; }
    .mc .body, .mc .arm, .mc .foot { fill: var(--mint, #B9E6CC); stroke: var(--ink, #4A3550); stroke-width: 3; }
    .mc .leaf { fill: #7BC89C; stroke: var(--ink, #4A3550); stroke-width: 3; stroke-linejoin: round; }
    .mc .stem { stroke: var(--ink, #4A3550); stroke-width: 3.5; stroke-linecap: round; fill: none; }
    .mc .eye { fill: var(--ink, #4A3550); }
    .mc .line { stroke: var(--ink, #4A3550); stroke-width: 2.8; fill: none; stroke-linecap: round; }
    .mc .mouth-open { fill: #F8777D; stroke: var(--ink, #4A3550); stroke-width: 2.8; stroke-linejoin: round; }
    .mc .mouth-small { fill: var(--ink, #4A3550); }
    .mc .blush { fill: #FF9AA8; opacity: .85; }
    .mc .star { fill: var(--yellow, #FFE08A); stroke: var(--ink, #4A3550); stroke-width: 1.5; stroke-linejoin: round; }
    .mc .zz { font-family: "Fredoka", sans-serif; font-weight: 700; font-size: 14px; fill: var(--text-2, #7C6C8A); }

    /* default: semua ekspresi khusus disembunyikan */
    .mc .e-sleep, .mc .e-joy, .mc .mouth-small, .mc .mouth-open, .mc .zzs, .mc .stars { display: none; }

    .mc-sleepy .e-open, .mc-party .e-open, .mc-sleepy .mouth-smile, .mc-party .mouth-smile { display: none; }
    .mc-sleepy .e-sleep, .mc-sleepy .mouth-small, .mc-sleepy .zzs { display: inline; }
    .mc-party .e-joy, .mc-party .mouth-open, .mc-party .stars { display: inline; }

    .mc .all { animation: mc-bob 2.6s ease-in-out infinite; }
    .mc-sleepy .all { animation-duration: 4.5s; }
    .mc-party .all { animation: mc-jump .9s ease-in-out infinite; }
    .mc-hop .hopper { animation: mc-jump .6s ease-out 1; }

    .mc .leaves { transform-box: fill-box; transform-origin: 50% 100%; animation: mc-sway 3s ease-in-out infinite; }
    .mc .e-open { transform-box: fill-box; transform-origin: center; animation: mc-blink 4s infinite; }
    .mc .arm { transform-box: fill-box; transform-origin: 50% 0; }
    .mc .arm-l { transform: rotate(6deg); }
    .mc .arm-r { transform: rotate(-6deg); }
    .mc-idle .arm-r, .mc-happy .arm-r { animation: mc-wave 1.6s ease-in-out infinite; }
    .mc-party .arm-r { animation: mc-cheer-r .5s ease-in-out infinite; }
    .mc-party .arm-l { animation: mc-cheer-l .5s ease-in-out infinite; }
    .mc .star { transform-box: fill-box; transform-origin: center; animation: mc-tw 1s ease-in-out infinite; }
    .mc .zz { animation: mc-zz 2.4s ease-in-out infinite; }

    @keyframes mc-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    @keyframes mc-jump { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-12px); } }
    @keyframes mc-sway { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
    @keyframes mc-blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    @keyframes mc-wave { 0%, 100% { transform: rotate(-110deg); } 50% { transform: rotate(-140deg); } }
    @keyframes mc-cheer-r { 0%, 100% { transform: rotate(-160deg); } 50% { transform: rotate(-175deg); } }
    @keyframes mc-cheer-l { 0%, 100% { transform: rotate(160deg); } 50% { transform: rotate(175deg); } }
    @keyframes mc-tw { 0%, 100% { opacity: .2; transform: scale(.6); } 50% { opacity: 1; transform: scale(1); } }
    @keyframes mc-zz { 0% { opacity: 0; transform: translate(0, 0); } 30% { opacity: 1; } 100% { opacity: 0; transform: translate(8px, -14px); } }

    /* Welcome overlay: memakai SVG maskot Bloom yang sama, tanpa mengganti desain */
    .mc-welcome-screen {
      position: fixed; inset: 0; z-index: 9998; display: flex;
      flex-direction: column; align-items: center; justify-content: center;
      gap: 12px; background: var(--bg, #FFF9FC);
      opacity: 1; transition: opacity .35s ease;
      pointer-events: none;
    }
    .mc-welcome-screen.is-leaving { opacity: 0; }
    .mc-welcome-screen .mc-wrap { width: 132px; height: 132px; cursor: default; }
    .mc-welcome-screen .mc { animation: mc-welcome-pop .55s cubic-bezier(.2,.8,.2,1) both; }
    .mc-welcome-screen .mc-idle .arm-r { animation: mc-welcome-wave .42s ease-in-out infinite alternate; }
    .mc-welcome-text { color: var(--text, #4A3550); font-weight: 700; font-size: 1.05rem; }
    @keyframes mc-welcome-pop { from { opacity: 0; transform: translateY(16px) scale(.82); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes mc-welcome-wave { from { transform: rotate(-105deg); } to { transform: rotate(-150deg); } }
    @media (prefers-reduced-motion: reduce) {
      .mc * { animation: none !important; }
      .mc-welcome-screen { transition: none; }
    }
  `;
  var styleEl = document.createElement("style");
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ===== SVG =====
  var STAR = "M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2Z";
  var SVG = `
    <svg class="mc mc-idle" viewBox="0 0 120 120" aria-hidden="true">
      <ellipse class="shadow" cx="60" cy="112" rx="28" ry="5"/>
      <g class="hopper"><g class="all">
        <ellipse class="arm arm-l" cx="25" cy="80" rx="7" ry="11"/>
        <ellipse class="arm arm-r" cx="95" cy="80" rx="7" ry="11"/>
        <ellipse class="foot" cx="47" cy="106" rx="9" ry="5"/>
        <ellipse class="foot" cx="73" cy="106" rx="9" ry="5"/>
        <ellipse class="body" cx="60" cy="72" rx="34" ry="34"/>
        <g class="leaves">
          <path class="leaf" d="M60 30 C52 16 38 18 36 24 C44 34 54 33 60 30Z"/>
          <path class="leaf" d="M60 30 C68 12 86 12 88 20 C80 34 68 34 60 30Z"/>
        </g>
        <path class="stem" d="M60 40 V30"/>
        <g class="e-open">
          <ellipse class="eye" cx="49" cy="68" rx="3.6" ry="4.6"/>
          <ellipse class="eye" cx="71" cy="68" rx="3.6" ry="4.6"/>
        </g>
        <g class="e-sleep">
          <path class="line" d="M44 68 Q49 72 54 68"/>
          <path class="line" d="M66 68 Q71 72 76 68"/>
        </g>
        <g class="e-joy">
          <path class="line" d="M44 70 Q49 62 54 70"/>
          <path class="line" d="M66 70 Q71 62 76 70"/>
        </g>
        <circle class="blush" cx="41" cy="77" r="5"/>
        <circle class="blush" cx="79" cy="77" r="5"/>
        <path class="line mouth-smile" d="M54 76 Q60 83 66 76"/>
        <ellipse class="mouth-small" cx="60" cy="78" rx="2.5" ry="3"/>
        <path class="mouth-open" d="M52 75 Q60 90 68 75Z"/>
        <g class="zzs">
          <g transform="translate(86,42)"><text class="zz">z</text></g>
          <g transform="translate(96,32)"><text class="zz">z</text></g>
        </g>
      </g></g>
      <g class="stars">
        <g transform="translate(14,40)"><path class="star" d="${STAR}"/></g>
        <g transform="translate(106,34)"><path class="star" d="${STAR}"/></g>
        <g transform="translate(100,70)"><path class="star" d="${STAR}"/></g>
      </g>
    </svg>
  `;

  var cheering = false;
  var currentMood = "idle";

  // ===== Pasang maskot =====
  function mount() {
    var hero = q(".hero");
    if (!hero || hero.querySelector(".mc-wrap")) return false;

    var wrap = document.createElement("div");
    wrap.className = "mc-wrap";
    wrap.innerHTML = SVG;

    var old = hero.querySelector(".hero-art");
    if (old) old.replaceWith(wrap);
    else hero.appendChild(wrap);
    return true;
  }

  // ===== Ekspresi, pesan, sapaan =====
  function update() {
    var svg = q(".mc-wrap svg");
    if (!svg) return;

    var total = 0, done = 0;
    if (typeof window.todayLists === "function") {
      try {
        var L = window.todayLists();
        done = L.done.length;
        total = L.open.length + L.done.length;
      } catch (e) { console.error("BLOOM: todayLists gagal", e); }
    }

    currentMood = total === 0 ? "idle" : done === 0 ? "sleepy" : done < total ? "happy" : "party";

    ["mc-idle", "mc-sleepy", "mc-happy", "mc-party"].forEach(function (c) { svg.classList.remove(c); });
    svg.classList.add("mc-" + currentMood);

    var tag = q(".hm-tag");
    if (tag && !cheering) tag.textContent = MSG[currentMood];

    var hello = q("#hm-hello");
    var name = getName();
    if (hello) hello.textContent = name ? "Hey, " + name + "!" : "Hey, there!";
  }

  // ===== Klik maskot =====
  function cheer() {
    var svg = q(".mc-wrap svg");
    if (!svg) return;
    svg.classList.remove("mc-hop");
    void svg.getBoundingClientRect();
    svg.classList.add("mc-hop");
    setTimeout(function () { svg.classList.remove("mc-hop"); }, 650);

    cheering = true;
    var tag = q(".hm-tag");
    if (tag) tag.textContent = CHEERS[Math.floor(Math.random() * CHEERS.length)];
    setTimeout(function () { cheering = false; update(); }, 2500);
  }

  // ===== Form nama =====
  var overlay = null;
  function buildOverlay() {
    overlay = document.createElement("div");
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
    document.body.appendChild(overlay);

    var input = overlay.querySelector("#nm-input");
    function close() { setItem(ASKED_KEY, "1"); overlay.hidden = true; }
    function save() { setItem(NAME_KEY, input.value.trim().slice(0, 16)); close(); update(); }

    overlay.querySelector("#nm-save").addEventListener("click", save);
    overlay.querySelector("#nm-skip").addEventListener("click", close);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") save(); });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
  }

  function openName() {
    if (!overlay) buildOverlay();
    var input = overlay.querySelector("#nm-input");
    input.value = getName();
    overlay.hidden = false;
    input.focus();
  }

  // ===== Sapaan saat aplikasi dibuka (menggunakan SVG maskot asli di atas) =====
  function showWelcome() {
    if (!document.body || document.querySelector(".mc-welcome-screen")) return;
    var screen = document.createElement("div");
    screen.className = "mc-welcome-screen";
    screen.setAttribute("aria-label", "Bloom menyapa");
    screen.innerHTML = '<div class="mc-wrap">' + SVG + '</div><div class="mc-welcome-text">Hi! Welcome back ♡</div>';
    document.body.appendChild(screen);
    window.setTimeout(function () {
      screen.classList.add("is-leaving");
      window.setTimeout(function () { if (screen.parentNode) screen.parentNode.removeChild(screen); }, 400);
    }, 1750);
  }

  // ===== Mulai =====
  function init() {
    showWelcome();
    // klik lewat delegation, jadi tetap jalan kalau elemen diganti
    document.addEventListener("click", function (e) {
      if (e.target.closest(".mc-wrap")) cheer();
      else if (e.target.closest("#hm-hello")) openName();
    });

    // sambungkan ke renderHome milik app.js
    if (typeof window.renderHome === "function") {
      var original = window.renderHome;
      window.renderHome = function () {
        var r = original.apply(this, arguments);
        mount();
        update();
        return r;
      };
    } else {
      console.warn("BLOOM: renderHome tidak ditemukan, ekspresi tidak ikut berubah");
    }

    // jaring pengaman kalau .hero dirender ulang oleh script lain
    var home = q("#page-home");
    if (home) {
      new MutationObserver(function () { if (mount()) update(); })
        .observe(home, { childList: true, subtree: true });
    }

    var ok = mount();
    console.log(ok ? "BLOOM: maskot terpasang" : "BLOOM: maskot TIDAK terpasang (cek .hero dan .hero-art)");
    update();

    var ver = q("#ver");
    if (ver) ver.textContent = VERSION;

    if (!getName() && !getItem(ASKED_KEY)) setTimeout(openName, 600);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.addEventListener("load", function () {
    var ver = q("#ver");
    if (ver) ver.textContent = VERSION;
  });
})();
