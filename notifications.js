/* Bloom notification foundation — shared by all modules. */
(function () {
  "use strict";
  var ICON = "./bloom-app-icon-192.png";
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
})();
