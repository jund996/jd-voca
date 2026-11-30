// ── 배포가 바로 보이게 ─────────────────────────────────────
// GitHub Pages 는 파일마다 `Cache-Control: max-age=600` 을 준다. 그래서 배포해도 폰이 옛 화면을
// 최대 10분 더 썼다 (2026-12-01 탭 아이콘을 바꿨는데 "아직 안 바뀐 것 같다").
// 이 앱 주소의 파일은 **매번 서버에 바뀌었는지 묻는다** (`no-cache` = ETag 로 확인, 안 바뀌었으면 304 라 가볍다).
// 새 서비스 워커는 기다리지 않고 바로 맡는다 — 안 그러면 앱을 완전히 닫았다 열어야 바뀐다
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const 주소 = new URL(e.request.url);
  if (e.request.method !== "GET" || 주소.origin !== self.location.origin) return;  // Supabase·esm.sh 는 그대로
  // 화면 이동(navigate) 요청은 옵션을 붙여 다시 만들 수 없다 — 주소로 새 요청을 만든다
  const 새요청 = new Request(주소.href, { cache: "no-cache", credentials: "same-origin" });
  e.respondWith(fetch(새요청).catch(() => fetch(e.request)));
});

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
