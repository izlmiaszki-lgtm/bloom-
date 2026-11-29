
(function () {
  "use strict";

  // ===== Helper =====
  function $(selector) {
    return document.querySelector(selector);
  }

  var NAME_KEY = "bloom_name";
  var ASKED_KEY = "bloom_name_asked";

  function getName() {
    try {
      return localStorage.getItem(NAME_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function setItem(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  function getItem(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  // ===== Pastikan elemen halaman tersedia =====
  var hero = $(".hero");

  if (!hero) {
    console.error("BLOOM ERROR: .hero tidak ditemukan");
    return;
  }

  var old = hero.querySelector(".hero-art");

  if (!old) {
    console.error("BLOOM ERROR: .hero-art tidak ditemukan");
    return;
  }

  // ===== Pesan maskot =====
  var MSG = {
    idle: "Ready for a good day? Add one small task.",
    sleepy: "Let's start small! One step is enough.",
    happy: "You're doing great! Keep going ♡",
    party: "All done for today! Time to rest 🌿"
  };

  var CHEERS = [
    "Hehe, hi! 👋",
    "You've got this!",
    "Small steps count 🌱",
    "I'm proud of you ♡",
    "Water break? 💧"
  ];

  // ===== CSS =====
  var style = document.createElement("style");

  style.textContent = `
    .mc-wrap {
      width: 88px;
      height: 88px;
      flex: none;
      cursor: pointer;
    }

    .mc {
      width: 100%;
      height: 100%;
      overflow: visible;
    }

    .hm-hello {
      overflow: hidden;
      text-overflow: ellipsis;
      cursor: pointer;
    }

    .mc .mc-shadow {
      fill: var(--ink);
      opacity: .15;
    }

    .mc .mc-body,
    .mc .mc-arm,
    .mc .mc-foot {
      fill: var(--mint);
      stroke: var(--ink);
      stroke-width: 3;
    }

    .mc .mc-leaf path {
      fill: #7BC89C;
      stroke: var(--ink);
      stroke-width: 3;
      stroke-linejoin: round;
    }

    .mc .mc-stem {
      stroke: var(--ink);
      stroke-width: 3.5;
      stroke-linecap: round;
      fill: none;
    }

    .mc .e-open ellipse {
      fill: var(--ink);
    }

    .mc .e-sleep path,
    .mc .e-joy path,
    .mc .m-smile {
      stroke: var(--ink);
      stroke-width: 2.8;
      fill: none;
      stroke-linecap: round;
    }

    .mc .m-open {
      fill: #F8777D;
      stroke: var(--ink);
      stroke-width: 2.8;
      stroke-linejoin: round;
    }

    .mc .m-small {
      fill: var(--ink);
    }

    .mc .blush {
      fill: #FF9AA8;
      opacity: .85;
    }

    .mc .sp {
      fill: var(--yellow);
      stroke: var(--ink);
      stroke-width: 1.5;
      stroke-linejoin: round;
    }

    .mc .zz {
      font-family: "Fredoka", sans-serif;
      font-weight: 700;
      font-size: 14px;
      fill: var(--text-2);
    }

    .mc .e-sleep,
    .mc .e-joy,
    .mc .m-small,
    .mc .m-open,
    .mc .zz-g,
    .mc .sp-g {
      display: none;
    }

    .mc-sleepy .e-open,
    .mc-party .e-open {
      display: none;
    }

    .mc-sleepy .e-sleep,
    .mc-party .e-joy,
    .mc-sleepy .m-small,
    .mc-sleepy .zz-g,
    .mc-party .m-open,
    .mc-party .sp-g {
      display: inline;
    }

    .mc-sleepy .m-smile,
    .mc-party .m-smile {
      display: none;
    }

    .mc .mc-all {
      animation: mc-bob 2.6s ease-in-out infinite;
    }

    .mc-sleepy .mc-all {
      animation-duration: 4.5s;
    }

    .mc-party .mc-all {
      animation: mc-jump .9s ease-in-out infinite;
    }

    .mc-hop .mc-hopper {
      animation: mc-jump .6s ease-out 1;
    }

    .mc .mc-leaf {
      transform-box: fill-box;
      transform-origin: 50% 100%;
      animation: mc-sway 3s ease-in-out infinite;
    }

    .mc .e-open {
      transform-box: fill-box;
      transform-origin: center;
      animation: mc-blink 4s infinite;
    }

    .mc .mc-arm {
      transform-box: fill-box;
      transform-origin: 50% 0;
    }

    .mc .mc-arm-l {
      transform: rotate(6deg);
    }

    .mc .mc-arm-r {
      transform: rotate(-6deg);
    }

    .mc-idle .mc-arm-r,
    .mc-happy .mc-arm-r {
      animation: mc-wave 1.6s ease-in-out infinite;
    }

    .mc-party .mc-arm-r {
      animation: mc-cheer-r .5s ease-in-out infinite;
    }

    .mc-party .mc-arm-l {
      animation: mc-cheer-l .5s ease-in-out infinite;
    }

    .mc .sp {
      transform-box: fill-box;
      transform-origin: center;
      animation: mc-tw 1s ease-in-out infinite;
    }

    .mc .zz {
      animation: mc-zz 2.4s ease-in-out infinite;
    }

    @keyframes mc-bob {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }

    @keyframes mc-jump {
      0%, 100% { transform: translateY(0); }
      40% { transform: translateY(-12px); }
    }

    @keyframes mc-sway {
      0%, 100% { transform: rotate(-6deg); }
      50% { transform: rotate(6deg); }
    }

    @keyframes mc-blink {
      0%, 92%, 100% { transform: scaleY(1); }
      95% { transform: scaleY(.1); }
    }

    @keyframes mc-wave {
      0%, 100% { transform: rotate(-110deg); }
      50% { transform: rotate(-140deg); }
    }

    @keyframes mc-cheer-r {
      0%, 100% { transform: rotate(-160deg); }
      50% { transform: rotate(-175deg); }
    }

    @keyframes mc-cheer-l {
      0%, 100% { transform: rotate(160deg); }
      50% { transform: rotate(175deg); }
    }

    @keyframes mc-tw {
      0%, 100% {
        opacity: .2;
        transform: scale(.6);
      }
      50% {
        opacity: 1;
        transform: scale(1);
      }
    }

    @keyframes mc-zz {
      0% {
        opacity: 0;
        transform: translate(0, 0);
      }
      30% { opacity: 1; }
      100% {
        opacity: 0;
        transform: translate(8px, -14px);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .mc * {
        animation: none !important;
      }
    }
  `;

  document.head.appendChild(style);

  // ===== SVG Maskot =====
  var STAR = "M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2Z";

  var SVG = `
    <svg class="mc mc-idle" viewBox="0 0 120 120" aria-hidden="true">

      <ellipse class="mc-shadow" cx="60" cy="112" rx="28" ry="5"/>

      <g class="mc-hopper">
        <g class="mc-all">

          <ellipse class="mc-arm mc-arm-l" cx="25" cy="80" rx="7" ry="11"/>
          <ellipse class="mc-arm mc-arm-r" cx="95" cy="80" rx="7" ry="11"/>

          <ellipse class="mc-foot" cx="47" cy="106" rx="9" ry="5"/>
          <ellipse class="mc-foot" cx="73" cy="106" rx="9" ry="5"/>

          <ellipse class="mc-body" cx="60" cy="72" rx="34" ry="34"/>

          <g class="mc-leaf">
            <path d="M60 30 C52 16 38 18 36 24 C44 34 54 33 60 30Z"/>
            <path d="M60 30 C68 12 86 12 88 20 C80 34 68 34 60 30Z"/>
          </g>

          <path class="mc-stem" d="M60 40 V30"/>

          <g class="e-open">
            <ellipse cx="49" cy="68" rx="3.6" ry="4.6"/>
            <ellipse cx="71" cy="68" rx="3.6" ry="4.6"/>
          </g>

          <g class="e-sleep">
            <path d="M44 68 Q49 72 54 68"/>
            <path d="M66 68 Q71 72 76 68"/>
          </g>

          <g class="e-joy">
            <path d="M44 70 Q49 62 54 70"/>
            <path d="M66 70 Q71 62 76 70"/>
          </g>

          <circle class="blush" cx="41" cy="77" r="5"/>
          <circle class="blush" cx="79" cy="77" r="5"/>

          <path class="m-smile" d="M54 76 Q60 83 66 76"/>

          <ellipse class="m-small" cx="60" cy="78" rx="2.5" ry="3"/>

          <path class="m-open" d="M52 75 Q60 90 68 75Z"/>

          <g class="zz-g">
            <g transform="translate(86,42)">
              <text class="zz">z</text>
            </g>
            <g transform="translate(96,32)">
              <text class="zz">z</text>
            </g>
          </g>

        </g>
      </g>

      <g class="sp-g">
        <g transform="translate(14,40)">
          <path class="sp" d="${STAR}"/>
        </g>
        <g transform="translate(106,34)">
          <path class="sp" d="${STAR}"/>
        </g>
        <g transform="translate(100,70)">
          <path class="sp" d="${STAR}"/>
        </g>
      </g>

    </svg>
  `;

  // ===== Pasang maskot dan ganti bunga lama =====
  var wrap = document.createElement("div");
  wrap.className = "mc-wrap";
  wrap.innerHTML = SVG;

  old.replaceWith(wrap);

  var svg = wrap.querySelector("svg");
  var tag = $(".hm-tag");
  var hello = $("#hm-hello");
  var cheering = false;

  console.log("BLOOM: maskot berhasil dipasang");

  // ===== Perbarui ekspresi =====
  function update() {
    var total = 0;
    var done = 0;

    if (typeof todayLists === "function") {
      try {
        var lists = todayLists();
        done = lists.done.length;
        total = lists.open.length + lists.done.length;
      } catch (e) {
        console.error("BLOOM: gagal membaca daftar tugas", e);
      }
    }

    var mood =
      total === 0 ? "idle" :
      done === 0 ? "sleepy" :
      done < total ? "happy" : "party";

    svg.classList.remove(
      "mc-idle",
      "mc-sleepy",
      "mc-happy",
      "mc-party"
    );

    svg.classList.add("mc-" + mood);

    if (tag && !cheering) {
      tag.textContent = MSG[mood];
    }

    var name = getName();

    if (hello) {
      hello.textContent = name
        ? "Hey, " + name + "!"
        : "Hey, there!";
    }
  }

  // ===== Klik maskot =====
  wrap.addEventListener("click", function () {
    svg.classList.remove("mc-hop");
    void svg.getBoundingClientRect();
    svg.classList.add("mc-hop");

    setTimeout(function () {
      svg.classList.remove("mc-hop");
    }, 650);

    cheering = true;

    if (tag) {
      tag.textContent =
        CHEERS[Math.floor(Math.random() * CHEERS.length)];
    }

    setTimeout(function () {
      cheering = false;
      update();
    }, 2500);
  });

  // ===== Form nama =====
  var overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.hidden = true;

  overlay.innerHTML = `
    <div class="sheet">
      <h2>What should I call you?</h2>
      <p class="subtitle" style="margin:4px 0 0">
        A first name or nickname. It stays on your phone.
      </p>

      <label>Your name</label>

      <input
        id="nm-input"
        class="capture"
        type="text"
        maxlength="16"
        placeholder="e.g. Lukman"
        autocomplete="off"
      >

      <div class="row">
        <button class="btn-main" id="nm-save">Save</button>
        <button class="btn-main btn-soft" id="nm-skip">Later</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  var nameInput = $("#nm-input");
  var saveButton = $("#nm-save");
  var skipButton = $("#nm-skip");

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

  saveButton.addEventListener("click", saveName);
  skipButton.addEventListener("click", closeName);

  nameInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      saveName();
    }
  });

  overlay.addEventListener("click", function (event) {
    if (event.target === overlay) {
      closeName();
    }
  });

  if (hello) {
    hello.addEventListener("click", openName);
  }

  // ===== Hubungkan dengan renderHome =====
  if (typeof renderHome === "function") {
    var originalRenderHome = renderHome;

    renderHome = function () {
      originalRenderHome();
      update();
    };
  }

  // ===== Versi =====
  function setVersion() {
    var version = $("#ver");

    if (version) {
      version.textContent = "Bloom v14 ✓";
    }
  }

  setVersion();

  window.addEventListener("load", setVersion);

  // ===== Jalankan =====
  update();

  if (!getName() && !getItem(ASKED_KEY)) {
    setTimeout(openName, 600);
  }

})();
