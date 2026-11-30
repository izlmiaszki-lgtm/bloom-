/* Bloom notification foundation + My Plan reminders. */
(function () {
  "use strict";
  var ICON = "./bloom-app-icon-192.png";
  var SENT_KEY = "bloom_plan_reminders_sent";
  var GRACE_MS = 2 * 60 * 1000;
  var CHECK_MS = 15 * 1000;

  function supported() { return typeof window !== "undefined" && "Notification" in window; }
  function permission() { return supported() ? Notification.permission : "unsupported"; }
  function requestPermission() {
    if (!supported()) return Promise.resolve("unsupported");
    if (Notification.permission === "granted" || Notification.permission === "denied") return Promise.resolve(Notification.permission);
    return Notification.requestPermission();
  }
  function show(title, body, options) {
    options = options || {};
    if (!supported() || Notification.permission !== "granted") return Promise.resolve(false);
    var opts = { body: body || "", icon: ICON, badge: ICON, tag: options.tag || undefined, data: options.data || { url: "./" }, renotify: !!options.renotify };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      return navigator.serviceWorker.ready.then(function (reg) {
        if (!reg || !reg.showNotification) throw new Error("Service worker notifications unavailable");
        return reg.showNotification(title || "Bloom", opts).then(function () { return true; });
      }).catch(function () {
        try { new Notification(title || "Bloom", opts); return true; } catch (e) { return false; }
      });
    }
    try { new Notification(title || "Bloom", opts); return Promise.resolve(true); }
    catch (e) { return Promise.resolve(false); }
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
    var page = document.getElementById("page-plan");
    if (!page || document.getElementById("plan-reminder-control")) return;
    var subtitle = page.querySelector(".subtitle");
    if (!subtitle) return;
    var wrap = document.createElement("div");
    wrap.id = "plan-reminder-control";
    wrap.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 14px;padding:11px 13px;border:1px solid var(--line,#e8e2f0);border-radius:14px;background:var(--card,#fff)";
    var copy = document.createElement("div");
    copy.style.cssText = "min-width:0;font-size:.78rem;line-height:1.4";
    var heading = document.createElement("strong"); heading.textContent = "Task reminders";
    var detail = document.createElement("div"); detail.id = "plan-reminder-status"; detail.className = "small";
    detail.textContent = "Get notified when a scheduled task is due.";
    copy.appendChild(heading); copy.appendChild(detail);
    var button = document.createElement("button"); button.type = "button"; button.className = "linkbtn"; button.id = "plan-reminder-enable"; button.textContent = "Enable";
    button.addEventListener("click", function () {
      button.disabled = true;
      requestPermission().then(function (p) {
        updateReminderControl();
        if (p === "granted") show("Bloom reminders enabled", "You'll be reminded about tasks that have a scheduled time.", { tag: "bloom-reminders-enabled" });
      }).finally(function () { button.disabled = false; });
    });
    wrap.appendChild(copy); wrap.appendChild(button); subtitle.insertAdjacentElement("afterend", wrap);
    updateReminderControl();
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
    var changed = false;
    tasks.forEach(function (task) {
      if (!task || !task.id || !task.time || isDone(task, today) || !occursOn(task, today)) return;
      var parts = String(task.time).split(":");
      if (parts.length < 2) return;
      var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(parts[0]), Number(parts[1]), 0, 0);
      var age = now.getTime() - due.getTime();
      if (age < 0 || age > GRACE_MS) return;
      var key = String(task.id) + "@" + today;
      if (sent[key]) return;
      sent[key] = now.getTime(); changed = true;
      show("Bloom · Task reminder", task.text || "A task is due now.", { tag: "bloom-task-" + key, data: { url: "./" } });
    });
    if (changed) {
      var cutoff = now.getTime() - 45 * 24 * 60 * 60 * 1000;
      Object.keys(sent).forEach(function (key) { if (Number(sent[key]) < cutoff) delete sent[key]; });
      saveSent(sent);
    }
  }
  function start() {
    ensureReminderControl();
    updateReminderControl();
    checkPlanReminders();
    window.setInterval(checkPlanReminders, CHECK_MS);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) { updateReminderControl(); checkPlanReminders(); } });
    window.addEventListener("focus", checkPlanReminders);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
