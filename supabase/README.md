# Supabase 쪽 — 표와 함수

여기 있는 것은 **대시보드에 붙여넣는 원본**이다. 0단계에서는 함수가 대시보드에만 있어서
저장소에 사본이 없었다. 이제 여기서 고친 뒤 붙여넣는다.

## Edge Function `send`

`functions/send/index.ts` 를 Supabase ▸ Edge Functions ▸ `send` 에 붙여넣고 Deploy 한다.

**그 함수의 Verify JWT 는 꺼 둔다.** 아래 주기 작업은 publishable 키(`sb_publishable_…`)로
부르는데, 이 키는 JWT 가 아니라서 켜 두면 함수가 돌기 전에 401 로 막힌다
([Supabase 문서](https://supabase.com/docs/guides/functions/auth)). 이 함수는 시각이 된
알림을 보내기만 해서 누가 불러도 새는 것이 없다. 2026-12-01 끈 상태에서 200 을 확인했다.

필요한 Secrets (Supabase ▸ Edge Functions ▸ Secrets):

| 이름 | 값 |
|---|---|
| `VAPID_PUBLIC` | 공개키 (87글자 base64url) |
| `VAPID_PRIVATE` | 비밀키 (base64url) |
| `VAPID_SUBJECT` | `mailto:` 뒤에 연락용 이메일 주소 |

`SUPABASE_URL` 과 `SUPABASE_SERVICE_ROLE_KEY` 는 Supabase 가 알아서 넣어 준다.

## 주기 작업 — 5분마다 `send` 를 부른다

SQL Editor 에서 한 번 돌린다. `<ANON 키>` 에는 publishable 키를 넣는다.

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('알림보내기', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://wgtnitpeebwybgagmvjz.supabase.co/functions/v1/send',
    headers := '{"Content-Type":"application/json","Authorization":"Bearer <ANON 키>"}'::jsonb
  );
$$);
```

확인: `select jobname, schedule, active from cron.job;` 에 `알림보내기` 가 보인다.
다시 깔 때는 먼저 `select cron.unschedule('알림보내기');` 를 한다.

## `service_role` 권한을 빼먹지 말 것

Edge Function 은 `service_role` 로 들어온다. 0단계에서 이것을 빠뜨려 막혔다.

```sql
grant select, update on public.보낼알림 to service_role;
grant select, delete on public.푸시구독 to service_role;
```

`delete` 가 필요한 이유: 애플 푸시 서버가 404/410 을 주면 그 구독은 끝난 것이라
함수가 지운다. 안 지우면 영영 실패만 쌓인다.
