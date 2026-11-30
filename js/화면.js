// 화면들이 같이 쓰는 것: DB 에서 읽어 오기와 줄 그리기.
import { supabase } from "./db.js";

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
