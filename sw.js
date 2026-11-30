// 푸시를 받아 알림으로 띄운다
self.addEventListener("push", (e) => {
  let 내용 = { 단어: "test", 본문: "" };
  try { 내용 = { ...내용, ...e.data.json() }; } catch (_) {}
  // **문장 카드는 제목에 담을 수 없다** — 알림 제목은 한 줄에서 잘린다 (iOS 실측: 한글 20자쯤).
  // iOS 앱처럼 문장이면 제목을 짧게 두고 문장 전체를 본문에 싣는다. 영어(답)는 어디에도 넣지 않는다.
  // 단어는 영어, 문장 단어장의 앞면은 한글이다 — 한글이 있으면 문장으로 본다
  const 문장인가 = /[가-힣]/.test(내용.단어);
  e.waitUntil(
    self.registration.showNotification(문장인가 ? "영어로 말해 보기" : 내용.단어, {
      body: 문장인가 ? 내용.단어 : 내용.본문,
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
