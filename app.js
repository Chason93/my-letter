import { SETS, ALL, RARE } from './chars.js?v=2';
import { CHO, JUNG, JONG, isHan, split, box, segment, Hand, ink, toPath } from './core.js';
import { drawSheet, readPhoto, SHEET, perPage } from './sheet.js';
import { imagesToPdf } from './pdf.js';
import { PAGE, PAPERS, Pen, chars, wrap, layout, paper, drawPage } from './letter.js';
import { readText } from './readfile.js';
import { linkOf, isLink, readLink } from './link.js';

const $ = (id) => document.getElementById(id), KEY = 'my-letter-v1', DRAFT = 'my-letter-draft-v1', BAD = 1.0, NS = 'http://www.w3.org/2000/svg';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const svg = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const jongsung = (ch) => { const t = ch.codePointAt(0) - 0xac00; return t < 0 || t > 11171 ? /[0136-8LMNRlmnr]$/.test(ch) : t % 28 > 0; }, eul = (ch) => (jongsung(ch) ? '을' : '를');

// ── 저장 ──────────────────────────────────────────
let glyphs = new Map(), thick = 22, thickSet = false, hand = new Hand(new Map(), 22), pen = new Pen(null), canSave = true;
const pack = (o) => ({ s: o.strokes, ...(o.parts ? { p: o.parts, q: o.q, c: o.cut, e: +o.cost.toFixed(3) } : {}), ...(o.photo ? { ph: 1 } : {}), ...(o.edge ? { ed: 1 } : {}), ...(o.ok ? { ok: 1 } : {}) });
const strokesOk = (s, most = 80) => Array.isArray(s) && s.length <= most && s.every((q) => Array.isArray(q) && q.length && q.length < 3000 && q.every((p) => Array.isArray(p) && p.length >= 2 && p.every((n) => Number.isFinite(n) && Math.abs(n) < 5000)));
function unpack(d) {
  const out = new Map(); if (!d || typeof d.glyphs !== 'object' || !d.glyphs) return null;
  for (const [ch, o] of Object.entries(d.glyphs)) {
    if ([...ch].length !== 1 || ch.length !== 1 || !o || !strokesOk(o.s) || !o.s.length) continue; const g = { strokes: o.s, photo: !!o.ph, edge: !!o.ed, ok: !!o.ok };
    if (isHan(ch)) { const need = split(ch)[2] ? 3 : 2; if (Array.isArray(o.p) && o.p.length >= need && o.p.every((p) => strokesOk(p)) && o.p.slice(0, need).every((p) => p.length) && Array.isArray(o.q) && o.q.length === 3 && o.q.every(Number.isFinite)) Object.assign(g, { parts: o.p, q: o.q, cut: Number(o.c) || 0, cost: Number(o.e) || 0 }); else analyse(ch, g); }
    out.set(ch, g);
  }
  return out;
}
const dump = () => ({ app: 'my-letter', v: 1, thick, thickSet, glyphs: Object.fromEntries([...glyphs].map(([c, o]) => [c, pack(o)])) });
function save() { try { localStorage.setItem(KEY, JSON.stringify(dump())); canSave = true; } catch { canSave = false; $('keepbox').open = true; $('keeplog').textContent = '이 브라우저에 저장하지 못했어요. 창을 닫기 전에 글씨 파일로 저장해 주세요.'; } }
function analyse(ch, g) { delete g.parts; if (!isHan(ch)) return g; const r = segment(ch, g.strokes, !g.photo); if (r) Object.assign(g, { parts: r.parts, q: r.q, cut: r.cut, cost: r.cost }); return g; }
function rebuild() { hand = new Hand(glyphs, thick); pen = new Pen(glyphs.size ? hand : null); }

// ── 다시 볼 글자 ───────────────────────────────────
function trouble(ch) {
  const g = glyphs.get(ch); if (!g) return ''; if (isHan(ch) && !g.parts) return '획이 모자라 나누지 못했어요. 초성·중성·받침을 떼어 다시 써 주세요.'; if (g.ok) return '';
  const b = box(g.strokes), h = b[3] - b[1], w = b[2] - b[0]; if (g.edge || b[0] < 6 || b[1] < 6 || b[2] > 994 || b[3] > 994) return '칸 끝에 닿아 잘렸을 수 있어요.';
  if (isHan(ch)) { if (g.cost > BAD) return '다른 글자로 읽힐 수 있어요. 나눈 모습을 보고 고치거나 다시 써 주세요.'; if (hand.han.length > 7 && Math.max(h, w) < hand.h * 0.5) return '다른 글자보다 많이 작아요.'; } return '';
}

// ── 화면에 쓰기 ─────────────────────────────────────
const MINE = SETS.length, rare = [...SETS[RARE].chars]; let list = SETS.flatMap((s, k) => (k === RARE ? [] : [...s.chars])), todo = null, back = false, cur = list[0], strokes = [], live = null, pid = null, penSeen = false, fixing = false, timer = 0;
const queue = () => todo || (rare.includes(cur) ? rare : list), setOf = (ch) => ALL.find((a) => a.ch === ch)?.k ?? MINE, setName = (k) => SETS[k]?.name || '더 쓴 글자', custom = () => [...glyphs.keys()].filter((c) => setOf(c) === MINE);
const d = (s) => (s.length === 1 ? `M${s[0][0]} ${s[0][1]}h.1` : 'M' + s.map((p) => `${p[0]} ${p[1]}`).join('L'));
function drawInk() {
  const g = $('ink'); g.replaceChildren(); const o = glyphs.get(cur);
  if (fixing && o?.parts) { o.parts.forEach((ss, k) => ss.forEach((s, i) => { g.append(svg('path', { d: d(s), class: 'ln s' + k, 'stroke-width': thick })); const h = svg('path', { d: d(s), class: 'hit' }); h.addEventListener('click', () => move(k, i)); g.append(h); })); return; }
  for (const s of live ? [...strokes, live] : strokes) g.append(svg('path', { d: d(s), class: 'ln', 'stroke-width': thick }));
}
/** 색이 틀린 획을 누르면 초성 → 중성 → 받침으로 옮긴다 */
function move(k, i) { const o = glyphs.get(cur), n = split(cur)[2] ? 3 : 2, parts = o.parts.map((p) => [...p]); const [s] = parts[k].splice(i, 1); parts[(k + 1) % n].push(s); o.parts = parts; const whole = parts.slice(0, n).every((p) => p.length); if (whole) { o.q = [0, 0, 0]; o.cut = 0; o.cost = 0; o.ok = true; o.half = false; } else o.half = true; drawInk(); if (whole) { rebuild(); save(); status(); refresh(); } else note('색마다 획이 하나는 있어야 해요. 이어서 눌러 주세요.', true); }
function note(t, warn) { $('note').textContent = t; $('note').classList.toggle('warn', !!warn); }
function status(prefix) { const t = trouble(cur), g = glyphs.get(cur); note(t || prefix || (g ? '저장했어요.' : ''), !!t); $('fixrow').hidden = !(isHan(cur) && g?.parts); $('keep').hidden = !t || !g?.parts; $('undo').disabled = $('clear').disabled = !strokes.length || fixing; }
/** 쓰던 글자를 저장한다. 바뀐 것이 있을 때만 */
let dirty = false;
function commit() {
  clearTimeout(timer); if (!dirty) return; dirty = false; if (strokes.length) glyphs.set(cur, analyse(cur, { strokes: strokes.map((s) => s.map((p) => [...p])) })); else glyphs.delete(cur); rebuild(); save(); paintCell(cur); refresh();
}
function changed() { dirty = true; drawInk(); nowSoon(); $('undo').disabled = $('clear').disabled = !strokes.length; note(''); clearTimeout(timer); timer = setTimeout(() => { const c = cur; commit(); if (c === cur) status(); }, 1100); }
function show(ch, prefix) {
  const old = cur; cur = ch; fixing = false; live = null; strokes = (glyphs.get(ch)?.strokes || []).slice(); $('want').textContent = ch; const q = queue(), k = setOf(ch), mine = todo || (k === MINE ? custom() : [...SETS[k].chars]), i = mine.indexOf(ch) + 1;
  $('where').textContent = `${todo ? (back ? '고쳐 쓰는 글자' : '부족한 글자') : setName(k)}${i ? ` ${i} / ${mine.length}` : ''}`; setFix(false); drawInk(); status(prefix); $('prev').disabled = q.indexOf(ch) <= 0; follow(ch); for (const c of [old, ch]) $('grid').querySelector(`[data-c="${c.codePointAt(0)}"]`)?.classList.toggle('now', c === ch); nowSoon();
}
function setFix(on) { fixing = on; $('fix').setAttribute('aria-pressed', on); $('fix').textContent = on ? '쓴 모습 보기' : '나눈 모습 보기'; $('legend').hidden = !on; }
function next() {
  commit(); const q = queue(), i = q.indexOf(cur), t = trouble(cur), before = t ? `방금 쓴 '${cur}': ${t}` : ''; let n = q.slice(i + 1).find((c) => !glyphs.has(c)) ?? q.find((c) => !glyphs.has(c)); if (n === cur) n = undefined;
  if (!n && todo) { const all = todo.every((c) => glyphs.has(c)), b = back; todo = null; back = false; show(cur); if (all && !t) note(b ? '고쳐 썼어요.' : '부족한 글자를 다 썼어요. 편지 쓰기에서 확인해 보세요.'); refresh(); if (b && !t) peek(); return; } n ??= (q === rare && list.find((c) => !glyphs.has(c))) || q[(i + 1) % q.length]; show(n); if (before) note(before, true);
}
function go(chs, fromPeek) { commit(); const s = [...new Set(chs)]; back = !!fromPeek; todo = back || s.length > 1 || !list.includes(s[0]) ? s : null; mode('pen'); if (location.hash !== '#write') location.hash = '#write'; show(s.find((c) => !glyphs.has(c)) || s[0]); requestAnimationFrame(() => $('p-pen').scrollIntoView({ block: 'start' })); }
const pt = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('box').getScreenCTM().inverse()), c = (v) => Math.max(0, Math.min(1000, Math.round(v))); return [c(p.x), c(p.y), e.pointerType === 'pen' && e.pressure ? Math.max(12, Math.round(e.pressure * 100)) : 50]; };
const B = $('box');
B.addEventListener('pointerdown', (e) => { if (e.pointerType === 'pen') penSeen = true; if (fixing || pid !== null || (penSeen && e.pointerType === 'touch') || e.button > 0) return; e.preventDefault(); clearTimeout(timer); pid = e.pointerId; try { B.setPointerCapture(pid); } catch {} live = [pt(e)]; drawInk(); nowCell(); });
B.addEventListener('pointermove', (e) => { if (e.pointerId !== pid || !live) return; const ev = e.getCoalescedEvents?.() || []; for (const x of ev.length ? ev : [e]) { const p = pt(x), q = live.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 4) live.push(p); } $('ink').lastElementChild?.setAttribute('d', d(live)); nowCell(); });
const end = (e) => { if (e.pointerId !== pid) return; pid = null; const s = live; live = null; if (!s) return; if (e.type === 'pointercancel') { drawInk(); return nowSoon(); } strokes.push(s); changed(); };
B.addEventListener('pointerup', end); B.addEventListener('pointercancel', end); for (const t of ['touchstart', 'touchmove', 'contextmenu', 'selectstart', 'dragstart']) B.addEventListener(t, (e) => { if (!fixing) e.preventDefault(); }, { passive: false });
$('undo').onclick = () => { strokes.pop(); changed(); }; $('clear').onclick = () => { strokes = []; changed(); }; $('next').onclick = next; $('prev').onclick = () => { commit(); const q = queue(), i = q.indexOf(cur); if (i > 0) show(q[i - 1]); };
$('fix').onclick = () => { commit(); const g = glyphs.get(cur); if (fixing && g?.half) { analyse(cur, g); g.half = false; } setFix(!fixing && !!glyphs.get(cur)?.parts); drawInk(); status(); }; $('keep').onclick = () => { const g = glyphs.get(cur); if (!g) return; g.ok = true; save(); status(); refresh(); };
$('thick').oninput = (e) => { thick = +e.target.value; thickSet = true; drawInk(); clearTimeout(thickT); thickT = setTimeout(() => { rebuild(); save(); paintGrid(); refresh(); }, 250); }; let thickT = 0;
$('size').onclick = () => { const s = $('boxwrap').classList.toggle('small'); $('size').setAttribute('aria-pressed', s); $('size').textContent = s ? '큰 칸' : '작은 칸'; };

// ── 쓰는 칸 아래 실시간 미리보기 ───────────────────────────
const WORDS = '가족 간식 같이 고마워 과자 구름 귤 그림 기쁨 까치 깨끗한 꼬마 꽃길 꾸준히 꿈 끝까지 나무 날씨 내일 너무 노래 놀이 눈사람 늦잠 다시 달빛 답장 대답 더욱 도시락 동네 된장 두근두근 뒤뜰 들판 따뜻한 딸기 때때로 떡볶이 또 뛰어 띄어 라면 레몬 로봇 루돌프 리본 마음 만남 말씀 매일 먼저 멋진 메모 며칠 모두 목소리 무지개 문득 뭐해 미소 바다 밖에 반가워 밥 배 별빛 보고 볶음밥 봄날 부엌 붉은 비밀 빛 빨래 빵 뺨 뻐꾸기 뽀뽀 뿌리 사랑 삶 새해 생일 서로 선물 설렘 세상 소원 손편지 수박 쉬어 스웨터 시간 싸움 쌓인 써요 쏟아 쑥 쓰다 씨앗 아침 앉아 않아 얇은 얘기 어제 언니 없어 여름 옆집 예쁜 오늘 옷 와요 왜 외투 요리 우리 원래 웬일 위로 유리 은하수 읊다 의자 이름 읽다 잃다 자주 잘 쟤 저녁 전화 점심 정말 제일 조금 좋아 주말 줘 쥐 즐거운 지금 짝꿍 짧은 쨍쨍 쪽지 쭉 찌개 차 창밖 책 처음 천천히 최고 추억 취미 친구 카드 커피 케이크 코 콩 쿠키 퀴즈 크리스마스 키 타다 태양 터널 토끼 통화 튀김 트리 티켓 파도 팥죽 펴다 편지 포근한 폭설 표 풀잎 피아노 하늘 함께 핥다 해 햇살 행복 허리 현관 형 호빵 화요일 환한 회사 횡단보도 후회 훨씬 휘파람 흙 희망 힘 걔 섞다 넋 값 몫 닭 여덟 곬 괜찮아 궤도 돼지 쇠 쌀 쾌청 꽤 봬요 뵙다 셔츠 교실 규칙 냐옹 뉴스 류 벼 뽑다 숲 닦다 겪다 낚시 맡다 뜻 낮 숯 부엌'.split(' ');
const MARKS = ['Merry Christmas', 'Happy New Year', 'Love', 'Quiz', 'Jazz', 'VIP', 'Kim', 'box', 'DGFUWXZ', 'fghjkqwv', '2026', '12/25', '38', '47', '정말?', '좋아요!', '안녕,', '끝.', '오전 8:00', '(하하)', '"응"', "'나'", '3~4', '우리-둘', '50%', 'a@b', '#1', '1+1=2', '꽃&별', '참;고', '5*2', '10^2', '[메모]', '{쪽지}', '<봄>', '$5', '가_나', '하나|둘', '`글`', '\\'];
let words = [], wordsFor = '', nowT = 0, nowF = 0; const jamo = (ch) => { const [c, v, f] = split(ch); return ['C' + c, 'V' + v, ...(f ? ['C' + f] : [])]; };
/** 쓰는 중인 획까지 넣은 폰트. 아직 글자가 덜 됐으면 다른 글자는 그대로 둔다 */
function tryHand() {
  if (!dirty) return [hand, !!glyphs.get(cur)]; const m = new Map(glyphs); if (!strokes.length) { m.delete(cur); return [new Hand(m, thick), false]; }
  const o = analyse(cur, { strokes: strokes.slice() }), whole = !isHan(cur) || (!!o.parts && o.cost <= BAD); if (!whole) return [hand, false]; m.set(cur, o); return [new Hand(m, thick), true];
}
const uses = (h, ch) => ch === cur || (isHan(cur) && isHan(ch) && !h.byCh.has(ch) && !!h.glyph(ch)?.comps?.some(([p]) => p.key.includes(cur)));
/** 아직 안 쓴 글자를 썼다고 치고 어느 글자가 바뀔지 본다(모양은 쓰지 않는다) */
function guess() { if (hand.byCh.has(cur)) return hand; const bar = (x, y, dx, dy) => [[[x, y, 50], [x + dx, y + dy, 50]]], parts = [bar(300, 250, 200, 0), bar(650, 200, 0, 300), split(cur)[2] ? bar(350, 700, 250, 0) : []]; return new Hand(new Map(glyphs).set(cur, { strokes: parts.flat(), parts, q: [0.3, 0.3, 0.3], cut: 0, cost: 0.4 }), thick); }
/** 지금 글자의 획이 들어가는 낱말을 고른다. 한번 고르면 그 자리에서 글자가 바뀌는 모습이 보이게 그대로 둔다 */
function pickWords(h, whole) {
  if (!isHan(cur)) { if (wordsFor !== cur) words = MARKS.filter((w) => w.includes(cur)).slice(0, 4); if (!words.length) words = [cur]; wordsFor = cur; return; }
  const hits = (g, w) => [...w].some((c) => uses(g, c)); if (wordsFor === cur && (!whole || words.some((w) => hits(h, w)))) return; const g = whole ? h : guess();
  const mine = new Set(jamo(cur)), near = WORDS.map((w) => [w, [...w].reduce((n, c) => n + (c === cur ? 9 : jamo(c).filter((j) => mine.has(j)).length), 0) / Math.sqrt(w.length)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([w]) => w), hit = near.filter((w) => hits(g, w)).slice(0, 5);
  if (hit.length < 2) { const more = [...SETS[0].chars, ...SETS[3].chars].filter((c) => c !== cur && jamo(c).some((j) => mine.has(j)) && uses(g, c)); hit.push(...more.slice(0, 3)); } if (!hit.length) hit.push(cur);
  words = [...new Set([...hit, ...near])].slice(0, 6); wordsFor = cur; $('nowline').scrollLeft = 0;
}
function canvas(c, w, h) { const r = Math.min(3, devicePixelRatio || 1); c.width = Math.round(w * r); c.height = Math.round(h * r); const g = c.getContext('2d'); g.scale(r, r); return g; }
/** 평소에 글자를 쓰는 자리의 가운데. 칸 한쪽에 치우쳐 써도 왼쪽 칸에서는 가운데에 보이게 한다 */
const usual = () => (hand.mid ??= hand.han.length > 4 ? [0, 1].map((k) => { const a = hand.han.map(([, o]) => { const b = box(o.strokes); return (b[k] + b[k + 2]) / 2; }).sort((x, y) => x - y); return a[a.length >> 1]; }) : [500, 500]);
/** 왼쪽 칸: 쓰는 동안에는 획을 바로 따라 그리고, 저장되면 폰트 모양으로 자리를 잡는다 */
function nowCell() {
  if (nowF) return; nowF = requestAnimationFrame(() => { nowF = 0; const c = $('nowC'), w = c.clientWidth, h = c.clientHeight; if (!w) return; const g = canvas(c, w, h), z = h * 0.72, ss = live ? [...strokes, live] : strokes;
    if ((live || dirty) && ss.length) { const K = hand.han.length > 4 ? Math.max(0.7, Math.min(2.2, hand.K)) : 1.15, [mx, my] = usual(); g.translate(w / 2, h / 2); g.scale(z / 1000, z / 1000); g.fillStyle = '#2441e6'; g.fill(new Path2D(toPath(ink(ss.map((s) => s.map((p) => [(p[0] - mx) * K, (my - p[1]) * K, p[2]])), Math.max(20, thick * K)), 1, -1, 0, 0))); }
    else if (glyphs.has(cur)) { const k = Math.min(1, (w - 8) / pen.width(cur, z)); pen.draw(g, cur, (w - pen.width(cur, z * k)) / 2, h / 2 + z * k * 0.33, z * k, '#2441e6'); } });
}
function nowSoon() { nowCell(); clearTimeout(nowT); nowT = setTimeout(nowWords, 30); }
async function nowWords() {
  if (pid !== null || $('p-pen').hidden) return; const [h, whole] = tryHand(), p = h === hand ? pen : new Pen(h.g.size ? h : null); pickWords(h, whole); const text = words.join('  '), n = nowT; await fallFont(text); if (n !== nowT || pid !== null) return; p.memo.forEach((o, c) => o.fall && p.memo.delete(c));
  const c = $('nowW'), H = $('nowline').clientHeight, z = H * 0.6, w = Math.ceil(p.width(text, z)) + 28; if (!H) return; c.style.width = w + 'px'; const g = canvas(c, w, H), blue = new Map(); let x = 14; c.setAttribute('aria-label', words.join(', '));
  for (const ch of chars(text)) { if (!blue.has(ch)) blue.set(ch, whole && uses(h, ch)); x = p.draw(g, ch, x, H / 2 + z * 0.33, z, blue.get(ch) ? '#2441e6' : '#14161d', null, '#bcc2d4'); }
}
// ── 종이 용지와 사진 ──────────────────────────────────
const blob = (c, type, q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('그림을 만들지 못했어요.'))), type, q)), bytes = async (b) => new Uint8Array(await b.arrayBuffer());
function download(data, name, type) { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
const lackCell = (a) => (glyphs.has(a.ch) ? !!trouble(a.ch) : a.k !== RARE), allCell = (a) => a.k !== RARE;
function sheetKinds() { const miss = ALL.filter(lackCell), sel = $('sheetkind'), v = sel.value, all = [['must', `필수 한글 (${Math.ceil([...SETS[0].chars].length / perPage)}장)`], ['all', `전부 (${Math.ceil(ALL.filter(allCell).length / perPage)}장)`]]; if (glyphs.size && miss.length) all.push(['miss', `아직 없거나 다시 쓸 글자 (${Math.ceil(miss.length / perPage)}장)`]); sel.replaceChildren(...all.map(([value, textContent]) => el('option', { value, textContent }))); if (all.some(([k]) => k === v)) sel.value = v; }
$('sheet').onclick = async () => {
  const b = $('sheet'), kind = $('sheetkind').value, items = ALL.map((a, index) => ({ ...a, index })).filter((a) => (kind === 'must' ? a.k === 0 : kind === 'miss' ? lackCell(a) : allCell(a))), pages = Math.ceil(items.length / perPage), k = 8, out = []; b.disabled = true;
  try { const F = '"Pretendard Variable","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; await document.fonts?.load(`600 20px ${F}`, items.map((i) => i.ch).join('')).catch(() => {}); await document.fonts?.load(`400 20px ${F}`, items.map((i) => i.ch).join('') + '칸아래글자').catch(() => {}); const c = el('canvas', { width: SHEET.W * k, height: SHEET.H * k }), g = c.getContext('2d'); for (let p = 0; p < pages; p++) { drawSheet(g, items.slice(p * perPage, (p + 1) * perPage), k, F, p + 1, pages); out.push({ jpeg: await bytes(await blob(c, 'image/jpeg', 0.9)), width: c.width, height: c.height }); } download(imagesToPdf(out, [595.28, 841.89], '손글씨 용지'), '손글씨 용지.pdf', 'application/pdf'); } catch (e) { $('photolog').replaceChildren(el('div', {}, el('p', { className: 'bad', textContent: '용지를 만들지 못했어요. 다시 눌러 주세요.' }))); } b.disabled = false;
};
async function pixels(file) {
  let im, w, h; try { im = await createImageBitmap(file, { imageOrientation: 'from-image' }); [w, h] = [im.width, im.height]; } catch { const u = URL.createObjectURL(file); im = new Image(); im.src = u; try { await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } [w, h] = [im.naturalWidth, im.naturalHeight]; }
  const f = Math.min(1, 2600 / Math.max(w, h)), c = el('canvas', { width: Math.round(w * f), height: Math.round(h * f) }), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); im.close?.(); return g.getImageData(0, 0, c.width, c.height);
}
function chips(chs, small) { const div = el('div', { className: 'chips' }); for (const c of chs) { const b = el('button', { type: 'button', textContent: c }); b.setAttribute('aria-label', `${c} 쓰기`); if (small?.(c)) b.append(el('small', { textContent: small(c) })); b.onclick = () => go([c]); div.append(b); } return div; }
$('photos').onchange = async (e) => {
  const files = [...e.target.files], log = $('photolog'); e.target.value = ''; if (!files.length) return; commit(); const before = new Map(glyphs), oldThick = thick, widths = []; log.replaceChildren(); let got = 0;
  for (const [i, f] of files.entries()) {
    const head = files.length > 1 ? `${i + 1}번째 사진: ` : '', box = el('div', {}, el('p', { textContent: head + '읽는 중이에요.' })); log.append(box); await new Promise((r) => setTimeout(r, 30)); let r;
    try { r = readPhoto(await pixels(f)); } catch { r = { error: '사진을 열지 못했어요. JPG나 PNG로 바꿔서 올려 주세요.' }; } if (r.error) { box.replaceChildren(el('p', { className: 'bad', textContent: head + r.error })); continue; }
    const okC = [], empty = [], faint = [], edge = [], odd = []; for (const c of r.cells) { const ch = ALL[c.index]?.ch; if (!ch) continue; if (!c.strokes?.length) { if (c.faint) faint.push(ch); else if (!rare.includes(ch)) empty.push(ch); continue; } const g = analyse(ch, { strokes: c.strokes, photo: true, edge: c.edge }); glyphs.set(ch, g); okC.push(ch); if (c.edge) edge.push(ch); else if (isHan(ch) && (!g.parts || g.cost > BAD)) odd.push(ch); } if (r.width) widths.push(r.width); got += okC.length;
    const kids = [el('p', { textContent: `${head}${okC.length}자를 읽었어요.` })], part = (t, a) => a.length && kids.push(el('p', { textContent: t }), chips(a.slice(0, 40))); if (r.cells.length < 6) kids.push(el('p', { className: 'bad', textContent: '칸을 몇 개밖에 찾지 못했어요. 더 밝은 곳에서 다시 찍어 보세요.' })); part(`비어 있는 칸 ${empty.length}개`, okC.length ? empty : []); part('너무 흐려서 못 읽은 글자. 더 진하게 써 주세요.', faint); part('칸 선에 닿은 글자. 안쪽에 다시 써 주세요.', edge); part('다른 글자로 읽힐 수 있는 글자. 눌러서 확인해 주세요.', odd); if (!okC.length) kids.push(el('p', { className: 'bad', textContent: '쓴 글씨가 없어요. 용지에 글씨를 쓴 뒤에 찍어 주세요.' })); box.replaceChildren(...kids);
  }
  if (!got) return; const ph = [...glyphs.values()].filter((g) => g.photo).length; if (!thickSet && widths.length && ph > glyphs.size / 2) { thick = Math.max(10, Math.min(60, Math.round(widths.sort((a, b) => a - b)[widths.length >> 1] / 2) * 2)); $('thick').value = thick; }
  rebuild(); save(); paintGrid(); refresh(); show(cur); const u = el('button', { type: 'button', textContent: '방금 읽은 글씨 되돌리기' }); u.onclick = () => { glyphs = before; thick = oldThick; $('thick').value = thick; rebuild(); save(); paintGrid(); refresh(); show(cur); log.replaceChildren(el('p', { textContent: '사진을 올리기 전으로 되돌렸어요.' })); }; log.append(el('div', { className: 'line' }, u));
};
function mode(m) { $('p-pen').hidden = m !== 'pen'; $('p-photo').hidden = m !== 'photo'; $('m-pen').setAttribute('aria-pressed', m === 'pen'); $('m-photo').setAttribute('aria-pressed', m === 'photo'); if (m === 'photo') { commit(); sheetKinds(); } else nowSoon(); } $('m-pen').onclick = () => mode('pen'); $('m-photo').onclick = () => mode('photo');

// ── 부족한 글자 ─────────────────────────────────────
/** 없는 자모를 채우는 데 쓰면 되는 글자를 적은 수로 고른다 */
function cover(need) { const left = new Set(need), out = [], pool = [...new Set([...SETS[0].chars, ...SETS[3].chars])].filter((c) => !hand.byCh.has(c)); while (left.size) { let best = null; for (const c of pool) { const [a, v, f] = split(c), n = left.has('C' + a) + left.has('V' + v) + (f ? left.has('F' + f) : 0); if (n && (!best || n > best[0])) best = [n, c]; } if (!best) break; const [a, v, f] = split(best[1]); out.push(best[1]); left.delete('C' + a); left.delete('V' + v); left.delete('F' + f); } return out; }
const missing = () => ({ C: CHO.filter((j) => !hand.hasCF(j)), V: JUNG.filter((j) => !hand.vs.has(j)), F: JONG.slice(1).filter((j) => !hand.hasCF(j)) });
function refresh() {
  const m = missing(), can = (19 - m.C.length) * (21 - m.V.length) * (28 - m.F.length), box = $('lack'), kids = [el('h2', { textContent: can === 11172 ? '한글은 모두 쓸 수 있어요' : hand.han.length ? '아직 부족한 글자가 있어요' : '아직 쓴 한글이 없어요' })], bar = el('div', { className: 'meter' }, el('i')); bar.firstChild.style.width = `${(can / 11172) * 100}%`; kids.push(bar, el('p', { textContent: `한글 11,172자 가운데 ${can.toLocaleString('ko')}자를 쓸 수 있어요.` }));
  if (can < 11172 && hand.han.length) { const t = [['초성', m.C], ['중성', m.V], ['받침', m.F]].filter(([, a]) => a.length).map(([n, a]) => `${n} ${a.join(' ')}`).join(', '), s = cover([...m.C.map((j) => 'C' + j), ...m.V.map((j) => 'V' + j), ...m.F.map((j) => 'F' + j)]); if (m.C.length + m.V.length + m.F.length <= 16) kids.push(el('p', { textContent: `없는 것: ${t}` })); if (s.length) { const b = el('button', { type: 'button', textContent: `이 ${s.length}자부터 쓰기` }); b.onclick = () => go(s); kids.push(el('p', { textContent: `${s.length}자만 더 쓰면 한글을 모두 쓸 수 있어요. 필수 한글을 다 쓰면 모양이 더 자연스러워요.` }), ...(s.length <= 24 ? [chips(s)] : []), b); } } else if (!hand.han.length) kids.push(el('p', { textContent: '필수 한글 128자를 쓰면 나머지는 자동으로 만들어요.' }));
  const left = [...SETS[0].chars].filter((c) => !glyphs.has(c)); if (can === 11172 && left.length) kids.push(el('p', { textContent: `필수 한글 ${left.length}자를 더 쓰면 모양이 더 자연스러워져요.` })); const lackSym = []; for (const k of [1, 2]) { const all = [...SETS[k].chars], n = all.filter((c) => !hand.can(c)); if (glyphs.size && n.length) lackSym.push(n.length === all.length ? `${SETS[k].name}는 아직 안 썼어요.` : `${SETS[k].name}는 ${n.length > 12 ? n.length + '자' : n.join(' ')}가 없어요.`); } if (lackSym.length) kids.push(el('p', { textContent: `${lackSym.join(' ')} 없는 글자는 편지에서 기본 손글씨체로 나와요.` }));
  const bad = [...glyphs.keys()].filter(trouble); if (bad.length) kids.push(el('h2', { textContent: `다시 볼 글자 ${bad.length}자` }), el('p', { textContent: '누르면 까닭이 나와요.' }), chips(bad.slice(0, 60))); box.replaceChildren(...kids); $('make').disabled = $('peekopen').disabled = !glyphs.size; warns(); $('export').disabled = !glyphs.size; sample(); need(); nowSoon();
}
// ── 미리보기와 글자표 ─────────────────────────────────
const fallFont = (t) => (document.fonts?.load ? document.fonts.load('40px "Nanum Pen Script"', t || '가').catch(() => {}) : Promise.resolve());
let sampleN = 0; async function sample() { const n = ++sampleN, t = $('sampleT').value || ' '; await fallFont(t); if (n !== sampleN) return; pen.memo.forEach((o, c) => o.fall && pen.memo.delete(c)); const c = $('sampleC'), r = Math.min(3, devicePixelRatio || 1), w = c.clientWidth || 300, h = c.clientHeight || 110, big = Math.min(76, h * 0.46); c.width = w * r; c.height = h * r; const g = c.getContext('2d'); g.scale(r, r); const z = Math.min(big, (big * (w - 20)) / Math.max(1, pen.width(t, big))); pen.draw(g, t, (w - pen.width(t, z)) / 2, h / 2 + z * 0.3, z, '#2441e6', null, '#bcc2d4'); }
$('sampleT').oninput = sample;
let tab = 0; const tabSet = (k) => (k === MINE ? custom() : [...SETS[k].chars]), tabName = (k) => { const a = tabSet(k); return `${setName(k)} ${a.filter((c) => glyphs.has(c)).length}/${a.length}`; };
function paintCell(ch) {
  const k = setOf(ch), b = $('grid').querySelector(`[data-c="${ch.codePointAt(0)}"]`), t = $('grid').querySelector(`[data-k="${k}"]`); if (t) t.textContent = tabName(k); if (!b) return k === MINE && (tab === MINE || !t) ? paintGrid() : undefined;
  const o = glyphs.get(ch); b.replaceChildren(); b.classList.toggle('done', !!o); b.setAttribute('aria-label', `${ch}${o ? ' 쓴 글자' : ' 아직 안 쓴 글자'}`); if (!o) { b.textContent = ch; return; }
  const bx = box(o.strokes), m = Math.max(bx[2] - bx[0], bx[3] - bx[1], 330) * 1.45, s = svg('svg', { viewBox: `${(bx[0] + bx[2] - m) / 2} ${(bx[1] + bx[3] - m) / 2} ${m} ${m}`, 'aria-hidden': 'true' }); for (const q of o.strokes) s.append(svg('path', { d: d(q), class: 'ln', 'stroke-width': thick })); b.append(s);
}
function pick(ch) { commit(); todo = null; back = false; if (!list.includes(ch) && !rare.includes(ch)) list.push(ch); mode('pen'); show(ch); if (matchMedia('(max-width:860px)').matches) $('p-pen').scrollIntoView({ block: 'start' }); }
function paintGrid() {
  if (tab === MINE && !custom().length) tab = 0; const tabs = el('div', { className: 'tabs' }), cells = el('div', { className: 'cells' }), left = $('grid').querySelector('.tabs')?.scrollLeft || 0;
  for (const k of [...SETS.keys(), ...(custom().length ? [MINE] : [])]) { const b = el('button', { type: 'button', textContent: tabName(k) }); b.dataset.k = k; b.setAttribute('aria-pressed', k === tab); b.onclick = () => { tab = k; paintGrid(); warns(); }; tabs.append(b); }
  for (const ch of tabSet(tab)) { const b = el('button', { type: 'button', className: ch === cur ? 'now' : '' }); b.dataset.c = ch.codePointAt(0); b.onclick = () => pick(ch); cells.append(b); } $('grid').replaceChildren(tabs, cells); tabs.scrollLeft = left; for (const ch of tabSet(tab)) paintCell(ch);
}
function warns() { for (const c of $('grid').querySelectorAll('[data-c]')) c.classList.toggle('warn', !!trouble(String.fromCodePoint(+c.dataset.c))); }
/** 쓰는 글자가 다른 묶음에 있으면 그 탭을 연다 */
function follow(ch) { const k = setOf(ch); if (k === tab || (k === MINE && !glyphs.has(ch))) return; tab = k; paintGrid(); warns(); }
// ── 폰트 미리보기 ───────────────────────────────────
const VIEWS = [['편지글', '올 한 해도 정말 고마웠어요.\n바람이 찬데 따뜻하게 입고, 밥도 꼭 챙겨 먹어요.\n새해에도 자주 웃고 자주 만나요!'], ['여러 모양', '닭 값 흙 앉아 읽다 괜찮아 끓여\n뛰어 쌓인 눈꽃 빨래 짧은 쪽지\n왜 뭐 의자 궤도 얘기 예쁜 외투'], ['숫자·영어', '0123456789\nABCDEFGHIJKLMNOPQRSTUVWXYZ\nabcdefghijklmnopqrstuvwxyz\n2026년 12월 25일 Merry Christmas'], ['부호', '정말? 응! 그래, 알았어.\n"좋아요" (진짜로) ~ 오전 8:00\n12/25 - \'우리\' 약속']];
let view = 0, spots = [], peekN = 0, thickP = 0;
const MODES = ['글로 보기', '크기별', '굵게·기울임', '색과 바탕'], INKS = [['검은 글씨', '#14161d', '#ffffff'], ['파란 글씨', '#2441e6', '#ffffff'], ['빨간 글씨', '#d5281b', '#ffffff'], ['어두운 바탕', '#ffffff', '#14161d'], ['색 바탕', '#14161d', '#ffe27a']]; let how = 0;
/** 한 줄을 그린다. 굵게·기울임은 문서 프로그램처럼 획을 덧그리고 기울여 흉내 낸다. */
function drawRun(g, s, x, y, z, { ink = '#14161d', bold, italic, line } = {}) {
  const pale = ink === '#ffffff' ? '#7b8194' : '#bcc2d4', x0 = x; for (const ch of chars(s)) { const o = pen.get(ch), k = z / 1000; g.save(); g.translate(x, y); if (italic) g.transform(1, 0, -0.21, 1, 0, 0); if (o.path) { g.scale(k, k); g.fillStyle = g.strokeStyle = ink; g.fill(o.path); if (bold) { g.lineWidth = 34; g.lineJoin = 'round'; g.stroke(o.path); } } else pen.draw(g, ch, 0, 0, z, ink, null, pale); g.restore(); x += o.adv * k; }
  if (line) { g.fillStyle = ink; g.fillRect(x0, y + z * 0.1, x - x0, Math.max(1, z * 0.05)); }
}
/** 폰트에 들어가는 획과 간격을 그대로 써서 그린다. 만든 폰트와 같은 모양이다. */
async function drawPeek() {
  const n = ++peekN, text = $('peekT').value || ' ', size = +$('peeksize').value; await fallFont(text); if (n !== peekN || !$('peek').open) return; pen.memo.forEach((o, c) => o.fall && pen.memo.delete(c));
  const one = text.split('\n').find((s) => s.trim()) || ' ', rows = how === 0 ? [{ text, z: size }] : how === 1 ? [10, 12, 14, 18, 24, 36, 48].map((v) => ({ label: `${v}pt`, text: one, z: (v * 4) / 3 })) : how === 2 ? [['보통', {}], ['굵게', { bold: 1 }], ['기울임', { italic: 1 }], ['굵은 기울임', { bold: 1, italic: 1 }], ['밑줄', { line: 1 }]].map(([label, st]) => ({ label, text: one, z: size, st })) : INKS.map(([label, ink, bg]) => ({ label, text: one, z: size, st: { ink }, bg }));
  const c = $('peekC'), r = Math.min(3, devicePixelRatio || 1), w = c.parentNode.clientWidth, pad = 20, base = (1000 * pen.width(' ')) / pen.width(' ', 1000); let h = how ? 0 : 8;
  for (const o of rows) { o.lines = wrap(pen, o.text, ((w - pad * 2) * base) / o.z); o.y = h; o.top = h + (o.label ? 34 : 12); h = o.top + o.lines.length * o.z * 1.45 + (o.bg ? 14 : 6); o.h = h - o.y; } h = Math.ceil(h + (how === 3 ? 0 : 12));
  c.style.height = h + 'px'; c.width = w * r; c.height = h * r; const g = c.getContext('2d'); g.scale(r, r); spots = [];
  for (const o of rows) { if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, o.y, w, o.h + 1); } if (o.label) { g.font = '500 13px "Pretendard Variable","Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = o.bg === '#14161d' ? '#c3c8d6' : '#5a6174'; g.fillText(o.label, pad, o.y + 25); }
    o.lines.forEach((s, i) => { const y = o.top + i * o.z * 1.45; let x = pad; drawRun(g, s, pad, y + o.z * 1.02, o.z, o.st); for (const ch of chars(s)) { const a = pen.width(ch, o.z); if (/\S/.test(ch)) spots.push([ch, x, y, a, o.z * 1.45]); x += a; } }); }
  const miss = [...new Set(chars(how ? one : text))].filter((ch) => /\S/.test(ch) && pen.get(ch).fall), write = miss.filter((ch) => !emoji(ch)), kids = []; if (miss.length) { kids.push(el('p', { textContent: `연하게 보이는 ${miss.length}자는 폰트에 아직 없어요.` })); if (write.length) { const b = el('button', { type: 'button', className: 'tint', textContent: `${write.length}자 쓰러 가기` }); b.onclick = () => fixFrom(write); kids.push(b); } } $('peekneed').replaceChildren(...kids);
  $('peeksize').disabled = how === 1; $('peekhint').textContent = how === 2 ? '굵게와 기울임은 문서 프로그램이 폰트를 바꿔 보여 주는 모습이라, 프로그램마다 조금 달라요.' : how === 1 ? '화면 배율이 100%일 때의 크기예요.' : '어색한 글자를 누르면 바로 고쳐 쓸 수 있어요.';
}
function setHow(k) { how = k; for (const [i, b] of [...$('peekhow').children].entries()) b.setAttribute('aria-pressed', i === k); drawPeek(); $('peekview').scrollTop = 0; }
MODES.forEach((name, k) => { const b = el('button', { type: 'button', textContent: name }); b.setAttribute('aria-pressed', k === 0); b.onclick = () => setHow(k); $('peekhow').append(b); });
function setView(k) { view = k; $('peekT').value = VIEWS[k][1]; for (const [i, b] of [...$('peektabs').children].entries()) b.setAttribute('aria-pressed', i === k); drawPeek(); }
function peek() { commit(); if (!glyphs.size || $('peek').open) return; $('peekthick').value = thick; $('peek').showModal(); if (!$('peekT').value) setView(0); else drawPeek(); }
function fixFrom(chs) { $('peek').close(); go(chs, true); const c = chs[0]; if (chs.length === 1 && isHan(c) && !glyphs.has(c)) note(`'${c}'${jongsung(c) ? '은' : '는'} 다른 글자의 획으로 만든 글자예요. 직접 쓰면 그 모양으로 바뀌어요.`); }
VIEWS.forEach(([name], k) => { const b = el('button', { type: 'button', textContent: name }); b.onclick = () => setView(k); $('peektabs').append(b); });
$('peekopen').onclick = peek; $('peekclose').onclick = () => $('peek').close(); $('peek').addEventListener('click', (e) => { if (e.target === $('peek')) $('peek').close(); }); $('peeksize').oninput = drawPeek; $('peekT').oninput = () => { for (const b of $('peektabs').children) b.setAttribute('aria-pressed', false); drawPeek(); };
$('peekC').onclick = (e) => { const b = $('peekC').getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; const s = spots.find(([, x, y, w, h]) => px >= x && px < x + w && py >= y && py < y + h); // offsetY는 사파리 창 안에서 틀린다
  if (s && !emoji(s[0])) fixFrom([ALIAS[s[0]] || s[0]]); };
$('peekthick').oninput = (e) => { thick = +e.target.value; thickSet = true; $('thick').value = thick; clearTimeout(thickP); thickP = setTimeout(() => { rebuild(); save(); drawInk(); paintGrid(); refresh(); drawPeek(); }, 120); };
$('peekmake').onclick = () => { $('peek').close(); $('make').click(); $('font').scrollIntoView({ block: 'center' }); };
// ── 폰트 파일 ──────────────────────────────────────
let lastFont = null; const clean = (s) => s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim();
$('make').onclick = () => {
  commit(); const b = $('make'), log = $('makelog'), name = clean($('name').value) || '내글씨'; b.disabled = true; log.className = ''; log.textContent = '만드는 중이에요.'; const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), fail = () => { log.className = 'bad'; log.textContent = '폰트를 만들지 못했어요. 새로고침하고 다시 눌러 주세요.'; b.disabled = false; w.terminate(); };
  w.onerror = fail; w.onmessage = ({ data }) => { if (data.step != null) log.textContent = `만드는 중이에요. ${Math.round(data.step * 100)}%`; if (data.error) fail(); if (data.done) { lastFont = data.done; download(data.done.buffer, `${name}.ttf`, 'font/ttf'); const c = 11172 - data.done.hangul; log.textContent = `한글 ${data.done.hangul.toLocaleString('ko')}자가 든 '${name}' 폰트를 만들었어요.${c ? ` 아직 못 쓰는 한글이 ${c.toLocaleString('ko')}자 있어요.` : ''} 컴퓨터에서 파일을 열어 설치하면 문서에서 쓸 수 있어요.`; b.disabled = false; w.terminate(); } };
  w.postMessage({ glyphs: [...glyphs].map(([c, o]) => [c, { strokes: o.strokes, parts: o.parts, q: o.q, cut: o.cut, cost: o.cost }]), thick, name });
};
// ── 글씨 파일 ──────────────────────────────────────
const say = (t, bad) => { $('keeplog').textContent = t; $('keeplog').className = bad ? 'bad' : ''; };
$('export').onclick = () => { commit(); download(JSON.stringify(dump()), '내글씨.json', 'application/json'); say(`글자 ${glyphs.size}자를 파일로 저장했어요.`); };
/** 불러온 글씨를 넣는다. 겹치는 글자는 불러온 것으로 바뀌고 나머지는 남는다 → 겹친 글자 수 */
function take(j, m) { const same = [...m.keys()].filter((c) => glyphs.has(c)).length; for (const [c, o] of m) glyphs.set(c, o); if (j.thick >= 10 && j.thick <= 60) { thick = +j.thick; thickSet = !!j.thickSet; $('thick').value = thick; } rebuild(); save(); paintGrid(); refresh(); show(cur); return same; }
$('import').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; commit(); try { if (f.size > 20e6) throw 0; const j = JSON.parse(await f.text()); if (j.app !== 'my-letter') throw 0; const m = unpack(j); if (!m?.size) throw 0; const same = take(j, m); say(`글자 ${m.size}자를 불러왔어요.${same ? ` 이미 있던 ${same}자는 파일의 글씨로 바꿨어요.` : ''}`); } catch { say('이 사이트에서 저장한 글씨 파일이 아니에요.', true); } };

// ── 이어 쓰기 주소 ───────────────────────────────────
$('link').onclick = async () => {
  commit(); const box = $('linkbox'); box.hidden = true; if (!glyphs.size) return say('아직 쓴 글씨가 없어요.', true); const n = glyphs.size, url = linkOf(dump(), location.origin + location.pathname);
  // 사파리는 누른 바로 그때만 복사할 수 있어, 다 만들어지기 전에 먼저 복사를 맡긴다
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': url.then((u) => new Blob([u], { type: 'text/plain' })) })]); } catch { try { await navigator.clipboard.writeText(await url); } catch { box.value = await url; box.hidden = false; box.focus(); box.select(); box.setSelectionRange(0, box.value.length); return say('자동으로 복사하지 못했어요. 위 칸의 주소를 모두 골라 복사해 주세요.', true); } }
  say(`글자 ${n}자가 담긴 주소를 복사했어요. 이어 쓸 브라우저의 주소창에 붙여 넣으세요. 메신저로 보내면 긴 주소가 잘릴 수 있어요.`);
};
let carried = null; const carryDone = () => { carried = null; $('carry').hidden = true; };
function carrySay(t, ask) { $('carry').hidden = false; $('carry').firstElementChild.textContent = t; $('carryyes').hidden = !ask; $('carryno').textContent = ask ? '그대로 두기' : '닫기'; }
function carryIn() { const { j, m } = carried; take(j, m); carried = null; $('intro').hidden = true; carrySay(`글자 ${m.size}자를 가져왔어요. 이어서 쓰면 돼요.${canSave ? '' : ' 이 브라우저에는 저장되지 않으니 창을 닫기 전에 파일로 저장해 주세요.'}`); show(list.find((c) => !glyphs.has(c)) || list[0]); }
/** 이어 쓰기 주소로 열렸으면 글씨를 가져온다. 이미 쓴 글씨가 있으면 먼저 묻는다. 주소창과 방문 기록에는 글씨를 남기지 않는다 */
async function carry() {
  if (!isLink(location.hash)) return; const h = location.hash; history.replaceState(null, '', location.pathname + location.search); commit();
  try { const j = await readLink(h), m = unpack(j); if (!m?.size) throw 0; const both = [...m.keys()].filter((c) => glyphs.has(c)).length; carried = { j, m }; if (!glyphs.size) carryIn(); else carrySay(`이 브라우저에 이미 쓴 글씨 ${glyphs.size}자가 있어요. 주소에 담긴 ${m.size}자를 가져올까요?${both ? ` 겹치는 ${both}자는 주소의 글씨로 바뀌어요.` : ''}`, true); }
  catch (e) { carried = null; carrySay(e?.name === 'old' ? '이 브라우저는 이어 쓰기 주소를 읽지 못해요. 브라우저를 업데이트하거나 글씨 파일로 옮겨 주세요.' : '주소에서 글씨를 읽지 못했어요. 주소가 중간에 잘렸을 수 있으니 다시 복사해 붙여 넣어 주세요.'); }
}
$('carryyes').onclick = () => carried && carryIn(); $('carryno').onclick = carryDone;
$('wipe').onclick = () => { $('wipe2').hidden = !$('wipe2').hidden; $('wipe').textContent = $('wipe2').hidden ? '글씨와 편지 모두 지우기' : '그만두기'; }; $('wipe2').onclick = () => { clearTimeout(timer); dirty = false; try { localStorage.removeItem(KEY); localStorage.removeItem(DRAFT); } catch {} glyphs = new Map(); thick = 22; thickSet = false; $('thick').value = 22; todo = null; for (const i of FIELDS) $(i).value = ''; rebuild(); paintGrid(); refresh(); show(list[0]); preview(); $('wipe2').hidden = true; $('wipe').textContent = '글씨와 편지 모두 지우기'; $('photolog').replaceChildren(); say('이 브라우저에 있던 글씨와 편지를 모두 지웠어요.'); };

// ── 편지 ─────────────────────────────────────────
const ALIAS = { '’': "'", '‘': "'", '“': '"', '”': '"', '～': '~', 'ㆍ': '·' };
const FIELDS = ['to', 'body', 'by', 'date'], val = () => ({ to: $('to').value, text: $('body').value, by: $('by').value, date: $('date').value }), kindOf = () => document.querySelector('[name=paper]:checked')?.value || 'plain', emoji = (c) => /\p{Extended_Pictographic}/u.test(c) || c.length > 1;
const lackOf = () => { const v = val(); return [...new Set(chars(v.to + v.text + v.by + v.date))].filter((c) => /\S/.test(c) && pen.get(c).fall); };
function need() {
  const box = $('need'), all = lackOf(), em = all.filter(emoji), miss = all.filter((c) => !emoji(c)); if (!all.length) return box.replaceChildren(); const kids = [];
  if (!glyphs.size) kids.push(el('p', { textContent: '아직 쓴 글씨가 없어서 기본 손글씨체로 보여요. 내 글씨로 바꾸려면 글씨를 먼저 써 주세요.' }));
  if (miss.length) { const han = miss.filter(isHan), rest = miss.filter((c) => !isHan(c)), want = cover([...new Set(han.flatMap((c) => { const [a, v, f] = split(c); return [!hand.hasCF(a) && 'C' + a, !hand.vs.has(v) && 'V' + v, f && !hand.hasCF(f) && 'F' + f].filter(Boolean); }))]), few = [...(han.length <= want.length ? han : want), ...rest], b = el('button', { type: 'button', textContent: `${few.length}자 쓰러 가기` }); b.onclick = () => go(few); if (glyphs.size) kids.push(el('p', { textContent: `이 편지에 아직 내 글씨로 못 쓰는 글자가 ${miss.length}자 있어요. 그 글자는 기본 손글씨체로 나와요.` }), chips(miss.slice(0, 40))); if (miss.length > few.length) kids.push(el('p', { textContent: `${few.length}자만 쓰면 모두 쓸 수 있어요.` })); kids.push(b); }
  if (em.length) kids.push(el('p', { textContent: `그림 문자(${em.slice(0, 8).join(' ')})는 그대로 들어가요.` })); box.replaceChildren(...kids); box.classList.toggle('calm', !!glyphs.size && !miss.length);
}
let pages = [], pn = 0, pt0 = 0; const later = () => { clearTimeout(pt0); pt0 = setTimeout(() => { try { localStorage.setItem(DRAFT, JSON.stringify({ ...val(), paper: kindOf() })); } catch {} preview(); }, 220); };
async function ready() { const v = val(); await fallFont(Object.values(v).join('') + '0123456789/'); pen.memo.forEach((o, c) => o.fall && pen.memo.delete(c)); pages = layout(pen, v); return pages; }
async function preview() { const n = ++pn; need(); await ready(); if (n !== pn) return; const box = $('pages'), shown = pages.slice(0, 12), sc = Math.min(2.6, ((Math.min(560, box.clientWidth || 560) / PAGE[0]) * Math.min(2, devicePixelRatio || 1))); while (box.querySelectorAll('canvas').length > shown.length) box.querySelector('canvas:last-of-type').remove(); box.querySelector('p')?.remove(); shown.forEach((p, i) => { let c = box.querySelectorAll('canvas')[i]; if (!c) { c = el('canvas'); box.append(c); } c.setAttribute('role', 'img'); c.setAttribute('aria-label', `편지 ${i + 1}쪽`); drawPage(c, pen, p, i, pages.length, kindOf(), sc); }); if (pages.length > 12) box.append(el('p', { textContent: `미리보기는 12쪽까지 보여요. PDF에는 ${pages.length}쪽이 모두 들어가요.` })); $('pdf').disabled = $('share').disabled = !val().text.trim(); need(); }
for (const i of FIELDS) $(i).addEventListener('input', later);
$('file').onchange = async (e) => { const f = e.target.files[0], log = $('filelog'); e.target.value = ''; if (!f) return; log.className = ''; log.textContent = '읽는 중이에요.'; let r; try { r = await readText(f); } catch { r = { error: '파일을 읽지 못했어요.' }; } if (r.error) { log.className = 'bad'; log.textContent = r.error; return; } const old = $('body').value; $('body').value = r.text; log.textContent = `${r.pdf ? 'PDF에서 글을 가져왔어요. 줄이 어색하게 나뉜 곳이 없는지 봐 주세요.' : '글을 가져왔어요.'}${r.cut ? ' 너무 길어서 20,000자까지만 넣었어요.' : ''}`; if (old.trim() && old !== r.text) { const b = el('button', { type: 'button', textContent: '전에 쓴 글로 되돌리기' }); b.onclick = () => { $('body').value = old; log.textContent = ''; later(); }; log.append(' ', b); } later(); };
async function make() { await ready(); const c = el('canvas'), out = [], k = kindOf(); for (const [i, p] of pages.entries()) { $('pdflog').textContent = `만드는 중이에요. ${i + 1} / ${pages.length}쪽`; drawPage(c, pen, p, i, pages.length, k, 3); out.push({ jpeg: await bytes(await blob(c, 'image/jpeg', 0.88)), width: c.width, height: c.height }); } return new File([imagesToPdf(out, PAGE, '편지')], `편지${clean($('to').value) ? ' ' + clean($('to').value) : ''}.pdf`, { type: 'application/pdf' }); }
async function run(fn) { const log = $('pdflog'); log.className = ''; $('pdf').disabled = $('share').disabled = true; try { const f = await make(); await fn(f); const n = lackOf().filter((c) => !emoji(c)).length; log.textContent = `${pages.length}쪽짜리 편지를 만들었어요.${n ? ` ${n}자는 기본 손글씨체로 들어갔어요.` : ''}`; } catch (e) { if (e?.name === 'AbortError') log.textContent = ''; else { log.className = 'bad'; log.textContent = '편지를 만들지 못했어요. 다시 눌러 주세요.'; } } $('pdf').disabled = $('share').disabled = false; }
$('pdf').onclick = () => run((f) => download(f, f.name, f.type)); $('share').onclick = () => run((f) => navigator.share({ files: [f] })); try { $('share').hidden = !navigator.canShare?.({ files: [new File(['a'], 'a.pdf', { type: 'application/pdf' })] }); } catch {}
{ const div = el('div'); for (const [v, n] of PAPERS) { const i = el('input', { type: 'radio', name: 'paper', value: v, className: 'vh', checked: v === 'plain' }), c = el('canvas', { width: 210, height: 298 }), g = c.getContext('2d'); g.scale(210 / PAGE[0], 298 / PAGE[1]); paper(g, v); i.onchange = later; div.append(el('label', {}, i, c, n)); } $('papers').append(div); }

// ── 시작 ─────────────────────────────────────────
function route() { const l = location.hash === '#letter'; if (l) commit(); $('v-letter').hidden = !l; $('v-write').hidden = l; $('t-letter').toggleAttribute('aria-current', l); $('t-write').toggleAttribute('aria-current', !l); for (const [a, on] of [['t-letter', l], ['t-write', !l]]) if (on) $(a).setAttribute('aria-current', 'page'); l ? preview() : sample(); }
try { const s = localStorage.getItem(KEY); if (s) { const j = JSON.parse(s), m = unpack(j); if (m) glyphs = m; if (j.thick >= 10 && j.thick <= 60) thick = j.thick; thickSet = !!j.thickSet; } } catch {}
try { const j = JSON.parse(localStorage.getItem(DRAFT) || 'null'); if (j) { for (const [k, i] of [['to', 'to'], ['text', 'body'], ['by', 'by'], ['date', 'date']]) if (typeof j[k] === 'string') $(i).value = j[k]; const r = document.querySelector(`[name=paper][value="${PAPERS.some(([p]) => p === j.paper) ? j.paper : 'plain'}"]`); if (r) r.checked = true; } } catch {}
$('intro').hidden = glyphs.size > 0; $('thick').value = thick; list.push(...custom()); rebuild(); paintGrid(); show(list.find((c) => !glyphs.has(c)) || list[0]); refresh(); route(); carry(); addEventListener('hashchange', () => { route(); scrollTo(0, 0); carry(); }); addEventListener('pagehide', commit); document.addEventListener('visibilitychange', () => document.hidden && commit()); let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; location.hash === '#letter' ? later() : sample(); if ($('peek').open) drawPeek(); } });
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('live'))); // 처음 그려진 뒤부터만 부드럽게 바뀐다
