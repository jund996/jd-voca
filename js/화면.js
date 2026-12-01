// 화면들이 같이 쓰는 것: DB 에서 읽어 오기, 줄 그리기, 알림 다시 짜기.
import { supabase } from "./db.js";
import { 다시계산 } from "./보낼알림.js";
import { 시각들 } from "./알림시각.js";
import { 오늘큐 } from "./복습큐.js";
import { 오늘, 오늘시작 } from "./날짜.js";

/** 한 번에 돌려주는 줄 수 한도 (PostgREST). 이 수가 오면 더 있다는 뜻이다 */
const 한판 = 1000;

/**
 * 표를 **끝까지** 읽는다.
 *
 * `.select()` 한 번은 1,000줄에서 잘린다(실측). 단어는 2,875개, 소속은 3,305줄이라
 * 한 번만 읽으면 **조용히 적게 읽고** 오늘 숫자가 틀린다. 그래서 나눠 읽는다
 */
export async function 전부읽기(표, 칸들 = "*", 순서 = ["id"]) {
  const 모은것 = [];
  for (let 시작 = 0; ; 시작 += 한판) {
    // **순서를 반드시 정해야 한다.** 안 정하면 판마다 순서가 달라져
    // 어떤 줄은 두 번 오고 어떤 줄은 아예 안 온다
    let 질문 = supabase.from(표).select(칸들);
    for (const 칸 of 순서) 질문 = 질문.order(칸);
    const { data, error } = await 질문.range(시작, 시작 + 한판 - 1);
    if (error) throw new Error(`${표} 를 불러오지 못했습니다: ${error.message}`);
    모은것.push(...data);
    if (data.length < 한판) return 모은것;
  }
}

/** 오늘 화면·카드가 쓰는 칸만. **`자료`(예문·유사어)는 무겁다** — 단어 상세에서 따로 읽는다 */
export const 가벼운칸 =
  "id,표제어,뜻들,발음,단계,다음복습일,도입됨,졸업,외운횟수,못외운횟수,연속실패,연속못외움,마지막틀린때,지움";

/** 단어와 소속을 읽어 복습큐가 쓰는 모양으로 만든다 */
export async function 단어불러오기(칸들 = 가벼운칸) {
  const [단어들, 잇기, 단어장들, 설정들] = await Promise.all([
    전부읽기("단어", 칸들),
    전부읽기("단어_단어장", "단어id,단어장id", ["단어id", "단어장id"]),
    전부읽기("단어장"),
    supabase.from("설정").select("*").limit(1),
  ]);
  if (설정들.error) throw new Error("설정을 불러오지 못했습니다: " + 설정들.error.message);

  const 묶음 = new Map();
  for (const j of 잇기) {
    if (!묶음.has(j.단어id)) 묶음.set(j.단어id, []);
    묶음.get(j.단어id).push(j.단어장id);
  }
  for (const w of 단어들) w.단어장ids = 묶음.get(w.id) ?? [];

  return {
    단어들,
    단어장들,
    설정: (설정들.data ?? [])[0] ?? null,
    대상단어장들: new Set(단어장들.filter((b) => b.복습대상).map((b) => b.id)),
  };
}

/** `<` 와 `&` 를 막는다. 단어 뜻에 `<` 가 들어 있으면 화면이 깨진다 */
export function 안전하게(글) {
  return String(글 ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function 줄(왼쪽, 오른쪽, 주소) {
  const 안 = `<span>${안전하게(왼쪽)}</span><span class="오른">${안전하게(오른쪽)}</span>`;
  return 주소 ? `<a class="줄" href="${주소}">${안}</a>` : `<div class="줄">${안}</div>`;
}

/**
 * 오늘 큐가 바뀌었을 때 부른다 — 앱을 열 때, 카드를 처리한 뒤, 설정을 바꾼 뒤.
 *
 * **계산은 여기(브라우저)에서만 한다.** 서버(pg_cron + Edge Function)는
 * `보낼알림` 에 적힌 것을 시각이 되면 나르는 배달꾼일 뿐이다 (설계서 3).
 * 계산이 두 군데 있으면 어느 쪽이 맞는지 알 수 없게 된다.
 *
 * **실패해도 화면은 그대로 둔다.** 알림이 안 짜인 것은 진도를 잃는 일이 아니다 —
 * 다음에 앱을 열 때 다시 짜인다. 그래서 여기서는 알리지 않고 조용히 넘어간다
 */
export async function 알림다시짜기({ 단어들, 설정, 대상단어장들 }) {
  try {
    const { data: 이미보낸것, error } = await supabase.from("보낼알림")
      .select("id,표제어,보냈나,답함,보낼시각");
    if (error) throw error;

    const 큐 = 오늘큐({ 단어들, 오늘: 오늘(), 한도: 설정.하루개수,
                     대상단어장들, 새단어최소: 설정.새단어최소 });
    const 때들 = 시각들({ 개수: 큐.length, 시작: 설정.시작시각, 종료: 설정.종료시각 });
    const { 지울것, 넣을것 } = 다시계산({
      이미보낸것: 이미보낸것 ?? [], 큐, 시각들: 때들, 오늘시작: 오늘시작() });

    // 지우기를 먼저 한다. 넣기를 먼저 하면 그 줄을 방금 지울 목록에 넣어 둔 것과
    // 겹칠 일은 없지만(id 로 지운다), 순서를 지키면 표가 한순간도 부풀지 않는다
    // 지난날 줄까지 치우므로 많을 수 있다 — 주소가 너무 길어지지 않게 나눠 보낸다
    for (let i = 0; i < 지울것.length; i += 200) {
      const { error: e2 } = await supabase.from("보낼알림").delete().in("id", 지울것.slice(i, i + 200));
      if (e2) throw e2;
    }
    if (넣을것.length) {
      const { error: e3 } = await supabase.from("보낼알림").insert(
        넣을것.map((x) => ({ 표제어: x.표제어, 보낼시각: x.보낼시각.toISOString() })));
      if (e3) throw e3;
    }
    return { 지움: 지울것.length, 넣음: 넣을것.length };
  } catch (e) {
    console.warn("알림을 다시 짜지 못했습니다:", e.message ?? e);
    return null;
  }
}
