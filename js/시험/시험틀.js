const 줄 = [];
let 실패 = 0;

export function 확인(이름, 참) {
  줄.push((참 ? "✔ " : "✘ ") + 이름);
  if (!참) 실패++;
}

export function 같나(이름, 받은것, 바란것) {
  const a = JSON.stringify(받은것), b = JSON.stringify(바란것);
  const 맞나 = a === b;
  줄.push((맞나 ? "✔ " : "✘ ") + 이름 + (맞나 ? "" : `\n    받은것: ${a}\n    바란것: ${b}`));
  if (!맞나) 실패++;
}

export function 묶음(이름) { 줄.push(`\n[${이름}]`); }

/** 결과 글과 실패 수. 브라우저(`끝내기`)와 node(`돌리기.js`)가 같이 쓴다 */
export function 결과() {
  const 전체 = 줄.filter(l => l.startsWith("✔") || l.startsWith("✘")).length;
  return { 글: 줄.join("\n") + `\n\n결과: ${전체 - 실패}/${전체} 통과, 실패 ${실패}`, 실패 };
}

export function 끝내기() {
  const r = 결과();
  document.getElementById("결과").textContent = r.글;
  document.title = r.실패 ? `실패 ${r.실패}` : "전부 통과";
}
