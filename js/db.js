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
    alert(`${실패문구}\n\n다시 눌러 주세요.\n(${e.message ?? e})`);
    return false;
  }
}
