const CACHE = "bloom-v36";
const FILES = ["./", "index.html", "style.css", "app.js", "categories.js", "notes.js", "memory.js", "film.js", "money.js", "books.js", "study.js", "myself.js", "backup.js", "goals.js", "mascot.js", "notifications.js", "firebase-auth.js", "manifest.json", "bloom-app-icon-192.png", "bloom-app-icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(FILES.map(function (f) { return c.add(f).catch(function () {}); }));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== "bloom-cfg"; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Online: selalu ambil versi terbaru. Offline: pakai salinan tersimpan.
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      })
      .catch(function () {
        return caches.match(e.request).then(function (r) { return r || caches.match("./"); });
      })
  );
});


// Tapping a Bloom notification returns to the app.
self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var target = (event.notification.data && event.notification.data.url) || "./";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clients) {
    for (var i = 0; i < clients.length; i++) {
      if ("focus" in clients[i]) return clients[i].focus();
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  }));
});

// Web Push: HP dibangunkan oleh server, lalu mengambil teks pengingat dari Worker.
self.addEventListener("push", function (event) {
  event.waitUntil((async function () {
    var shown = false;
    var icon = "./bloom-app-icon-192.png";
    try {
      var cache = await caches.open("bloom-cfg");
      var res = await cache.match(new URL("cfg.json", self.registration.scope).href);
      var cfg = res ? await res.json() : null;
      if (cfg && cfg.worker && cfg.id) {
        var data = null;
        for (var attempt = 0; attempt < 2 && !data; attempt++) {
          try {
            var r = await fetch(cfg.worker + "/pending", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: cfg.id }) });
            if (r.ok) data = await r.json();
          } catch (e) {}
          if (!data) await new Promise(function (ok) { setTimeout(ok, 1000); });
        }
        var list = (data && data.reminders) || [];
        for (var i = 0; i < list.length; i++) {
          await self.registration.showNotification("Bloom · Task reminder", {
            body: list[i].text || "A task is due now.",
            icon: icon, badge: icon,
            tag: "bloom-task-" + list[i].k,
            data: { url: "./" }
          });
          shown = true;
        }
      }
    } catch (e) {}
    // Browser mewajibkan setiap push menampilkan notifikasi.
    if (!shown) {
      await self.registration.showNotification("Bloom · Task reminder", { body: "You have a task due now.", icon: icon, badge: icon, tag: "bloom-task-generic", data: { url: "./" } });
    }
  })());
});
