// 구글 시트를 읽어 단어장에 담는 규칙. iOS 앱의 GoogleSheet.swift · SheetSyncService.swift 를 옮겼다.
//
// **로그인하지 않는다.** 시트를 `링크가 있는 모든 사용자 · 뷰어` 로 열어두면 CSV 내보내기 주소를
// 브라우저가 바로 받아올 수 있다 — 구글이 CORS 를 허용한다 (2026-12-01 실측).
//
// `원문받아오기` 말고는 **통신도 저장소도 모른다.** 값을 받아 값을 돌려줄 뿐이라 시험이 쉽다.

export const 최대뜻개수 = 3;

/** 사용자에게 그대로 보여 주는 실패. `message` 가 곧 안내문이다 */
export class 시트오류 extends Error {}

export const 오류글 = {
  주소가아니다: "구글 시트 주소가 아닙니다. 브라우저 주소창의 주소를 그대로 붙여넣어 주세요.",
  볼수없다: "시트를 볼 수 없습니다. 구글 시트에서 공유 ▸ 링크가 있는 모든 사용자 ▸ 뷰어로 바꿔 주세요.",
  내용이없다: "시트에서 읽을 것을 찾지 못했습니다. 첫 칸에 앞면(단어 단어장이면 영어 단어, "
    + "문장 단어장이면 한글 문장), 둘째 칸부터 뒷면을 넣어 주세요.",
};

/** 표제어를 견줄 때 쓰는 키. `Anecdote` 와 `anecdote` 는 같은 단어다 */
export function 표제어키(표제어) {
  return String(표제어 ?? "").trim().toLowerCase();
}

// ── 주소 ──────────────────────────────────────────────

/**
 * 붙여넣은 주소를 CSV 내려받기 주소로 바꾼다.
 * 주소창 주소(`…/edit?gid=0#gid=0`)를 그대로 붙여넣게 두고 여기서 고친다 —
 * 사용자에게 주소를 손보게 하면 그 자체로 막힌다
 */
export function csv주소(붙여넣은것) {
  const 글 = String(붙여넣은것 ?? "").trim();
  let 주소;
  try { 주소 = new URL(글); } catch { throw new 시트오류(오류글.주소가아니다); }
  if (!주소.hostname.endsWith("docs.google.com")) throw new 시트오류(오류글.주소가아니다);

  // `웹에 게시` 로 만든 주소는 이미 CSV 다
  if (글.includes("/pub") && 글.includes("output=csv")) return 글;

  const id = 문서id(글);
  if (!id) throw new 시트오류(오류글.주소가아니다);
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${시트번호(글) ?? "0"}`;
}

/** `/spreadsheets/d/<문서id>/…` 에서 문서 id 를 떼어낸다 */
export function 문서id(글) {
  const m = /\/spreadsheets\/d\/([^/?#]+)/.exec(글);
  return m ? m[1] : null;
}

/**
 * `gid=숫자` 를 찾는다. 주소창 주소에는 `?gid=` 와 `#gid=` 가 둘 다 들어 있다.
 * **뒤에 오는 것(`#gid=`)이 사용자가 실제로 보고 있는 탭이다**
 */
export function 시트번호(글) {
  let 찾은것 = null;
  for (const m of 글.matchAll(/gid=(\d+)/g)) 찾은것 = m[1];
  return 찾은것;
}

// ── CSV ──────────────────────────────────────────────

/**
 * RFC 4180 대로 읽는다. 따옴표 안의 쉼표·줄바꿈·`""` 를 지킨다 —
 * 예문에는 쉼표가 흔해서 단순히 쉼표로 자르면 문장이 두 동강 난다.
 * `\r\n` 은 줄바꿈 하나로 본다 (iOS 에서 이걸 놓쳐 시트 전체가 한 줄로 붙은 적이 있다)
 */
export function csv해석(글) {
  const 표 = [];
  let 줄 = [], 칸 = "", 따옴표안 = false;
  const 칸끝 = () => { 줄.push(칸); 칸 = ""; };
  const 줄끝 = () => { 칸끝(); 표.push(줄); 줄 = []; };

  for (let i = 0; i < 글.length; i++) {
    const c = 글[i];
    if (따옴표안) {
      if (c === '"') {
        if (글[i + 1] === '"') { 칸 += '"'; i++; } else 따옴표안 = false;
      } else if (c === "\r") {
        칸 += "\n";
        if (글[i + 1] === "\n") i++;
      } else {
        칸 += c;
      }
    } else if (c === '"') {
      따옴표안 = true;
    } else if (c === ",") {
      칸끝();
    } else if (c === "\r" || c === "\n") {
      if (c === "\r" && 글[i + 1] === "\n") i++;
      줄끝();
    } else {
      칸 += c;
    }
  }
  if (칸 !== "" || 줄.length) 줄끝();
  return 표;
}

// ── 문장 시트 (머리글 없음) ──────────────────────────────

/** 머리글로 볼 만한 낱말. 첫 줄 첫 칸이 이 중 하나면 제목 줄로 보고 건너뛴다 */
export const 머리글낱말 = ["한글", "한국어", "국문", "문장", "korean", "ko",
  "영어", "영문", "english", "en", "뜻"];

export function 머리글줄인가(줄) {
  const 첫칸 = String(줄?.[0] ?? "").trim().toLowerCase();
  return 첫칸 !== "" && 머리글낱말.includes(첫칸);
}

/**
 * 첫 칸 = 앞면, 둘째 칸부터 = 뒷면. 빈 줄·한쪽만 찬 줄은 건너뛰고,
 * 같은 앞면이 또 나오면 **처음 것만** 쓴다 (표제어는 하나뿐이어야 한다)
 */
export function 문장들(표, 최대 = 최대뜻개수) {
  const 결과 = [], 본것 = new Set();
  표.forEach((줄, 번호) => {
    if (번호 === 0 && 머리글줄인가(줄)) return;
    const 칸들 = 줄.map((v) => v.trim());
    const 앞 = 칸들[0] ?? "";
    if (!앞) return;
    const 뒤 = 칸들.slice(1).filter(Boolean).slice(0, 최대);
    if (!뒤.length) return;
    const 키 = 표제어키(앞);
    if (본것.has(키)) return;
    본것.add(키);
    결과.push({ 한글: 앞, 영어들: 뒤 });
  });
  return 결과;
}

// ── 단어 시트 (머리글로 칸을 알아본다) ──────────────────────

/** 여러 개를 한 칸에 넣을 때의 구분자와, `영어 → 한국어` 짝을 가르는 화살표 */
export const 여러개구분 = "|";
export const 짝구분 = ["→", "->"];

/** 머리글 이름 → 무슨 칸인가. `뜻1`·`뜻2` 처럼 번호가 붙어도 뜻이다 */
export function 칸알아보기(이름) {
  const n = String(이름 ?? "").trim().toLowerCase().replace(/^[\d ]+|[\d ]+$/g, "");
  const 표 = {
    표제어: ["영어", "단어", "표제어", "english", "word"],
    뜻: ["뜻", "의미", "한글", "한국어", "meaning"],
    발음: ["발음", "발음기호", "pronunciation", "ipa"],
    빈도: ["빈도", "사용빈도", "frequency"],
    연어: ["연어", "콜로케이션", "collocation"],
    예문: ["예문", "example"],
    유사어: ["유사어", "동의어", "synonym", "synonyms"],
  };
  for (const [종류, 이름들] of Object.entries(표)) if (이름들.includes(n)) return 종류;
  return null;
}

/** 머리글 줄에서 칸 배치를 읽는다. 표제어 칸이 없으면 단어 시트가 아니다(`null`) */
export function 칸배치(줄) {
  const 배치 = new Map();
  줄.forEach((이름, i) => { const 종류 = 칸알아보기(이름); if (종류) 배치.set(i, 종류); });
  return [...배치.values()].includes("표제어") ? 배치 : null;
}

/** `a → 가 | b → 나` 를 짝들로. 화살표는 **왼쪽에서 한 번만** 가른다 */
function 짝들(글) {
  const 결과 = [];
  for (const 조각 of 글.split(여러개구분)) {
    const t = 조각.trim();
    if (!t) continue;
    const 화살표 = 짝구분.find((a) => t.includes(a));
    if (!화살표) { 결과.push({ 영어: t, 한국어: "" }); continue; }
    const 자리 = t.indexOf(화살표);
    const 영 = t.slice(0, 자리).trim();
    if (영) 결과.push({ 영어: 영, 한국어: t.slice(자리 + 화살표.length).trim() });
  }
  return 결과;
}

/**
 * 시트 표를 단어 줄들로 바꾼다. **머리글이 있어야 한다** — 이름으로 칸을 알아보기 때문이다.
 * 머리글이 없거나 표제어 칸이 없으면 `null` — 부르는 쪽이 문장 방식으로 되돌아간다
 */
export function 단어행들(표, 최대 = 최대뜻개수) {
  const 배치 = 표.length ? 칸배치(표[0]) : null;
  if (!배치) return null;
  const 순서 = [...배치.entries()].sort((a, b) => a[0] - b[0]);
  const 결과 = [], 본것 = new Set();

  for (const 줄 of 표.slice(1)) {
    const 값 = (i) => (줄[i] ?? "").trim();
    const 행 = { 표제어: "", 뜻들: [], 발음: null, 빈도: null, 연어: [], 예문: [], 유사어: [] };
    for (const [i, 종류] of 순서) {
      const v = 값(i);
      if (종류 === "표제어") { if (v) 행.표제어 = v; }
      else if (종류 === "뜻") { if (v) 행.뜻들.push(v); }
      else if (종류 === "발음") { if (v) 행.발음 = v; }
      else if (종류 === "빈도") {
        const n = Number(v);
        if (v && Number.isInteger(n) && n >= 1 && n <= 5) 행.빈도 = n;
      } else if (종류 === "연어") 행.연어 = 짝들(v);
      else if (종류 === "예문") 행.예문 = 짝들(v);
      else if (종류 === "유사어") {
        행.유사어 = v.split(/[,|]/).map((s) => s.trim()).filter(Boolean);
      }
    }
    if (!행.표제어) continue;
    행.뜻들 = 행.뜻들.slice(0, 최대);
    if (!행.뜻들.length) continue;            // 뜻 없는 줄은 담지 않는다
    const 키 = 표제어키(행.표제어);
    if (본것.has(키)) continue;
    본것.add(키);
    결과.push(행);
  }
  return 결과;
}

/** 채울 자료가 하나라도 있는가. 없으면 기존 자료를 건드리지 않는다 */
export function 자료있나(행) {
  return !!(행.연어?.length || 행.예문?.length || 행.유사어?.length || 행.발음 || 행.빈도);
}

/**
 * CSV 원문을 읽어 담을 줄들로 만든다. 단어 시트와 문장 시트를 같은 모양으로 맞춘다.
 * 읽을 것이 하나도 없으면 실패한다 — 빈 결과를 "성공, 0개" 로 말하면 고장을 숨긴다
 */
export function 시트읽기(글) {
  const 표 = csv해석(글);
  const 단어 = 단어행들(표);
  if (단어 !== null) {
    if (!단어.length) throw new 시트오류(오류글.내용이없다);
    return { 종류: "단어", 행들: 단어 };
  }
  const 문장 = 문장들(표);
  if (!문장.length) throw new 시트오류(오류글.내용이없다);
  return {
    종류: "문장",
    행들: 문장.map((s) => ({ 표제어: s.한글, 뜻들: s.영어들, 발음: null, 빈도: null,
      연어: [], 예문: [], 유사어: [] })),
  };
}

// ── 받아오기 ────────────────────────────────────────────

/** 공개하지 않은 시트를 부르면 CSV 대신 로그인 화면 HTML 이 **200 으로** 온다 */
export function 로그인페이지인가(글) {
  const 앞 = String(글).slice(0, 400).toLowerCase();
  return 앞.includes("<!doctype html") || 앞.includes("<html");
}

/** 시트 CSV 원문을 받아온다. 상태 코드만 보지 않고 내용이 HTML 인지도 본다 */
export async function 원문받아오기(주소글, 가져오기 = globalThis.fetch) {
  const 주소 = csv주소(주소글);
  let 응답;
  try { 응답 = await 가져오기(주소); }
  catch (e) { throw new 시트오류("시트를 받지 못했습니다: " + (e.message ?? e)); }
  if (응답.status === 401 || 응답.status === 403) throw new 시트오류(오류글.볼수없다);
  if (!응답.ok) throw new 시트오류(`시트를 받지 못했습니다: 응답 ${응답.status}`);
  const 글 = await 응답.text();
  if (로그인페이지인가(글)) throw new 시트오류(오류글.볼수없다);
  return 글;
}

// ── 담기 계획 ───────────────────────────────────────────

/**
 * 자료를 **칸별로** 합친다. 시트의 그 칸이 비어 있으면 기존 것을 그대로 둔다.
 *
 * iOS 는 자료 칸이 하나라도 차 있으면 자료 전체를 갈아 끼웠다 — 빈도만 찬 줄이
 * 기존 예문을 지울 수 있었다. 여기서는 찬 칸만 바꾼다. 바뀐 것이 없으면 `null`
 */
export function 자료합치기(기존, 행) {
  const 새것 = { ...(기존 ?? {}) };
  if (행.연어?.length) 새것.연어 = 행.연어;
  if (행.예문?.length) 새것.예문 = 행.예문;
  if (행.유사어?.length) 새것.유사어 = 행.유사어;
  if (행.빈도) 새것.빈도 = 행.빈도;
  return JSON.stringify(새것) === JSON.stringify(기존 ?? {}) ? null : 새것;
}

function 같은배열(a, b) {
  return JSON.stringify(a ?? []) === JSON.stringify(b ?? []);
}

/**
 * 받아온 줄들을 단어장에 어떻게 담을지 계산한다. **진도는 절대 건드리지 않는다.**
 *
 * - 없던 단어면 새로 만든다
 * - 이미 있으면 뜻만 갱신하고, 자료는 칸별로 합치고, 발음은 비어 있을 때만 채운다
 * - 다른 단어장에 있던 것이면 이 단어장 소속을 **더한다**. 빼지 않는다
 * - **시트에서 지운 단어는 남긴다.** 세어서 알려주기만 한다
 *
 * 몇 번을 다시 돌려도 같은 결과가 된다 — 중간에 끊기면 다시 누르면 된다.
 *
 * @param 기존단어들 `[{id, 표제어, 뜻들, 발음, 자료, 단어장ids}]`
 *   (자료는 시트에 있는 단어 것만 채워 와도 된다 — 없으면 빈 것으로 본다)
 */
export function 담기계획({ 기존단어들, 행들, 단어장id }) {
  const 사전 = new Map();
  for (const w of 기존단어들) {
    const 키 = 표제어키(w.표제어);
    if (!사전.has(키)) 사전.set(키, w);
  }

  const 새것 = [], 고칠것 = [], 소속더할것 = [];
  const 셈 = { 새로넣음: 0, 뜻고침: 0, 그대로: 0, 자료붙임: 0, 시트에없음: 0 };
  const 시트키 = new Set();

  for (const 행 of 행들) {
    const 키 = 표제어키(행.표제어);
    시트키.add(키);
    const 있던것 = 사전.get(키);

    if (!있던것) {
      const 자료 = 자료합치기(null, 행);
      새것.push({ 표제어: 행.표제어, 뜻들: 행.뜻들, 발음: 행.발음 || null, 자료 });
      셈.새로넣음++;
      if (자료) 셈.자료붙임++;
      // 같은 시트 안에서 대소문자만 다른 것이 또 나와도 두 번 만들지 않는다
      사전.set(키, { 표제어: 행.표제어, 단어장ids: [단어장id], 새것: true });
      continue;
    }
    if (있던것.새것) continue;

    const 바꿀값 = {};
    if (!같은배열(있던것.뜻들, 행.뜻들)) 바꿀값.뜻들 = 행.뜻들;
    if (!있던것.발음 && 행.발음) 바꿀값.발음 = 행.발음;
    const 자료 = 자료합치기(있던것.자료, 행);
    if (자료) 바꿀값.자료 = 자료;

    const 소속없음 = !(있던것.단어장ids ?? []).includes(단어장id);
    if (소속없음) 소속더할것.push(있던것.id);
    if (Object.keys(바꿀값).length) 고칠것.push({ id: 있던것.id, 바꿀값 });

    if (바꿀값.뜻들 || 소속없음) 셈.뜻고침++; else 셈.그대로++;
    if (자료) 셈.자료붙임++;
  }

  셈.시트에없음 = 기존단어들.filter((w) =>
    (w.단어장ids ?? []).includes(단어장id) && !w.지움 && !시트키.has(표제어키(w.표제어))).length;

  return { 새것, 고칠것, 소속더할것, 셈 };
}

/** 결과를 사람 말로. 문장 단어장과 단어 단어장에서 읽히는 말이 다르다 */
export function 안내문구(셈, 문장인가 = false) {
  const 것 = 문장인가 ? "문장" : "단어";
  const 조각 = [];
  if (셈.새로넣음) 조각.push(`새 ${것} ${셈.새로넣음}개`);
  if (셈.뜻고침) 조각.push(`고친 ${것} ${셈.뜻고침}개`);
  if (셈.그대로) 조각.push(`그대로 ${셈.그대로}개`);
  // 조사를 맞춘다. iOS 는 `가져올 단어이 없었습니다` 로 나왔다
  let 글 = 조각.length ? 조각.join(", ") + "." : `가져올 ${문장인가 ? "문장이" : "단어가"} 없었습니다.`;
  if (셈.자료붙임) 글 += ` 예문·유사어를 ${셈.자료붙임}개에 붙였습니다.`;
  if (셈.시트에없음) 글 += ` 시트에 없는 ${것} ${셈.시트에없음}개는 진도를 지키려고 남겨 두었습니다.`;
  return 글;
}
