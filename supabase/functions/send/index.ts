// 시각이 된 알림만 보낸다. **이 함수는 배달꾼일 뿐이다** —
// 무엇을 언제 보낼지는 브라우저가 `보낼알림` 표에 미리 적어 둔다 (설계서 3).
//
// Supabase 대시보드에만 두지 말고 여기서 고친 뒤 붙여넣어 Deploy 한다.
// 0단계에서 막혔던 네 가지가 모두 이 파일 안에 녹아 있다 (docs/PWA-0단계-결과.md).
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush";

/** base64url → 바이트 */
function 바이트로(글: string): Uint8Array {
  const s = 글.replace(/-/g, "+").replace(/_/g, "/");
  const 채운것 = s + "=".repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(채운것), (c) => c.charCodeAt(0));
}

/** 바이트 → base64url */
function 글자로(바이트: Uint8Array): string {
  return btoa(String.fromCharCode(...바이트))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * 원시 base64url 키를 JWK 로 바꾼다.
 *
 * **`importVapidKeys` 는 JWK 객체를 받는다** — 원시 base64url 을 주면
 * `importKey ... can not be converted to a dictionary` 로 거부한다(0단계 2번).
 * 공개키는 65바이트 비압축 점 `0x04 || X || Y` 이고, 비밀키는 32바이트 `d` 다.
 * Secrets 는 원시 base64url 로 두고 여기서 바꾼다
 */
function 열쇠모양(공개: string, 비밀: string) {
  const p = 바이트로(공개);
  if (p.length !== 65 || p[0] !== 0x04) {
    throw new Error(`VAPID_PUBLIC 이 65바이트 비압축 점이 아닙니다 (${p.length}바이트)`);
  }
  return {
    publicKey: { kty: "EC", crv: "P-256", x: 글자로(p.slice(1, 33)), y: 글자로(p.slice(33)) },
    privateKey: {
      kty: "EC", crv: "P-256", d: 글자로(바이트로(비밀)),
      x: 글자로(p.slice(1, 33)), y: 글자로(p.slice(33)),
    },
  };
}

/** 오류를 끝까지 풀어 본다. `String(e)` 로 찍으면 `[object Object]` 만 남는다(0단계 4번) */
function 풀기(e: unknown) {
  if (e instanceof Error) return { 이름: e.name, 말: e.message };
  try { return JSON.parse(JSON.stringify(e)); } catch { return String(e); }
}

/** 이 주소는 끝났다는 뜻. 지워야 한다 — 안 지우면 영영 실패만 쌓인다 */
const 끝난것 = [404, 410];

Deno.serve(async () => {
  const 기록: unknown[] = [];
  try {
    // **Edge Function 은 `service_role` 로 접속한다.** 표마다 grant 가 있어야 한다(0단계 1번)
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const 지금 = new Date().toISOString();
    const { data: 보낼것, error: e1 } = await db.from("보낼알림")
      .select("id,주인,표제어").eq("보냈나", false).lte("보낼시각", 지금)
      .order("보낼시각").limit(50);
    if (e1) throw e1;
    기록.push(`보낼 것 ${보낼것?.length ?? 0}개`);
    if (!보낼것?.length) {
      return new Response(JSON.stringify({ 결과: "성공", 기록 }),
        { headers: { "content-type": "application/json" } });
    }

    const 열쇠 = await webpush.importVapidKeys(
      열쇠모양(Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!),
      { extractable: false },
    );
    // **`new ApplicationServer(...)` 가 아니라 `await ApplicationServer.new(...)` 다.**
    // VAPID 키(ECDSA)와 본문 암호화 키(ECDH)는 다른 것이고, `.new()` 가 ECDH 를
    // 만들어 준다. 생성자를 직접 부르면 암호화에서 터진다(0단계 3번)
    const 보내는이 = await webpush.ApplicationServer.new({
      contactInformation: Deno.env.get("VAPID_SUBJECT")!,
      vapidKeys: 열쇠,
    });

    // 사람마다 구독을 한 번만 읽는다
    const 구독갈피 = new Map<string, Array<Record<string, string>>>();
    for (const 줄 of 보낼것) {
      if (구독갈피.has(줄.주인)) continue;
      const { data } = await db.from("푸시구독").select("*").eq("주인", 줄.주인);
      구독갈피.set(줄.주인, data ?? []);
    }

    for (const 줄 of 보낼것) {
      let 하나라도 = false;
      for (const s of 구독갈피.get(줄.주인) ?? []) {
        try {
          const 받는이 = 보내는이.subscribe({
            endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth },
          });
          await 받는이.pushTextMessage(
            JSON.stringify({ 단어: 줄.표제어, 본문: "" }), {});
          하나라도 = true;
        } catch (e2) {
          const 코드 = (e2 as { response?: { status?: number } })?.response?.status;
          if (코드 && 끝난것.includes(코드)) {
            await db.from("푸시구독").delete().eq("id", s.id);
            기록.push({ 끝난구독지움: s.endpoint.slice(0, 30), 코드 });
          } else {
            기록.push({ 한곳실패: s.endpoint.slice(0, 30), 까닭: 풀기(e2) });
          }
        }
      }
      // **보낸 뒤에 표시한다.** 미리 표시하면 실패했을 때 그 단어가 영영 안 온다
      if (하나라도) {
        await db.from("보낼알림").update({ 보냈나: true }).eq("id", 줄.id);
        기록.push("보냄: " + 줄.표제어);
      }
    }

    return new Response(JSON.stringify({ 결과: "성공", 기록 }),
      { headers: { "content-type": "application/json" } });
  } catch (e) {
    기록.push({ 오류: 풀기(e) });
    return new Response(JSON.stringify({ 결과: "실패", 기록 }),
      { status: 500, headers: { "content-type": "application/json" } });
  }
});
