// 단어장·단어를 만들고 고치고 지우는 일을 Supabase 에 실행한다.
// **규칙은 여기 두지 않는다** — `시트.js` · `단어장규칙.js` 가 계산하고 여기는 나르기만 한다.
//
// 실패하면 던진다. 부르는 쪽(화면)이 `알리기()` 로 보여 준다.
// 시트 가져오기·단어 넣기는 **다시 해도 같은 결과**가 되게 짰다 — 중간에 끊겨도 다시 누르면 된다.
import { supabase } from "./db.js";
import { 전부읽기 } from "./화면.js";
import { 원문받아오기, 시트읽기, 담기계획, 안내문구, 표제어키, csv주소 } from "./시트.js";
import {
  단어장이름, 단어입력, 시트주소확인, 같은단어찾기, 넣기판단, 지워질단어, 나누기, 규칙오류,
} from "./단어장규칙.js";

/** Supabase 오류를 사람 말로 바꿔 던진다 */
function 확인(결과, 무엇) {
  if (!결과.error) return 결과.data;
  // 23505 = 겹침 (unique). 단어장 이름과 표제어가 겹칠 때 온다
  if (결과.error.code === "23505") throw new 규칙오류(`${무엇}: 같은 이름이 이미 있습니다.`);
  throw new Error(`${무엇}: ${결과.error.message}`);
}

/** 모든 단어(가벼운 칸)와 소속을 읽어 `단어장ids` 를 붙인다 */
async function 단어와소속() {
  const [단어들, 잇기] = await Promise.all([
    전부읽기("단어", "id,표제어,뜻들,발음,지움"),
    전부읽기("단어_단어장", "단어id,단어장id", ["단어id", "단어장id"]),
  ]);
  const 묶음 = new Map();
  for (const j of 잇기) {
    if (!묶음.has(j.단어id)) 묶음.set(j.단어id, []);
    묶음.get(j.단어id).push(j.단어장id);
  }
  for (const w of 단어들) w.단어장ids = 묶음.get(w.id) ?? [];
  return 단어들;
}

async function 소속넣기(단어ids, 단어장id) {
  for (const 조각 of 나누기(단어ids)) {
    // 이미 있는 소속이면 건너뛴다 — 다시 해도 같은 결과가 되게
    확인(await supabase.from("단어_단어장")
      .upsert(조각.map((id) => ({ 단어id: id, 단어장id })),
        { onConflict: "단어id,단어장id", ignoreDuplicates: true }), "소속 저장");
  }
}

// ── 단어장 ────────────────────────────────────────────

/** 새 단어장. 넣은 단어가 바로 복습에 들어가야 자연스러워 **복습 대상으로 켠 채** 만든다 */
export async function 단어장만들기({ 이름, 시트주소, 문장 = false }) {
  const 행 = { 이름: 단어장이름(이름), 시트주소: 시트주소확인(시트주소, csv주소), 복습대상: true, 문장: !!문장 };
  return 확인(await supabase.from("단어장").insert(행).select().single(), "단어장 만들기");
}

export async function 단어장고치기(id, { 이름, 시트주소, 문장 = false }) {
  const 행 = { 이름: 단어장이름(이름), 시트주소: 시트주소확인(시트주소, csv주소), 문장: !!문장 };
  확인(await supabase.from("단어장").update(행).eq("id", id), "단어장 고치기");
}

/** 지우기 전에 보여 줄 숫자: 이 단어장의 단어 수, 그중 함께 사라질 단어 수 */
export async function 지우기미리보기(단어장id) {
  const 단어들 = await 단어와소속();
  const 속한것 = 단어들.filter((w) => w.단어장ids.includes(단어장id));
  return { 전체: 속한것.length, 사라짐: 지워질단어(단어들, 단어장id).length };
}

/**
 * 단어장을 지운다. **이 단어장에만 속한 단어는 진도와 함께 사라진다.**
 * 다른 단어장에도 있는 단어는 소속만 빠진다 (소속 줄은 표의 `on delete cascade` 로 같이 지워진다)
 */
export async function 단어장지우기(단어장id) {
  const 단어들 = await 단어와소속();
  const 지울것 = 지워질단어(단어들, 단어장id).map((w) => w.id);
  for (const 조각 of 나누기(지울것)) {
    확인(await supabase.from("단어").delete().in("id", 조각), "단어 지우기");
  }
  확인(await supabase.from("단어장").delete().eq("id", 단어장id), "단어장 지우기");
  return 지울것.length;
}

// ── 시트 가져오기 ───────────────────────────────────────

/**
 * 단어장에 붙은 시트를 받아 담는다. **진도는 건드리지 않는다** (`담기계획` 참고).
 * @returns 사용자에게 보여 줄 한 줄
 */
export async function 시트가져오기(단어장) {
  if (!단어장.시트주소) throw new 규칙오류("이 단어장에 시트 주소가 없습니다. 편집에서 넣어 주세요.");
  const { 종류, 행들 } = 시트읽기(await 원문받아오기(단어장.시트주소));

  // 자료(예문·유사어)는 무겁다(전부 2.4 MB). **시트에 있는 단어 것만** 따로 읽는다
  const 단어들 = await 단어와소속();
  const 시트키 = new Set(행들.map((r) => 표제어키(r.표제어)));
  const 겹친ids = 단어들.filter((w) => 시트키.has(표제어키(w.표제어))).map((w) => w.id);
  const 자료들 = new Map();
  for (const 조각 of 나누기(겹친ids)) {
    const 받은것 = 확인(await supabase.from("단어").select("id,자료").in("id", 조각), "자료 읽기");
    for (const r of 받은것) 자료들.set(r.id, r.자료);
  }
  for (const w of 단어들) w.자료 = 자료들.get(w.id) ?? null;

  const { 새것, 고칠것, 소속더할것, 셈 } = 담기계획({ 기존단어들: 단어들, 행들, 단어장id: 단어장.id });

  const 새ids = [];
  for (const 조각 of 나누기(새것, 100)) {
    const 넣은것 = 확인(await supabase.from("단어")
      .insert(조각.map((w) => ({ ...w, 원본방향: "직접" }))).select("id"), "새 단어 저장");
    새ids.push(...넣은것.map((r) => r.id));
  }
  await 소속넣기([...새ids, ...소속더할것], 단어장.id);
  for (const { id, 바꿀값 } of 고칠것) {
    확인(await supabase.from("단어").update(바꿀값).eq("id", id), "단어 고치기");
  }
  return 안내문구(셈, 종류 === "문장" || 단어장.문장);
}

// ── 단어 ──────────────────────────────────────────────

/**
 * 단어를 단어장에 넣는다. 이미 다른 단어장에 있는 단어면 **진도와 뜻을 그대로 두고** 소속만 더한다.
 * @returns 사용자에게 보여 줄 한 줄
 */
export async function 단어넣기(단어장id, 입력) {
  const 다듬은것 = 단어입력(입력);
  const 단어들 = await 단어와소속();
  const 판단 = 넣기판단(단어들, 다듬은것, 단어장id);

  if (판단.할일 === "새로") {
    const 넣은것 = 확인(await supabase.from("단어")
      .insert({ ...다듬은것, 원본방향: "직접" }).select("id").single(), "단어 저장");
    await 소속넣기([넣은것.id], 단어장id);
    return `넣었습니다: "${다듬은것.표제어}"`;
  }

  await 소속넣기([판단.단어.id], 단어장id);
  if (판단.단어.지움) {
    확인(await supabase.from("단어").update({ 지움: false }).eq("id", 판단.단어.id), "되살리기");
  }
  return `이미 있던 단어입니다: "${판단.단어.표제어}". 진도와 뜻은 그대로 두고 이 단어장에 넣었습니다.`
    + (판단.단어.지움 ? " 지웠던 단어라 되살렸습니다." : "")
    + " 뜻을 바꾸려면 단어 편집에서 고쳐 주세요.";
}

/** 표제어·뜻·발음만 고친다. **진도는 건드리지 않는다** */
export async function 단어고치기(단어id, 입력) {
  const 다듬은것 = 단어입력(입력);
  const 단어들 = await 전부읽기("단어", "id,표제어");
  const 겹침 = 같은단어찾기(단어들, 다듬은것.표제어, 단어id);
  if (겹침) throw new 규칙오류(`이미 있는 단어입니다: "${겹침.표제어}"`);
  확인(await supabase.from("단어").update(다듬은것).eq("id", 단어id), "단어 고치기");
}

/**
 * 이 단어장에서 뺀다. 다른 단어장에도 있으면 소속만 빠지고,
 * **여기에만 있던 단어면 진도와 함께 사라진다** (iOS 와 같다)
 * @returns 단어가 사라졌나
 */
export async function 단어빼기(단어id, 단어장id) {
  확인(await supabase.from("단어_단어장").delete()
    .eq("단어id", 단어id).eq("단어장id", 단어장id), "단어장에서 빼기");
  const 남은것 = 확인(await supabase.from("단어_단어장").select("단어장id").eq("단어id", 단어id),
    "소속 확인");
  if (남은것.length) return false;
  확인(await supabase.from("단어").delete().eq("id", 단어id), "단어 지우기");
  return true;
}

// ── 지우기 (숨기기) ─────────────────────────────────────

/**
 * 단어를 "지운 단어" 로 보낸다. **실제로 지우지 않는다** (iOS `isExcluded` 와 같다) —
 * 복습·알림·목록에서만 빠지고 진도는 그대로 남아, 설정 ▸ 지운 단어에서 되돌릴 수 있다
 */
export async function 단어숨기기(단어id) {
  확인(await supabase.from("단어").update({ 지움: true }).eq("id", 단어id), "단어 지우기");
}

export async function 단어되돌리기(단어id) {
  확인(await supabase.from("단어").update({ 지움: false }).eq("id", 단어id), "되돌리기");
}
