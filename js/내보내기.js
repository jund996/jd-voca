// 진도 내보내기. 단어(예문 포함)·단어장·소속·설정을 JSON 파일 하나로 만든다.
//
// 진도의 정본은 Supabase 다. 그래도 **되찾을 곳이 없는 것은 진도뿐**이라 (iOS 원칙 그대로)
// 가끔 파일로 받아 두게 한다. Supabase 무료 프로젝트는 1주 쉬면 멈출 수 있다.
import { supabase } from "./db.js";
import { 전부읽기 } from "./화면.js";

import { 백업만들기, 파일이름 } from "./백업.js";

/**
 * 읽어서 파일로 내보낸다. 아이폰에서는 공유 시트가 떠서 "파일에 저장" 을 고를 수 있다.
 * 공유가 안 되는 브라우저면 내려받기로 대신한다
 * @returns 담은 단어 수
 */
export async function 진도내보내기() {
  const [단어, 단어장, 소속, 설정들] = await Promise.all([
    전부읽기("단어", "*"),
    전부읽기("단어장", "*"),
    전부읽기("단어_단어장", "*", ["단어id", "단어장id"]),
    supabase.from("설정").select("*"),
  ]);
  if (설정들.error) throw new Error("설정을 읽지 못했습니다: " + 설정들.error.message);
  const 글 = JSON.stringify(백업만들기({ 단어, 단어장, 소속, 설정: 설정들.data ?? [] }));
  const 파일 = new File([글], 파일이름(), { type: "application/json" });

  if (navigator.canShare?.({ files: [파일] })) {
    try {
      await navigator.share({ files: [파일], title: 파일.name });
      return 단어.length;
    } catch (e) {
      if (e.name === "AbortError") throw new Error("내보내기를 취소했습니다.");
      // 공유가 막히면 아래 내려받기로 넘어간다
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(파일);
  a.download = 파일.name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  return 단어.length;
}
