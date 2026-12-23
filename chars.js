// 용지의 칸 번호. 순서가 용지의 칸 번호이므로 바꾸지 않는다(바꾸면 전에 인쇄한 용지를 못 읽는다).
const CELLS = [
 {
  "name": "필수 한글",
  "chars": "가간같걘고곬과괆굡깐꺄꾸꿰뀐끊끝내넣녘누눠는늦늰다닭된뒤드듣때떻뚜뚫뛴띄람려로록뢨뤄명몇모몫못뫄뫈미버벧보볶봐봤빠뺀뽑뾔뿌샷세소쇄쉑슐싻써쏢쏵쓰씌아앉않앞없와요월읊읔잃장쟤좋주중줘줬짜짧쪼쫓쫘쫙찾초최췄측치캡콰콱큐큼키톈톺톼퇀트티팎패포퐈퐝플핥혜호화확훑흙"
 },
 {
  "name": "숫자·영어",
  "chars": "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
 },
 {
  "name": "부호",
  "chars": "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"
 },
 {
  "name": "더 쓰면 좋은 한글",
  "chars": "것게경균그글기까나대도두들라른를리린마만면바받번본부분비사상서션수스시실안알어에여오올운으은을음의이인일임있자적전점정준지진크팀판편평표하한할해"
 }
];
const OFTEN = '.,?!~\'"()-:/', marks = [...CELLS[2].chars];
/** 화면에 보이고 쓰는 차례. 잘 안 쓰는 부호는 맨 뒤에 두고, 쓰라고 하지 않는다. */
export const SETS = [CELLS[0], CELLS[1], { name: '부호', chars: OFTEN }, CELLS[3], { name: '잘 안 쓰는 부호', chars: marks.filter((c) => !OFTEN.includes(c)).join('') }];
export const RARE = 4;
const group = (ch) => SETS.findIndex((s) => s.chars.includes(ch));
export const ALL = CELLS.flatMap((s) => [...s.chars].map((ch) => ({ ch, k: group(ch), id: ch.codePointAt(0).toString(16) })));
