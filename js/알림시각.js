// 알림을 언제 보낼지 계산한다. **순수 함수만 담는다.**
// iOS 앱의 JundiVocab/Core/NotificationPlanner.swift 를 옮긴 것이다.
// iOS 의 64개 제한은 여기 없다 — 웹 푸시는 서버가 그때그때 보내므로 미리 예약하지 않는다.

/** 알림 사이 최소 간격. 이보다 촘촘하면 알림이 아니라 소음이다 */
export const 최소간격초 = 180;

function 그날시각(기준, 시분) {
  const [시, 분] = 시분.split(":").map(Number);
  const 날 = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(기준);
  return new Date(
    `${날}T${String(시).padStart(2, "0")}:${String(분).padStart(2, "0")}:00+09:00`);
}

/**
 * 시작~종료 사이에 `개수` 개를 고르게 편다.
 *
 * **이미 지난 시각에는 안 잡되, 남은 시간에 맞춰 편다.** 하루 40개로 두고 오후 3시에 켜면
 * 3시~20시 사이에 40개가 들어간다 — 8시 기준으로 펼쳐놓고 지난 것을 버리면
 * 그날치가 반토막 나는데, 그건 사용자가 정한 개수와 다르다.
 *
 * 오늘 자리가 모자라면 다음 날로 이어간다
 */
export function 시각들({ 개수, 시작, 종료, 지금 = new Date() }) {
  if (개수 <= 0) return [];
  const 결과 = [];

  for (let 일차 = 0; 일차 < 30 && 결과.length < 개수; 일차++) {
    const 기준 = new Date(지금.getTime() + 일차 * 86400000);
    const 하루시작 = 그날시각(기준, 시작);
    const 끝 = 그날시각(기준, 종료);
    const 처음 = new Date(Math.max(하루시작.getTime(), 지금.getTime()));
    if (끝 <= 처음) continue;

    const 구간초 = (끝 - 처음) / 1000;
    const 하루최대 = Math.max(1, Math.floor(구간초 / 최소간격초));
    const 오늘개수 = Math.min(개수 - 결과.length, 하루최대);
    const 사이 = 구간초 / 오늘개수;

    for (let i = 0; i < 오늘개수; i++) {
      결과.push(new Date(처음.getTime() + Math.round(사이 * (i + 1)) * 1000));
    }
  }
  return 결과.slice(0, 개수);
}
