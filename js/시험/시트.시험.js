// iOS 앱의 GoogleSheetTests.swift · SheetSyncServiceTests.swift 를 옮겼다.
// 거기서 이미 잡힌 결함들(\r\n, 따옴표 안 쉼표, 뒤쪽 gid, 로그인 HTML)이 여기서도 잡혀야 한다.
import { 확인, 같나, 묶음 } from "./시험틀.js";
import {
  csv주소, csv해석, 문장들, 머리글줄인가, 단어행들, 자료있나, 시트읽기,
  로그인페이지인가, 원문받아오기, 자료합치기, 담기계획, 안내문구, 시트오류, 오류글,
} from "../시트.js";
import { goodgirl시트 } from "./goodgirl시트.js";

const 던지나 = (f) => { try { f(); return false; } catch (e) { return e instanceof 시트오류; } };

묶음("시트 주소");

같나("주소창 주소를 CSV 주소로 바꾼다",
  csv주소("https://docs.google.com/spreadsheets/d/15mhNocedzgFY-JcXPuZ_xdAppBa5FBH7qV436DiniqI/edit?gid=0#gid=0"),
  "https://docs.google.com/spreadsheets/d/15mhNocedzgFY-JcXPuZ_xdAppBa5FBH7qV436DiniqI/export?format=csv&gid=0");
확인("보고 있던 탭(뒤의 #gid)의 번호를 쓴다",
  csv주소("https://docs.google.com/spreadsheets/d/abc123/edit?gid=0#gid=987654").endsWith("gid=987654"));
확인("gid 가 없으면 첫 탭으로 본다",
  csv주소("https://docs.google.com/spreadsheets/d/abc123/edit").endsWith("gid=0"));
같나("웹에 게시한 주소는 손대지 않는다",
  csv주소("https://docs.google.com/spreadsheets/d/e/2PACX-abc/pub?gid=0&single=true&output=csv"),
  "https://docs.google.com/spreadsheets/d/e/2PACX-abc/pub?gid=0&single=true&output=csv");
확인("구글 시트가 아니면 거절한다", ["", "그냥 글자", "https://naver.com/abc",
  "https://example.com/spreadsheets/d/abc/edit"].every((s) => 던지나(() => csv주소(s))));
확인("앞뒤 공백은 다듬는다",
  csv주소("  https://docs.google.com/spreadsheets/d/abc123/edit?gid=5  ").includes("/abc123/export"));

묶음("CSV 읽기");

같나("따옴표 안의 쉼표는 문장을 자르지 않는다",
  csv해석('"안녕하세요, 반갑습니다","Hello, nice to meet you"\n'),
  [["안녕하세요, 반갑습니다", "Hello, nice to meet you"]]);
같나("따옴표 안의 줄바꿈도 한 칸이다", csv해석('"첫 줄\n둘째 줄",영어\n')[0][0], "첫 줄\n둘째 줄");
같나("두 겹 따옴표는 따옴표 한 글자다",
  csv해석('"그가 ""안녕"" 이라고 했다",he said hi\n')[0][0], '그가 "안녕" 이라고 했다');
같나("윈도우 줄바꿈도 읽는다", csv해석("가,a\r\n나,b\r\n"), [["가", "a"], ["나", "b"]]);
같나("빈 시트는 빈 표가 된다", csv해석(""), []);

묶음("문장 시트");

const 문 = (csv) => 문장들(csv해석(csv), 3);
같나("첫 칸이 앞면, 둘째 칸부터 뒷면", 문("저는 학생입니다,I am a student\n"),
  [{ 한글: "저는 학생입니다", 영어들: ["I am a student"] }]);
같나("뒷면을 여러 개 담는다", 문("고맙습니다,Thank you,Thanks a lot,I appreciate it\n")[0].영어들,
  ["Thank you", "Thanks a lot", "I appreciate it"]);
같나("뜻은 최대 3개까지만", 문("네,yes,yeah,yep,sure,okay\n")[0].영어들.length, 3);
같나("제목 줄은 건너뛴다", 문("한글,영어\n저는 학생입니다,I am a student\n").map((s) => s.한글),
  ["저는 학생입니다"]);
같나("제목이 없는 시트도 첫 줄을 잃지 않는다",
  문("저는 학생입니다,I am a student\n고맙습니다,Thank you\n").length, 2);
같나("빈 줄과 한쪽만 채운 줄은 건너뛴다", 문("가,a\n\n,b\n나,\n다,c\n,,\n").map((s) => s.한글),
  ["가", "다"]);
같나("앞뒤 공백은 다듬어 담는다", 문("  고맙습니다  ,  Thank you  \n"),
  [{ 한글: "고맙습니다", 영어들: ["Thank you"] }]);
같나("같은 앞면이 두 번 나오면 처음 것만", 문("고맙습니다,Thank you\n고맙습니다,Thanks\n"),
  [{ 한글: "고맙습니다", 영어들: ["Thank you"] }]);

// 사용자의 시트에서 2026-08-10 그대로 받아온 내용 (iOS 시험과 같다)
const 실제문장시트 = `한글,영문
이거 제가 한번 확인해보고 다시 말씀드릴게요.,Let me look into it and get back to you.
지금까지 진행된 상황 간단히 공유할게요.,Let me give you a quick update.
이 부분은 다른 의견도 있을 수 있을 것 같아요.,I think there might be a different take on this.
우선 이거부터 하는 게 좋을 것 같아요.,I think we should focus on this first.
정확한 원인을 찾으려면 데이터를 좀 더 봐야 할 것 같아요.,I think we need to dig into the data a bit more.`;
확인("실제 문장 시트를 다섯 개로 읽는다", (() => {
  const s = 문(실제문장시트);
  return s.length === 5 && s[0].한글 === "이거 제가 한번 확인해보고 다시 말씀드릴게요."
    && s.every((x) => x.영어들.length === 1);
})());
확인("머리글 '한글,영문' 을 알아본다", 머리글줄인가(["한글", "영문"]));
확인("머리글 '영어,뜻1,뜻2' 도 알아본다", 머리글줄인가(["영어", "뜻1", "뜻2"]));

묶음("단어 시트 (머리글로 칸을 알아본다)");

const 자료있는시트 = `영어,뜻1,뜻2,발음,빈도,연어,예문,유사어
conjecture,"[명사] 추측, 억측","[동사] 추측하다",kənˈdʒektʃər,3,pure conjecture → 순전한 억측 | a matter of conjecture → 추측의 영역,His theory is based on conjecture. → 그의 이론은 추측에 근거한다.,"speculation, guess, supposition"
gist,[명사] 요지[골자],,dʒɪst,4,get the gist → 요지를 파악하다,I got the gist of it. → 요지는 알아들었다.,"essence, point"`;
확인("머리글로 칸을 알아본다", (() => {
  const [c] = 단어행들(csv해석(자료있는시트));
  return c.표제어 === "conjecture" && JSON.stringify(c.뜻들) === '["[명사] 추측, 억측","[동사] 추측하다"]'
    && c.발음 === "kənˈdʒektʃər" && c.빈도 === 3
    && JSON.stringify(c.유사어) === '["speculation","guess","supposition"]';
})());
확인("연어와 예문을 화살표로 가른다", (() => {
  const [c] = 단어행들(csv해석(자료있는시트));
  return c.연어.length === 2 && c.연어[0].영어 === "pure conjecture" && c.연어[0].한국어 === "순전한 억측"
    && c.예문[0].영어 === "His theory is based on conjecture." && c.예문[0].한국어 === "그의 이론은 추측에 근거한다.";
})());
확인("화살표는 왼쪽에서 한 번만 가른다", (() => {
  const [x] = 단어행들(csv해석("영어,뜻,예문\nx,뜻,A → B → C"));
  return x.예문[0].영어 === "A" && x.예문[0].한국어 === "B → C";
})());
확인("-> 도 화살표로 받는다", 단어행들(csv해석("영어,뜻,예문\nx,뜻,A -> B"))[0].예문[0].한국어 === "B");
확인("빈 자료 칸은 자료 없음으로 본다",
  !자료있나(단어행들(csv해석("영어,뜻,발음,빈도,연어,예문,유사어\nx,뜻,,,,,"))[0]));
확인("빈도가 1~5 밖이면 버린다", (() => {
  const r = 단어행들(csv해석("영어,뜻,빈도\nx,뜻,9\ny,뜻,0\nz,뜻,4"));
  return r[0].빈도 === null && r[1].빈도 === null && r[2].빈도 === 4;
})());
같나("머리글이 없으면 단어 시트가 아니다", 단어행들(csv해석("가나다,abc\n라마바,def")), null);
같나("뜻이 없는 줄은 건너뛴다", 단어행들(csv해석("영어,뜻\nx,\ny,뜻있음")).map((r) => r.표제어), ["y"]);
같나("뜻은 최대 3개", 단어행들(csv해석("영어,뜻1,뜻2,뜻3,뜻4\nx,ㄱ,ㄴ,ㄷ,ㄹ"))[0].뜻들, ["ㄱ", "ㄴ", "ㄷ"]);

묶음("실제 공유 시트 (goodgirl)");

const 실제 = 단어행들(csv해석(goodgirl시트));
같나("여덟 단어가 순서대로 읽힌다", 실제.map((r) => r.표제어),
  ["bickering", "certainly", "conjecture", "gist", "patriarchy", "retaliation", "squat-piss", "tentatively"]);
확인("certainly 의 자료가 다 들어온다", (() => {
  const c = 실제.find((r) => r.표제어 === "certainly");
  return c.뜻들.length === 2 && c.발음 === "ˈsɜːrtnli" && c.빈도 === 5 && c.연어.length === 2
    && c.연어[1].한국어 === "절대 아니다" && c.예문.length === 1
    && JSON.stringify(c.유사어) === '["definitely","surely","undoubtedly"]';
})());
확인("쉼표가 든 예문이 따옴표 안에서 안 잘린다", (() => {
  const c = 실제.find((r) => r.표제어 === "conjecture");
  return c.예문[0].영어 === "His theory is based on conjecture, not evidence."
    && c.예문[0].한국어 === "그의 이론은 증거가 아니라 추측에 근거한다.";
})());
확인("squat-piss 는 빈도만 있고 연어·예문·유사어가 비었다", (() => {
  const s = 실제.find((r) => r.표제어 === "squat-piss");
  return !s.연어.length && !s.예문.length && !s.유사어.length && s.빈도 === 1 && s.뜻들.length === 1;
})());
같나("시트읽기는 단어 시트로 본다", 시트읽기(goodgirl시트).종류, "단어");
같나("머리글 없는 시트는 문장 시트로 본다", 시트읽기("가,a\n나,b").행들.map((r) => r.표제어), ["가", "나"]);
확인("읽을 것이 없으면 실패한다 (0개 성공으로 말하지 않는다)",
  던지나(() => 시트읽기("")) && 던지나(() => 시트읽기("영어,뜻\nx,")));

묶음("공개하지 않은 시트");

확인("로그인 화면이 오면 알아챈다",
  로그인페이지인가('<!DOCTYPE html><style nonce="x">body{}</style><div>Google 계정에 로그인하십시오.</div>')
  && 로그인페이지인가("<html><body>sign in</body></html>")
  && !로그인페이지인가("저는 학생입니다,I am a student\n"));

const 가짜응답 = (status, 글) => async () => ({ status, ok: status >= 200 && status < 300, text: async () => 글 });
const 실패글 = async (가져오기) => {
  try { await 원문받아오기("https://docs.google.com/spreadsheets/d/abc/edit", 가져오기); return null; }
  catch (e) { return e.message; }
};
같나("200 인데 HTML 이면 공유를 바꾸라고 말한다", await 실패글(가짜응답(200, "<!doctype html><p>로그인")), 오류글.볼수없다);
같나("403 이면 공유를 바꾸라고 말한다", await 실패글(가짜응답(403, "")), 오류글.볼수없다);
같나("CSV 면 그대로 돌려준다",
  await 원문받아오기("https://docs.google.com/spreadsheets/d/abc/edit", 가짜응답(200, "a,b")), "a,b");

묶음("자료 합치기 — 빈 칸은 기존 것을 지우지 않는다");

const 기존자료 = { 연어: [{ 영어: "x y", 한국어: "ㄱ" }], 예문: [{ 영어: "E", 한국어: "ㅇ" }], 유사어: ["s"], 빈도: 2 };
같나("빈도만 찬 줄은 빈도만 바꾼다 (iOS 는 예문까지 지웠다)",
  자료합치기(기존자료, { 연어: [], 예문: [], 유사어: [], 빈도: 1 }),
  { ...기존자료, 빈도: 1 });
같나("자료가 다 빈 줄은 아무것도 안 바꾼다", 자료합치기(기존자료, { 연어: [], 예문: [], 유사어: [], 빈도: null }), null);
같나("같은 내용이면 바뀐 것 없음", 자료합치기(기존자료, { ...기존자료 }), null);
같나("자료가 없던 단어에는 찬 칸만 붙인다",
  자료합치기(null, { 연어: [], 예문: [{ 영어: "E2", 한국어: "" }], 유사어: [], 빈도: null }),
  { 예문: [{ 영어: "E2", 한국어: "" }] });

묶음("담기 계획 — 진도는 절대 건드리지 않는다");

const 행 = (표제어, 뜻들, 더 = {}) => ({ 표제어, 뜻들, 발음: null, 빈도: null, 연어: [], 예문: [], 유사어: [], ...더 });
const 기존 = [
  { id: 1, 표제어: "Gist", 뜻들: ["요지"], 발음: null, 자료: null, 단어장ids: [7] },
  { id: 2, 표제어: "certainly", 뜻들: ["틀림없이"], 발음: "옛발음", 자료: null, 단어장ids: [3] },
  { id: 3, 표제어: "old", 뜻들: ["늙은"], 발음: null, 자료: null, 단어장ids: [7] },
  { id: 4, 표제어: "gone", 뜻들: ["간"], 발음: null, 자료: null, 단어장ids: [7], 지움: true },
];
const 계획 = 담기계획({ 기존단어들: 기존, 단어장id: 7, 행들: [
  행("gist", ["요지"]),
  행("certainly", ["틀림없이", "물론"], { 발음: "새발음" }),
  행("new", ["새"], { 빈도: 3 }),
  행("NEW", ["또"]),
]});
같나("대소문자만 다르면 같은 단어 — 그대로", 계획.셈.그대로, 1);
같나("다른 단어장에 있던 단어는 소속을 더한다", 계획.소속더할것, [2]);
같나("뜻은 갱신하고, 발음은 이미 있으면 남긴다", 계획.고칠것, [{ id: 2, 바꿀값: { 뜻들: ["틀림없이", "물론"] } }]);
같나("새 단어는 한 번만 만든다 (같은 시트의 NEW 는 건너뜀)", 계획.새것.map((w) => w.표제어), ["new"]);
같나("새 단어에 자료를 붙인다", 계획.새것[0].자료, { 빈도: 3 });
같나("시트에 없는 단어(old)는 세기만 한다 — 지운 단어(gone)는 안 센다", 계획.셈.시트에없음, 1);
확인("고칠값에 진도 칸이 하나도 없다", 계획.고칠것.every((g) =>
  Object.keys(g.바꿀값).every((k) => ["뜻들", "발음", "자료"].includes(k))));
같나("발음이 비어 있으면 채운다",
  담기계획({ 기존단어들: [{ id: 9, 표제어: "a", 뜻들: ["ㄱ"], 발음: null, 자료: null, 단어장ids: [7] }],
    단어장id: 7, 행들: [행("a", ["ㄱ"], { 발음: "ə" })] }).고칠것,
  [{ id: 9, 바꿀값: { 발음: "ə" } }]);
확인("두 번 돌려도 같은 결과 (이미 담긴 뒤에는 그대로만 나온다)", (() => {
  const 담긴 = [{ id: 1, 표제어: "a", 뜻들: ["ㄱ"], 발음: null, 자료: { 빈도: 2 }, 단어장ids: [7] }];
  const r = 담기계획({ 기존단어들: 담긴, 단어장id: 7, 행들: [행("a", ["ㄱ"], { 빈도: 2 })] });
  return !r.새것.length && !r.고칠것.length && !r.소속더할것.length && r.셈.그대로 === 1;
})());

묶음("안내 문구");

같나("가져온 결과를 사람 말로", 안내문구({ 새로넣음: 5, 뜻고침: 0, 그대로: 0, 자료붙임: 0, 시트에없음: 0 }, true),
  "새 문장 5개.");
확인("시트에서 지운 것은 남겼다고 알린다", (() => {
  const 글 = 안내문구({ 새로넣음: 1, 뜻고침: 2, 그대로: 3, 자료붙임: 4, 시트에없음: 5 });
  return 글.includes("새 단어 1개") && 글.includes("고친 단어 2개") && 글.includes("그대로 3개")
    && 글.includes("4개에 붙였습니다") && 글.includes("5개는 진도를 지키려고");
})());
같나("아무것도 없으면 그렇다고 말한다", 안내문구({ 새로넣음: 0, 뜻고침: 0, 그대로: 0, 자료붙임: 0, 시트에없음: 0 }),
  "가져올 단어가 없었습니다.");
