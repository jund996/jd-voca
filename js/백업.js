// 진도 파일의 모양. **순수 함수만** — 저장소를 모른다 (node 시험이 import 할 수 있게 따로 둔다)

export const 판 = 1;

/** 파일에 담을 모양. **순수 함수** — 시험한다 */
export function 백업만들기({ 단어, 단어장, 소속, 설정 }, 때 = new Date()) {
  return {
    종류: "JD Voca 진도", 판, 내보낸때: 때.toISOString(),
    개수: { 단어: 단어.length, 단어장: 단어장.length, 소속: 소속.length },
    단어, 단어장, 소속, 설정,
  };
}

/** 파일 이름. 날짜가 들어가야 여러 개를 쌓아 둘 수 있다 */
export function 파일이름(때 = new Date()) {
  const 서울 = new Date(때.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  return `JDVoca-진도-${서울}.json`;
}
