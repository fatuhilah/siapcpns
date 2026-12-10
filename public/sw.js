self.addEventListener("push", function (event) {
  let data = {
    title: "Alarm Belajar CPNS 2026",
    body: "Waktunya mulai sesi belajar sesuai jadwal!",
    url: "/jadwal",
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
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        tag: "cpns-alarm-" + Date.now(),
        renotify: true,
        silent: false,
        requireInteraction: true,
        vibrate: [300, 150, 300, 150, 300],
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
  const targetUrl = event.notification.data?.url || "/jadwal";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ("focus" in client) {
            client.postMessage({ type: "PLAY_ALARM_SOUND" });
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      }),
  );
});
