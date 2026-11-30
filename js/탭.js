// 아래쪽 탭 4개. iOS 앱의 RootView(TabView) 와 같은 자리·같은 이름이다 —
// 오늘 · 단어 · 내 단어장 · 설정. 메뉴마다 하는 일이 다르다:
//   단어 = 찾아보기(읽기 전용), 내 단어장 = 만들고 고치기, 설정 = 알림·데이터
//
// 카드·편집 화면에는 붙이지 않는다. 하던 일을 끝내고 돌아오는 화면이기 때문이다.

const 탭들 = [
  { 이름: "오늘", 주소: "index.html", 그림: "📅" },
  { 이름: "단어", 주소: "words.html", 그림: "📖" },
  { 이름: "내 단어장", 주소: "books.html", 그림: "✏️" },
  { 이름: "설정", 주소: "settings.html", 그림: "⚙️" },
];

/** @param 현재 지금 탭의 이름 (`"오늘"` 등). 속한 탭이 없으면 아무것도 밝히지 않는다 */
export function 탭붙이기(현재) {
  if (document.getElementById("탭줄")) return;
  const 줄 = document.createElement("nav");
  줄.id = "탭줄";
  // 홈 화면 앱은 아래 홈 표시줄과 겹친다. safe-area 만큼 띄운다 (viewport-fit=cover 필요)
  줄.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;"
    + "background:rgba(249,249,249,.96);border-top:1px solid #d1d1d6;"
    + "padding-bottom:env(safe-area-inset-bottom);-webkit-backdrop-filter:blur(10px)";
  for (const t of 탭들) {
    const a = document.createElement("a");
    a.href = t.주소;
    const 켜짐 = t.이름 === 현재;
    a.style.cssText = "flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;"
      + "padding:7px 0 5px;text-decoration:none;font:11px -apple-system,sans-serif;"
      + `color:${켜짐 ? "#007aff" : "#8e8e93"}`;
    a.innerHTML = `<span style="font-size:21px;line-height:1;${켜짐 ? "" : "filter:grayscale(1);opacity:.6"}">${t.그림}</span>`
      + `<span>${t.이름}</span>`;
    if (켜짐) a.setAttribute("aria-current", "page");
    줄.appendChild(a);
  }
  document.body.appendChild(줄);
  // 마지막 줄이 탭에 가려지지 않게
  document.body.style.paddingBottom = "calc(80px + env(safe-area-inset-bottom))";
}
