// Supabase 로 들어가는 문 하나. 다른 파일은 여기를 거친다.
//
// 여기 적힌 키는 **공개돼도 되는 키**다 — 이 저장소가 공개이기 때문에 그래야 한다.
// 지켜 주는 것은 키가 아니라 **행 단위 보안(RLS)** 이다. 표를 새로 만들 때
// RLS 와 `주인 = auth.uid()` 정책을 빼먹으면 그 표는 누구나 읽게 된다.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const supabase = createClient(
  "https://wgtnitpeebwybgagmvjz.supabase.co",
  "sb_publishable_UJp_FrMKGyEsx54gtIJsuQ_dZvI8HoM",
);

export async function 지금사용자() {
  const { data } = await supabase.auth.getUser();
  return data?.user ?? null;
}

/** 로그인 안 했으면 로그인 화면으로 보낸다. 했으면 사용자를 돌려준다 */
export async function 로그인확인() {
  const 사용자 = await 지금사용자();
  if (!사용자) {
    location.replace("login.html");
    return null;
  }
  return 사용자;
}

/**
 * **저장 실패를 삼키지 않는다.**
 *
 * 이 앱에서 진도는 유일하게 되찾을 수 없는 것이다. 실패했는데 화면이 다음으로 넘어가면
 * 사용자는 체크한 줄 아는데 진도는 안 남는다. 실패하면 알리고 `false` 를 돌려주므로,
 * **부르는 쪽은 `false` 면 화면을 넘기지 말아야 한다.**
 *
 * 폰 안에 저장하던 iOS 앱과 달리 PWA 는 매번 인터넷 너머로 저장한다 — 신호가 약하면 실패한다
 */
export async function 저장하기(약속, 실패문구 = "저장하지 못했습니다") {
  try {
    const { error } = await 약속;
    if (error) throw error;
    return true;
  } catch (e) {
    알리기(`${실패문구} — 다시 눌러 주세요. (${e.message ?? e})`);
    return false;
  }
}

/**
 * 실패를 알린다. **`alert()` 을 쓰지 않는다** — 화면이 멈추고, 홈 화면 웹앱에서
 * 투박하게 뜨고, 눌러서 닫기 전까지 아무것도 못 한다. 빨간 띠를 위에 붙인다
 */
export function 알리기(글, 좋은소식 = false) {
  let 띠 = document.getElementById("알림띠");
  if (!띠) {
    띠 = document.createElement("div");
    띠.id = "알림띠";
    띠.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99;"
      + "color:#fff;padding:12px 16px;font:14px/1.5 -apple-system,sans-serif;"
      + "box-shadow:0 2px 8px rgba(0,0,0,.2)";
    띠.addEventListener("click", () => 띠.remove());
    document.body.appendChild(띠);
  }
  // 잘 된 일(가져오기 결과 등)은 초록, 실패는 빨강. 누르면 닫힌다
  띠.style.background = 좋은소식 ? "#2e7d32" : "#c0392b";
  띠.textContent = 글;
}
