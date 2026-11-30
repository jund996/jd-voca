// node 로 시험을 돈다: `node js/시험/돌리기.js` (저장소 맨 위에서)
// 브라우저 test.html 과 같은 시험 파일을 쓴다. 실패가 있으면 종료 코드 1
import "./간격반복.시험.js";
import "./복습큐.시험.js";
import "./알림시각.시험.js";
import "./보낼알림.시험.js";
import "./통계.시험.js";
import "./시트.시험.js";
import "./단어장규칙.시험.js";
import "./우선.시험.js";
import "./단어찾기.시험.js";
import "./내보내기.시험.js";
import { 결과 } from "./시험틀.js";

const r = 결과();
console.log(r.글);
process.exitCode = r.실패 ? 1 : 0;
