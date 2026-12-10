self.addEventListener("push", function (event) {
  let data = {
    title: "Waktunya Belajar CPNS 2026",
    body: "Jadwal belajarmu sudah masuk. Yuk mulai sesi fokus sekarang!",
    url: "/jadwal",
    kategori: "materi",
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title, {
        body: data.body,
        icon: "/app-icon.png",
        badge: "/app-icon.png",
        tag: "cpns-alarm-" + Date.now(),
        renotify: true,
        silent: false,
        requireInteraction: true,
        vibrate: [200, 100, 200, 100, 300],
        actions: [
          { action: "open", title: "Mulai Belajar" },
          { action: "dismiss", title: "Nanti" },
        ],
        data: { url: data.url || "/jadwal" },
      }),
      clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((windowClients) => {
          windowClients.forEach((client) => {
            client.postMessage({ type: "PLAY_ALARM_SOUND", payload: data });
          });
        }),
    ]),
  );
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  if (event.action === "dismiss") return;

  const targetUrl = event.notification.data?.url || "/jadwal";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ("focus" in client) {
            client.navigate?.(targetUrl);
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      }),
  );
});
