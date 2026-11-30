// 알림 구독. **공개키는 공개돼도 되는 키다** — 비밀키는 Supabase Secrets 에만 있다.
import { supabase, 저장하기, 알리기 } from "./db.js";

/** VAPID 공개키 (65바이트 비압축 점을 base64url 로 적은 것, 87글자) */
export const 공개키 =
  "BFIxEjv7sPl0oEPFBUgdXlfFy0em0Eab5tOftnT8QfdFGbNzxoEgtgLK1VXyenLPAP-yCjrRd5sqBSPkG9G6Z78";

function 키바꾸기(b64) {
  const s = (b64 + "=".repeat((4 - (b64.length % 4)) % 4))
    .replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

/** 이 폰에 알림이 이미 등록돼 있나 */
export async function 구독있나() {
  const { data } = await supabase.from("푸시구독").select("id").limit(1);
  return !!data?.length;
}

/**
 * 알림을 켠다. **사용자가 단추를 눌렀을 때만 부를 수 있다** —
 * iOS 는 사용자가 누른 것이 아니면 권한을 묻지 않는다.
 *
 * 홈 화면에 추가하지 않은 Safari 탭에서는 iOS 가 아예 안 해 준다.
 * 그래서 먼저 홈 화면 앱인지 보고 아니면 그렇다고 알려 준다
 */
export async function 알림켜기() {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) {
    알리기("이 브라우저에서는 알림을 받을 수 없습니다.");
    return false;
  }
  // iOS 는 **홈 화면에 추가한 뒤에만** 웹 푸시를 준다
  if (!window.matchMedia("(display-mode: standalone)").matches) {
    알리기("먼저 공유 ▸ 홈 화면에 추가 로 설치한 뒤, 홈 화면 아이콘으로 열어서 눌러 주세요.");
    return false;
  }

  const 허락 = await Notification.requestPermission();
  if (허락 !== "granted") {
    알리기("알림을 허용해야 받을 수 있습니다. 설정 ▸ JD Voca ▸ 알림 에서 켤 수 있습니다.");
    return false;
  }

  try {
    const 등록 = await navigator.serviceWorker.register("sw.js");
    await navigator.serviceWorker.ready;
    // 이미 구독이 있으면 그것을 쓴다. 다시 subscribe 하면 주소가 바뀐다
    const 구독 = await 등록.pushManager.getSubscription()
      ?? await 등록.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: 키바꾸기(공개키),
      });
    const j = 구독.toJSON();
    return await 저장하기(
      supabase.from("푸시구독").upsert(
        { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth },
        { onConflict: "endpoint" }),
      "알림 등록을 저장하지 못했습니다");
  } catch (e) {
    알리기("알림을 켜지 못했습니다. (" + (e.message ?? e) + ")");
    return false;
  }
}

/** 이 폰(이 브라우저)의 구독. 없으면 null. 다른 폰의 구독은 DB 에만 있다 */
export async function 이폰구독() {
  if (!("serviceWorker" in navigator)) return null;
  const 등록 = await navigator.serviceWorker.getRegistration();
  return 등록 ? await 등록.pushManager.getSubscription() : null;
}

/**
 * 이 폰의 알림을 끈다. DB 의 구독 줄을 먼저 지운다 — 그래야 서버가 더 보내지 않는다.
 * 브라우저 쪽 구독 해지는 실패해도 괜찮다 (DB 에 없으면 아무도 보내지 않는다)
 */
export async function 알림끄기() {
  const 구독 = await 이폰구독();
  if (!구독) return true;
  const 됐나 = await 저장하기(
    supabase.from("푸시구독").delete().eq("endpoint", 구독.endpoint),
    "알림을 끄지 못했습니다");
  if (!됐나) return false;
  try { await 구독.unsubscribe(); } catch (_) { /* DB 에서 지웠으니 더 오지 않는다 */ }
  return true;
}
