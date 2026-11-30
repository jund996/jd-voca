// 단어장과 단어를 만들고 고치고 지울 때의 규칙. iOS 앱의 LocalWordbookService.swift 를 옮겼다.
// **저장소를 모른다** — 값을 받아 값을 돌려줄 뿐이라 시험이 쉽다. 실행은 `단어장관리.js` 가 한다.
import { 최대뜻개수, 표제어키, 시트오류 } from "./시트.js";

export { 표제어키 };

/** 사용자에게 그대로 보여 주는 실패 */
export class 규칙오류 extends Error {}

/** 앞뒤 공백을 걷고, 빈 것은 `null`. `""` 로 두면 "시트를 쓴다" 로 잘못 읽힌다 */
export function 다듬기(글) {
  const t = String(글 ?? "").trim();
  return t === "" ? null : t;
}

export function 단어장이름(이름) {
  const t = 다듬기(이름);
  if (!t) throw new 규칙오류("단어장 이름을 입력해 주세요.");
  return t;
}

/** 뜻: 앞뒤 공백을 걷고, 빈 칸을 버리고, 최대 3개 */
export function 뜻정리(뜻들) {
  return (뜻들 ?? []).map((v) => String(v ?? "").trim()).filter(Boolean).slice(0, 최대뜻개수);
}

/** 단어 입력을 다듬고 거른다. 표제어와 뜻 하나는 있어야 한다 */
export function 단어입력({ 표제어, 뜻들, 발음 }) {
  const 다듬은표제어 = 다듬기(표제어);
  if (!다듬은표제어) throw new 규칙오류("단어를 입력해 주세요.");
  const 다듬은뜻 = 뜻정리(뜻들);
  if (!다듬은뜻.length) throw new 규칙오류("뜻을 최소 하나 입력해 주세요.");
  return { 표제어: 다듬은표제어, 뜻들: 다듬은뜻, 발음: 다듬기(발음) };
}

/** 시트 주소는 비워도 된다. 넣었다면 구글 시트 주소여야 한다 — 틀린 주소를 저장해 두면 나중에야 막힌다 */
export function 시트주소확인(주소, csv주소) {
  const t = 다듬기(주소);
  if (!t) return null;
  try { csv주소(t); } catch (e) {
    if (e instanceof 시트오류) throw new 규칙오류(e.message);
    throw e;
  }
  return t;
}

/**
 * 표제어로 단어를 찾는다. **대소문자를 가리지 않는다.**
 * `빼고id` 는 고치는 중인 자기 자신 — 대소문자만 바꾸는 것은 겹침이 아니다
 */
export function 같은단어찾기(단어들, 표제어, 빼고id = null) {
  const 키 = 표제어키(표제어);
  return 단어들.find((w) => w.id !== 빼고id && 표제어키(w.표제어) === 키) ?? null;
}

/**
 * 단어를 단어장에 넣을 때 무엇을 할지.
 * - 없던 단어 → 새로 만든다
 * - 이미 이 단어장에 있다 → 거절
 * - 다른 단어장에 있다(또는 지운 단어) → **진도와 뜻은 그대로 두고** 이 단어장에 더한다.
 *   iOS 는 거절했지만, 같은 단어를 두 번 외우지 않게 하는 쪽이 맞다 (설계서 4절)
 */
export function 넣기판단(단어들, 입력, 단어장id) {
  const 있던것 = 같은단어찾기(단어들, 입력.표제어);
  if (!있던것) return { 할일: "새로" };
  if ((있던것.단어장ids ?? []).includes(단어장id) && !있던것.지움) {
    throw new 규칙오류(`이미 이 단어장에 있는 단어입니다: "${있던것.표제어}"`);
  }
  return { 할일: "소속더하기", 단어: 있던것 };
}

/**
 * 단어장을 지우면 실제로 사라질 단어. **이 단어장에만 속한 것**이다.
 * 다른 단어장에도 속한 단어는 소속만 빠지고 살아남는다
 */
export function 지워질단어(단어들, 단어장id) {
  return 단어들.filter((w) => {
    const ids = w.단어장ids ?? [];
    return ids.includes(단어장id) && ids.every((id) => id === 단어장id);
  });
}

/** 이 단어를 이 단어장에서 빼면 단어 자체가 사라지는가 (다른 소속이 없으면 그렇다) */
export function 빼면사라지나(단어, 단어장id) {
  return (단어.단어장ids ?? []).every((id) => id === 단어장id);
}

/** 큰 `in (…)` 목록은 주소가 길어져 막힌다. 나눠서 보낸다 */
export function 나누기(목록, 크기 = 200) {
  const 결과 = [];
  for (let i = 0; i < 목록.length; i += 크기) 결과.push(목록.slice(i, i + 크기));
  return 결과;
}
