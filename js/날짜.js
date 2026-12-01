// 날짜는 전부 여기를 거친다. **서울 기준이어야 한다** —
// 세계시로 다루면 아침 9시 전까지 날이 안 바뀐 것으로 보여 복습이 하루씩 어긋난다.
const 서울 = "Asia/Seoul";

/** 서울 기준 오늘. `YYYY-MM-DD` */
export function 오늘(기준 = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: 서울, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(기준);
}

/** 서울 기준 오늘 0시. 보낼알림처럼 시각(timestamptz)을 날짜로 가를 때 쓴다 */
export function 오늘시작(기준 = new Date()) {
  return new Date(`${오늘(기준)}T00:00:00+09:00`);
}

/** `YYYY-MM-DD` 에 n 일을 더한다. 음수면 뺀다 */
export function 날더하기(날, n) {
  const [y, m, d] = 날.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
