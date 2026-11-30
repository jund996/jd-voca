// 푸시를 받아 알림으로 띄운다
self.addEventListener("push", (e) => {
  let 내용 = { 단어: "test", 본문: "" };
  try { 내용 = { ...내용, ...e.data.json() }; } catch (_) {}
  e.waitUntil(
    self.registration.showNotification(내용.단어, {
      body: 내용.본문,
      icon: "icon-192.png",
      data: { 단어: 내용.단어 },
    })
  );
});

// 알림을 누르면 카드 화면을 연다
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const 단어 = (e.notification.data && e.notification.data.단어) || "test";
  const 주소 = new URL(`card.html?w=${encodeURIComponent(단어)}`, self.location).href;
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((창들) => {
      for (const 창 of 창들) {
        if (창.url.startsWith(self.location.origin) && "navigate" in 창) {
          return 창.navigate(주소).then((c) => c.focus());
        }
      }
      return clients.openWindow(주소);
    })
  );
});
