// 아래쪽 탭 4개. iOS 앱의 RootView(TabView) 와 같은 자리·같은 이름이다 —
// 오늘 · 단어 · 내 단어장 · 설정. 메뉴마다 하는 일이 다르다:
//   단어 = 찾아보기(읽기 전용), 내 단어장 = 만들고 고치기, 설정 = 알림·데이터
//
// 카드·편집 화면에는 붙이지 않는다. 하던 일을 끝내고 돌아오는 화면이기 때문이다.
//
// 아이콘은 **선으로 그린 SVG** 다. 이모지는 기기마다 모양이 다르고 투박하다는 사용자 의견(2026-12-01)으로 바꿨다.
// 색은 `currentColor` 를 따라가므로 켜진 탭은 파랑, 나머지는 회색이 된다.

const 선 = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

const 그림 = {
  // 달력
  오늘: `<rect x="3.5" y="5" width="17" height="15.5" rx="2.5" ${선}/>
        <path d="M3.5 10h17M8 3v4M16 3v4" ${선}/>`,
  // 글줄 목록
  단어: `<path d="M9 6.5h11M9 12h11M9 17.5h11" ${선}/>
        <circle cx="4.75" cy="6.5" r="1.25" fill="currentColor"/>
        <circle cx="4.75" cy="12" r="1.25" fill="currentColor"/>
        <circle cx="4.75" cy="17.5" r="1.25" fill="currentColor"/>`,
  // 네모와 연필
  "내 단어장": `<path d="M11.5 4.5H6.5a2.5 2.5 0 0 0-2.5 2.5v10.5A2.5 2.5 0 0 0 6.5 20H17a2.5 2.5 0 0 0 2.5-2.5v-5" ${선}/>
        <path d="M17.8 3.7a1.9 1.9 0 0 1 2.7 2.7L12.2 14.7 8.7 15.6l.9-3.5z" ${선}/>`,
  // 조절 막대
  설정: `<path d="M4 7h9M17 7h3M4 17h3M11 17h9" ${선}/>
        <circle cx="15" cy="7" r="2" ${선}/>
        <circle cx="9" cy="17" r="2" ${선}/>`,
};

const 탭들 = [
  { 이름: "오늘", 주소: "index.html" },
  { 이름: "단어", 주소: "words.html" },
  { 이름: "내 단어장", 주소: "books.html" },
  { 이름: "설정", 주소: "settings.html" },
];

/** @param 현재 지금 탭의 이름 (`"오늘"` 등). 속한 탭이 없으면 아무것도 밝히지 않는다 */
export function 탭붙이기(현재) {
  if (document.getElementById("탭줄")) return;
  const 줄 = document.createElement("nav");
  줄.id = "탭줄";
  // 홈 화면 앱은 아래 홈 표시줄과 겹친다. safe-area 만큼 띄운다 (viewport-fit=cover 필요)
  줄.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;"
    + "background:rgba(249,249,249,.94);border-top:.5px solid rgba(0,0,0,.18);"
    + "padding-bottom:env(safe-area-inset-bottom);"
    + "-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px)";
  for (const t of 탭들) {
    const a = document.createElement("a");
    a.href = t.주소;
    const 켜짐 = t.이름 === 현재;
    a.style.cssText = "flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;"
      + "padding:7px 0 4px;text-decoration:none;font:500 10px/1.2 -apple-system,sans-serif;"
      + `letter-spacing:.1px;color:${켜짐 ? "#007aff" : "#8e8e93"};-webkit-tap-highlight-color:transparent`;
    a.innerHTML = `<svg width="25" height="25" viewBox="0 0 24 24" aria-hidden="true">${그림[t.이름]}</svg>`
      + `<span>${t.이름}</span>`;
    if (켜짐) a.setAttribute("aria-current", "page");
    줄.appendChild(a);
  }
  document.body.appendChild(줄);
  // 마지막 줄이 탭에 가려지지 않게
  document.body.style.paddingBottom = "calc(80px + env(safe-area-inset-bottom))";
}
