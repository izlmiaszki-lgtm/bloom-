/* Bloom notification foundation + My Plan reminders. */
(function () {
  "use strict";
  var ICON = "./bloom-app-icon-192.png";
  var SENT_KEY = "bloom_plan_reminders_sent";
  var CATCHUP_MS = 3 * 60 * 60 * 1000; // reminder yang terlewat masih dikirim sampai 3 jam setelah waktunya
  var CHECK_MS = 15 * 1000;
  var SW_WAIT_MS = 2500;
  var nextTimer = null;
  var inflight = {};

  function supported() { return typeof window !== "undefined" && "Notification" in window; }
  function permission() { return supported() ? Notification.permission : "unsupported"; }
  function requestPermission() {
    if (!supported()) return Promise.resolve("unsupported");
    if (Notification.permission === "granted" || Notification.permission === "denied") return Promise.resolve(Notification.permission);
    return Notification.requestPermission();
  }
  function swRegistration() {
    if (!navigator.serviceWorker) return Promise.resolve(null);
    // serviceWorker.ready bisa menggantung selamanya kalau SW belum/tidak terdaftar,
    // jadi dibatasi waktu supaya notifikasi tidak pernah "hilang diam-diam".
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, SW_WAIT_MS); });
    var ready = navigator.serviceWorker.getRegistration().then(function (reg) {
      return reg || navigator.serviceWorker.ready;
    }).catch(function () { return null; });
    return Promise.race([ready, timeout]);
  }
  function show(title, body, options) {
    options = options || {};
    if (!supported() || Notification.permission !== "granted") return Promise.resolve(false);
    var opts = { body: body || "", icon: ICON, badge: ICON, tag: options.tag || undefined, data: options.data || { url: "./" }, renotify: !!options.renotify };
    return swRegistration().then(function (reg) {
      if (reg && reg.showNotification) {
        return reg.showNotification(title || "Bloom", opts).then(function () { return true; });
      }
      throw new Error("no service worker");
    }).catch(function () {
      try { new Notification(title || "Bloom", opts); return true; } catch (e) { return false; }
    });
  }
  window.BloomNotify = { supported: supported, permission: permission, requestPermission: requestPermission, show: show };

  function localDate(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function readSent() {
    try { return JSON.parse(localStorage.getItem(SENT_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveSent(value) {
    try { localStorage.setItem(SENT_KEY, JSON.stringify(value)); } catch (e) {}
  }
  function ensureReminderControl() {
    var button = document.getElementById("plan-reminder-enable");
    if (!button || button.dataset.bound === "1") return;
    button.dataset.bound = "1";
    button.addEventListener("click", function () {
      // Always recover the button, even if the browser throws synchronously
      // while opening the notification permission prompt.
      button.disabled = true;
      var detail = document.getElementById("plan-reminder-status");
      if (!window.isSecureContext) {
        if (detail) detail.textContent = "Notifications require a secure HTTPS connection. Open Bloom from its GitHub Pages address.";
        button.disabled = false;
        return;
      }
      Promise.resolve().then(function () {
        return requestPermission();
      }).then(function (p) {
        updateReminderControl();
        if (p === "granted") {
          show("Bloom reminders enabled", "You'll be reminded about tasks that have a scheduled time.", { tag: "bloom-reminders-enabled" });
          checkPlanReminders();
        } else if (p === "denied") {
          if (detail) detail.textContent = "Notifications are blocked. Allow them in Android app/site settings, then reopen Bloom.";
        } else if (p === "unsupported") {
          if (detail) detail.textContent = "This browser does not support web notifications. Try opening Bloom in Chrome.";
        } else {
          if (detail) detail.textContent = "Permission was not granted. Check the browser notification prompt or site settings.";
        }
      }).catch(function (err) {
        if (detail) detail.textContent = "Could not enable notifications: " + (err && err.message ? err.message : "browser error") + ". Check Android/browser notification settings.";
        button.disabled = false;
      }).then(function () {
        // updateReminderControl may intentionally disable the button for
        // granted/denied states; otherwise keep it usable for another try.
        if (permission() !== "granted" && permission() !== "denied" && button.isConnected) button.disabled = false;
      });
    });
  }
  function updateReminderControl() {
    var button = document.getElementById("plan-reminder-enable");
    var detail = document.getElementById("plan-reminder-status");
    if (!button || !detail) return;
    var p = permission();
    if (p === "granted") { button.textContent = "Enabled"; button.disabled = true; detail.textContent = "Reminders are enabled for tasks with a time."; }
    else if (p === "denied") { button.textContent = "Blocked"; button.disabled = true; detail.textContent = "Notifications are blocked in browser settings."; }
    else if (p === "unsupported") { button.textContent = "Unavailable"; button.disabled = true; detail.textContent = "This browser does not support notifications."; }
    else { button.textContent = "Enable"; button.disabled = false; detail.textContent = "Allow notifications for tasks with a scheduled time."; }
  }
  function checkPlanReminders() {
    if (!supported() || Notification.permission !== "granted") return;
    if (typeof getTasks !== "function" || typeof occursOn !== "function" || typeof isDone !== "function") return;
    var now = new Date();
    var today = localDate(now);
    var tasks;
    try { tasks = getTasks(); } catch (e) { return; }
    if (!Array.isArray(tasks)) return;
    var sent = readSent();
    var nextDue = null; // waktu (ms) tugas berikutnya yang belum jatuh tempo, untuk timer presisi
    tasks.forEach(function (task) {
      if (!task || !task.id || !task.time || isDone(task, today) || !occursOn(task, today)) return;
      var parts = String(task.time).split(":");
      if (parts.length < 2) return;
      var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(parts[0]), Number(parts[1]), 0, 0);
      var age = now.getTime() - due.getTime();
      var key = String(task.id) + "@" + today;
      if (sent[key] || inflight[key]) return;
      if (age < 0) { if (nextDue === null || due.getTime() < nextDue) nextDue = due.getTime(); return; }
      if (age > CATCHUP_MS) return;
      // Tandai terkirim HANYA setelah notifikasi benar-benar tampil, supaya yang gagal dicoba lagi.
      inflight[key] = true; // cegah pengiriman dobel selagi notifikasi sedang ditampilkan
      var late = age > 60 * 1000;
      var body = (task.text || "A task is due now.") + (late ? " (scheduled " + task.time + ")" : "");
      show("Bloom · Task reminder", body, { tag: "bloom-task-" + key, data: { url: "./" } }).then(function (ok) {
        delete inflight[key];
        var fresh = readSent();
        if (ok) fresh[key] = Date.now(); else delete fresh[key];
        var cutoff = Date.now() - 45 * 24 * 60 * 60 * 1000;
        Object.keys(fresh).forEach(function (k) { if (Number(fresh[k]) > 0 && Number(fresh[k]) < cutoff) delete fresh[k]; });
        saveSent(fresh);
      });
    });
    scheduleNext(nextDue, now.getTime());
  }
  // Timer tepat waktu ke tugas berikutnya (selain interval 15 detik), karena interval
  // sering ditunda browser saat tab/app di latar belakang.
  function scheduleNext(dueMs, nowMs) {
    if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
    if (dueMs === null) return;
    var delay = Math.max(0, dueMs - nowMs) + 500;
    if (delay > 2147483000) return;
    nextTimer = setTimeout(checkPlanReminders, delay);
  }
  function start() {
    ensureReminderControl();
    updateReminderControl();
    checkPlanReminders();
    window.setInterval(checkPlanReminders, CHECK_MS);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) { updateReminderControl(); checkPlanReminders(); } });
    window.addEventListener("focus", checkPlanReminders);
    window.addEventListener("pageshow", checkPlanReminders);
    window.addEventListener("online", checkPlanReminders);
    // Cek ulang kalau tugas diubah/ditambah (localStorage berubah di tab lain).
    window.addEventListener("storage", function (e) { if (!e.key || e.key === "bloom_tasks") checkPlanReminders(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
