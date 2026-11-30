// 단어 탭의 찾기와 거르기. iOS 앱의 WordListView 를 옮겼다. **순수 함수만 담는다.**

/** 거르기 종류. iOS 의 세그먼트(전체 · 공부 중 · 졸업 · 어려움)와 같다 */
export const 거르기종류 = ["전체", "공부 중", "졸업", "어려움"];

/**
 * 거른다. 지운 단어는 언제나 뺀다 (지운 단어는 설정 ▸ 지운 단어에서 본다).
 * 어려움 = 못 외운 횟수 2번 이상, 많이 틀린 순
 */
export function 거르기(단어들, 종류 = "전체") {
  let 결과 = 단어들.filter((w) => !w.지움);
  if (종류 === "공부 중") 결과 = 결과.filter((w) => w.도입됨 && !w.졸업);
  else if (종류 === "졸업") 결과 = 결과.filter((w) => w.졸업);
  else if (종류 === "어려움") {
    return 결과.filter((w) => (w.못외운횟수 ?? 0) >= 2)
      .sort((a, b) => b.못외운횟수 - a.못외운횟수 || a.표제어.localeCompare(b.표제어, "en"));
  }
  return 결과.sort((a, b) => a.표제어.localeCompare(b.표제어, "en"));
}

/** 단어나 뜻으로 찾는다. 대소문자를 가리지 않는다. 빈 검색어면 그대로 돌려준다 */
export function 찾기(단어들, 검색어) {
  const q = String(검색어 ?? "").trim().toLowerCase();
  if (!q) return 단어들;
  return 단어들.filter((w) => w.표제어.toLowerCase().includes(q)
    || (w.뜻들 ?? []).some((t) => String(t).toLowerCase().includes(q)));
}

/** 진도를 한 마디로. 목록 오른쪽에 쓴다 */
export function 진도말(w) {
  if (w.지움) return "지움";
  if (w.졸업) return "졸업";
  if (!w.도입됨) return "새";
  return `${w.단계 + 1}단계`;
}
