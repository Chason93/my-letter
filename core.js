// 글씨 → 자모 조각 → 폰트. 모두 브라우저 안에서 돈다. 획 하나 = [[x, y, 누르는 힘], …], 칸 전체가 0~1000.
export const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
export const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
export const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
export const isHan = (ch) => ch >= '가' && ch <= '힣';
export function split(ch) { const n = ch.charCodeAt(0) - 0xac00; return [CHO[Math.floor(n / 588)], JUNG[Math.floor((n % 588) / 28)], JONG[n % 28]]; }
export const kind = (v) => ('ㅗㅛ'.includes(v) ? 'O' : 'ㅜㅠㅡ'.includes(v) ? 'U' : 'ㅘㅙㅚㅝㅞㅟㅢ'.includes(v) ? 'C' : 'V');
const hk = (v) => (kind(v) === 'O' || kind(v) === 'U' ? 'H' : kind(v));
const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
export function box(ss) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of ss) for (const p of s) { if (p[0] < a) a = p[0]; if (p[1] < b) b = p[1]; if (p[0] > c) c = p[0]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; }

// ── 기준 자모 모양(획 선, 0~1) ──────────────────────────────
const ring = (x0, y0, x1, y1) => Array.from({ length: 17 }, (_, i) => { const t = -Math.PI / 2 + (i / 16) * 2 * Math.PI; return [x0 + (x1 - x0) * (0.5 + 0.5 * Math.cos(t)), y0 + (y1 - y0) * (0.5 + 0.5 * Math.sin(t))]; });
const put = (j, x0, y0, x1, y1) => j.map((s) => s.map(([a, b]) => [x0 + (x1 - x0) * a, y0 + (y1 - y0) * b]));
const C = {
  ㄱ: [[[0, 0], [1, 0], [0.8, 1]]], ㄴ: [[[0, 0], [0, 1], [1, 1]]], ㄷ: [[[1, 0], [0, 0], [0, 1], [1, 1]]], ㄹ: [[[0, 0], [1, 0], [1, 0.45], [0, 0.5], [0, 1], [1, 1]]],
  ㅁ: [[[0, 0], [0, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]]], ㅂ: [[[0, 0], [0, 1], [1, 1], [1, 0]], [[0, 0.5], [1, 0.5]]], ㅅ: [[[0.5, 0], [0, 1]], [[0.45, 0.4], [1, 1]]], ㅇ: [ring(0, 0, 1, 1)],
  ㅈ: [[[0, 0], [1, 0], [0.5, 0.4], [0, 1]], [[0.5, 0.45], [1, 1]]], ㅊ: [[[0.3, 0], [0.7, 0]], [[0, 0.25], [1, 0.25], [0.5, 0.6], [0, 1]], [[0.5, 0.6], [1, 1]]],
  ㅋ: [[[0, 0], [1, 0], [0.8, 1]], [[0, 0.5], [0.9, 0.45]]], ㅌ: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [1, 0.5]]],
  ㅍ: [[[0, 0], [1, 0]], [[0.3, 0], [0.3, 1]], [[0.7, 0], [0.7, 1]], [[0, 1], [1, 1]]], ㅎ: [[[0.3, 0], [0.7, 0]], [[0, 0.25], [1, 0.25]], ring(0.2, 0.4, 0.8, 1)],
};
const V = {
  ㅏ: [[[0, 0], [0, 1]], [[0, 0.5], [1, 0.5]]], ㅑ: [[[0, 0], [0, 1]], [[0, 0.35], [1, 0.35]], [[0, 0.65], [1, 0.65]]], ㅓ: [[[0, 0.5], [1, 0.5]], [[1, 0], [1, 1]]],
  ㅕ: [[[0, 0.35], [1, 0.35]], [[0, 0.65], [1, 0.65]], [[1, 0], [1, 1]]], ㅐ: [[[0, 0], [0, 1]], [[0, 0.5], [1, 0.5]], [[1, 0], [1, 1]]], ㅔ: [[[0, 0.5], [0.6, 0.5]], [[0.6, 0.1], [0.6, 0.9]], [[1, 0], [1, 1]]],
  ㅒ: [[[0, 0], [0, 1]], [[0, 0.35], [1, 0.35]], [[0, 0.65], [1, 0.65]], [[1, 0], [1, 1]]], ㅖ: [[[0, 0.35], [0.6, 0.35]], [[0, 0.65], [0.6, 0.65]], [[0.6, 0.1], [0.6, 0.9]], [[1, 0], [1, 1]]],
  ㅣ: [[[0, 0], [0, 1]]], ㅡ: [[[0, 0], [1, 0]]], ㅗ: [[[0.5, 0], [0.5, 1]], [[0, 1], [1, 1]]], ㅛ: [[[0.33, 0], [0.33, 1]], [[0.67, 0], [0.67, 1]], [[0, 1], [1, 1]]],
  ㅜ: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], ㅠ: [[[0, 0], [1, 0]], [[0.33, 0], [0.33, 1]], [[0.67, 0], [0.67, 1]]], ㅢ: [[[0, 0.75], [0.9, 0.75]], [[1, 0], [1, 1]]],
};
const PAIR = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
for (const [a, [b, c]] of Object.entries(PAIR)) C[a] = [...put(C[b], 0, 0, 0.46, 1), ...put(C[c], 0.54, 0, 1, 1)];
V.ㅘ = [...put(V.ㅗ, 0, 0.55, 0.75, 1), ...put(V.ㅏ, 0.75, 0, 1, 1)]; V.ㅙ = [...put(V.ㅗ, 0, 0.55, 0.65, 1), ...put(V.ㅐ, 0.65, 0, 1, 1)]; V.ㅚ = [...put(V.ㅗ, 0, 0.55, 0.9, 1), ...put(V.ㅣ, 1, 0, 1, 1)];
V.ㅝ = [...put(V.ㅜ, 0, 0.4, 0.8, 1), ...put(V.ㅓ, 0.55, 0, 1, 1)]; V.ㅞ = [...put(V.ㅜ, 0, 0.4, 0.65, 1), ...put(V.ㅔ, 0.5, 0, 1, 1)]; V.ㅟ = [...put(V.ㅜ, 0, 0.4, 0.85, 1), ...put(V.ㅣ, 1, 0, 1, 1)];

/** 획을 고른 간격의 점으로 */
export function resample(s, step) {
  if (s.length < 2) return [s[0], [s[0][0] + 0.01, s[0][1], s[0][2]]];
  const L = [0]; for (let i = 1; i < s.length; i++) L.push(L[i - 1] + hyp(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
  const n = Math.max(2, Math.floor(L.at(-1) / step) + 1), out = []; let j = 0;
  for (let i = 0; i < n; i++) { const t = (L.at(-1) * i) / (n - 1); while (j < s.length - 2 && L[j + 1] < t) j++; const d = L[j + 1] - L[j] || 1, r = clamp((t - L[j]) / d, 0, 1), a = s[j], b = s[j + 1]; out.push([a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, (a[2] ?? 50) + ((b[2] ?? 50) - (a[2] ?? 50)) * r]); }
  return out;
}
// 모양 견주기: 점의 자리(테두리 상자에 맞춤)와 획의 방향
function feat(ss, step) {
  const P = []; for (const s of ss) { const q = resample(s, step); for (let i = 0; i < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], t = Math.atan2(b[1] - a[1], b[0] - a[0]); P.push([q[i][0], q[i][1], 0.22 * Math.cos(2 * t), 0.22 * Math.sin(2 * t)]); } }
  let [a, b, c, d] = box(P.map((p) => [p])); const m = Math.max(c - a, d - b, 1e-6), w = Math.max(c - a, m * 0.35), h = Math.max(d - b, m * 0.35), cx = (a + c) / 2, cy = (b + d) / 2;
  const F = new Float32Array(P.length * 4); P.forEach((p, i) => { F[i * 4] = (p[0] - cx) / w; F[i * 4 + 1] = (p[1] - cy) / h; F[i * 4 + 2] = p[2]; F[i * 4 + 3] = p[3]; }); return F;
}
const REF = {}; for (const [t, D] of [['C', C], ['V', V]]) for (const k in D) REF[t + k] = feat(D[k], 0.05);
function nearest(A, B) { const n = A.length / 4, out = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 1e9; const x = A[i * 4], y = A[i * 4 + 1], u = A[i * 4 + 2], v = A[i * 4 + 3]; for (let j = 0; j < B.length; j += 4) { const p = x - B[j], q = y - B[j + 1], r = u - B[j + 2], s = v - B[j + 3], d = p * p + q * q + r * r + s * s; if (d < m) m = d; } out[i] = Math.sqrt(m); } return out; }
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, q95 = (a) => Float32Array.from(a).sort()[Math.floor((a.length - 1) * 0.95)];
function shape(ss, key, step) { const f = feat(ss, step), R = REF[key], a = nearest(f, R), b = nearest(R, f); return mean(a) + mean(b) + 0.3 * (q95(a) + q95(b)); }
const pos = (x) => Math.max(0, x);
// 정자로 쓸 때의 획 수. 이보다 많이 들어 있으면 옆 자모의 획이 섞였을 가능성이 크다.
const PENS = { ㄱ: 1, ㄴ: 1, ㄷ: 2, ㄹ: 3, ㅁ: 3, ㅂ: 4, ㅅ: 2, ㅇ: 1, ㅈ: 3, ㅊ: 4, ㅋ: 2, ㅌ: 3, ㅍ: 4, ㅎ: 3, ㅏ: 2, ㅑ: 3, ㅓ: 2, ㅕ: 3, ㅐ: 3, ㅔ: 3, ㅒ: 4, ㅖ: 4, ㅣ: 1, ㅡ: 1, ㅗ: 2, ㅛ: 3, ㅜ: 2, ㅠ: 3, ㅘ: 4, ㅙ: 5, ㅚ: 3, ㅝ: 4, ㅞ: 5, ㅟ: 3, ㅢ: 2 };
for (const k in PAIR) PENS[k] = PENS[PAIR[k][0]] + PENS[PAIR[k][1]];
function layout(c, v, f, kd, all) {
  const W = Math.max(all[2] - all[0], 1), H = Math.max(all[3] - all[1], 1), a = box(c), b = box(v), cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2, vy = (b[1] + b[3]) / 2; let k = 0;
  if (kd === 'V') k += pos(a[2] - b[2]) / W + pos(cx - b[0]) / W + (pos(a[2] - b[0] - 0.12 * W) / W) * 0.5;
  else if (kd !== 'C') k += pos(a[3] - b[3]) / H + pos(cy - b[1]) / H + (pos(a[3] - b[1] - 0.15 * H) / H) * 0.5 + pos(0.6 * (a[2] - a[0]) - (b[2] - b[0])) / W;
  else k += pos(a[3] - b[3]) / H + pos(a[2] - b[2]) / W;
  if (f) { const e = box(f), by = Math.max(a[3], b[3]), fy = (e[1] + e[3]) / 2; k += (pos(vy - e[1]) / H) * 1.2 + (pos(by - fy) / H) * 1.2 + pos(a[3] - e[1]) / H; }
  return k;
}
const PEN = 0.32; // 이어 쓴 획을 자르는 벌점
function cutsOf(st, far) {
  const out = st.slice(1).map((_, i) => [i + 1, 0, 0]);
  st.forEach((s, i) => {
    if (s.length < 5) return; const L = [0]; for (let k = 1; k < s.length; k++) L.push(L[k - 1] + hyp(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1])); const T = L.at(-1);
    for (let k = 1; k < s.length - 1; k++) {
      if (L[k] < far * 0.9 || T - L[k] < far * 0.9) continue; let p = k, q = k; while (p > 0 && L[k] - L[p] < far) p--; while (q < s.length - 1 && L[q] - L[k] < far) q++;
      const ax = s[k][0] - s[p][0], ay = s[k][1] - s[p][1], bx = s[q][0] - s[k][0], by = s[q][1] - s[k][1], t = Math.acos(clamp((ax * bx + ay * by) / (hyp(ax, ay) * hyp(bx, by) + 1e-6), -1, 1)) * 57.3;
      if (t < 18 && k % 3) continue; out.push([i, k, PEN + 0.25 * (1 - Math.min(t, 120) / 120)]);
    }
  });
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
function take(st, a, b) {
  const out = []; for (let i = a[0]; i < st.length && i <= b[0]; i++) { const lo = i === a[0] ? a[1] : 0, hi = i === b[0] ? b[1] : null; if (hi === 0) continue; const s = st[i].slice(lo, hi == null ? undefined : hi + 1); if (s.length >= (st[i].length === 1 ? 1 : 2)) out.push(s); } return out;
}
const TPL = { V0: [[0, 0.05, 0.55, 0.9], [0.55, 0, 1, 1]], V1: [[0, 0, 0.55, 0.55], [0.5, 0, 1, 0.6], [0.1, 0.62, 1, 1]], H0: [[0.15, 0, 0.85, 0.55], [0, 0.5, 1, 1]], H1: [[0.2, 0, 0.8, 0.38], [0, 0.36, 1, 0.64], [0.12, 0.64, 0.88, 1]], C0: [[0, 0, 0.6, 0.52], [0, 0, 1, 1]], C1: [[0, 0, 0.6, 0.38], [0, 0, 1, 0.66], [0.12, 0.66, 0.92, 1]] };
/** 글자의 획을 [초성, 중성, 종성]으로 가른다. 돌려주는 q는 조각마다의 어긋난 정도(작을수록 좋음). ordered=false면 쓴 순서를 모르는 사진. */
export function segment(ch, st, ordered = true) {
  const [c, v, f] = split(ch), keys = ['C' + c, 'V' + v, ...(f ? ['C' + f] : [])], n = keys.length, all = box(st), m = Math.max(all[2] - all[0], all[3] - all[1], 1), step = m / 50, kd = kind(v);
  const far = m * 0.085, over = (p, i) => (ordered ? 0.25 * pos(p.length - PENS[keys[i][1]]) : 0); const total = (P) => { if (P.some((p) => !p.length)) return 30; let k = layout(P[0], P[1], P[2], kd, all) * 1.3; P.forEach((p, i) => { k += shape(p, keys[i], step) + over(p, i); }); return k; };
  let best = [1e9, null, 0];
  if (ordered) {
    const K = cutsOf(st, far), end = [st.length, 0], memo = new Map(); const sh = (a, b, key) => { const id = a + '|' + b + key; if (!memo.has(id)) { const s = take(st, a, b); memo.set(id, s.length ? [shape(s, key, step) + over(s, keys.indexOf(key)), s] : [9, s]); } return memo.get(id); };
    K.forEach((a, i) => {
      const [sc, cs] = sh([0, 0], a, keys[0]); if (!cs.length || sc + a[2] > best[0]) return;
      for (const b of f ? K.slice(i + 1) : [[...end, 0]]) { const [sv, vs] = sh(a, b, keys[1]); if (!vs.length || sc + sv + a[2] + b[2] > best[0]) continue; const [sf, fs] = f ? sh(b, end, keys[2]) : [0, null]; if (f && !fs.length) continue; const t = sc + sv + sf + a[2] + b[2] + layout(cs, vs, fs, kd, all) * 1.3; if (t < best[0]) best = [t, f ? [cs, vs, fs] : [cs, vs], (a[1] > 0) + (b[1] > 0)]; }
    });
  }
  // 획을 나중에 더 그었거나 사진이라 순서를 모를 때: 자리로 나눈 뒤 하나씩 옮겨 보며 더 나은 쪽을 고른다
  const improve = (pieces, lab, cut) => {
    const parts = (l) => keys.map((_, i) => pieces.filter((_, j) => l[j] === i)); let cur = total(parts(lab)) + cut;
    for (let round = 0; round < 5; round++) { let mv = null; for (let j = 0; j < pieces.length; j++) for (let k = 0; k < n; k++) { if (lab[j] === k) continue; const l = lab.slice(); l[j] = k; const t = total(parts(l)) + cut; if (t < cur - 0.05) { cur = t; mv = l; } } if (!mv) break; lab = mv; }
    if (cur < best[0]) best = [cur, parts(lab), cut ? 1 : 0];
  };
  if (best[1]) { const pieces = best[1].flat(), lab = best[1].flatMap((p, i) => p.map(() => i)); improve(pieces, lab, best[2] * PEN); }
  if (!ordered || best[0] / n > 0.85 || !best[1]) {
    if (st.length >= n) {
      const W = all[2] - all[0] || 1, H = all[3] - all[1] || 1, T = TPL[hk(v) + (f ? 1 : 0)].map((b, i) => put((i === 1 ? V : C)[keys[i][1]], ...b).flatMap((s) => resample(s, 0.06)));
      const lab = st.map((s) => { const d = T.map((t) => { let k = 0; const q = resample(s, step * 2); for (const p of q) { let o = 9; for (const r of t) o = Math.min(o, hyp((p[0] - all[0]) / W - r[0], (p[1] - all[1]) / H - r[1])); k += o; } return k / q.length; }); return d.indexOf(Math.min(...d)); });
      for (let i = 0; i < n; i++) if (!lab.includes(i)) { const y = st.map((s) => box([s])), o = i === 0 ? y.reduce((a, b, j) => (b[1] + b[0] < y[a][1] + y[a][0] ? j : a), 0) : i === 2 ? y.reduce((a, b, j) => (b[3] > y[a][3] ? j : a), 0) : y.reduce((a, b, j) => (b[2] > y[a][2] ? j : a), 0); lab[o] = i; }
      improve(st, lab, 0);
    }
  }
  if (!best[1]) return null;
  return { parts: best[1], cost: best[0] / n, cut: best[2], q: best[1].map((p, i) => shape(p, keys[i], step)) };
}

// ── 조립 ──────────────────────────────────────────────
const SIM = ['ㅏㅑㅐㅒ', 'ㅓㅕㅔㅖ', 'ㅏㅣ', 'ㅗㅛ', 'ㅜㅠ', 'ㅡㅜ', 'ㅡㅗ', 'ㅘㅙㅚ', 'ㅝㅞㅟ', 'ㅚㅟㅢ'];
const near = (a, b) => (a === b ? 0 : SIM.some((s) => s.includes(a) && s.includes(b)) ? 0.35 : 0.7);
function rnd(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
const xf = (ss, sx, sy, ox, oy) => ss.map((s) => s.map((p) => [(p[0] - ox) * sx, (p[1] - oy) * sy, p[2]]));
const shift = (ss, dx, dy) => ss.map((s) => s.map((p) => [p[0] + dx, p[1] + dy, p[2]]));
const Q = (v) => Math.round(v / 0.07) * 0.07;
const MID = 330;
/** glyphs: Map(글자 → {strokes, parts, cut, q}), thick: 칸 1000 기준 펜 굵기 */
export class Hand {
  constructor(glyphs, thick = 44) {
    this.g = glyphs; this.han = [...glyphs].filter(([c, o]) => isHan(c) && o.parts); const H = [...glyphs].filter(([c]) => isHan(c)).map(([, o]) => { const b = box(o.strokes); return b[3] - b[1]; });
    const anyH = [...glyphs.values()].map((o) => { const b = box(o.strokes); return b[3] - b[1]; }); this.h = median(H) || Math.max(...anyH, 200); this.K = 740 / Math.max(this.h, 60); this.T = clamp(thick * this.K, 20, 120); this.pad = this.h * 0.18;
    const by = {}; for (const [c] of this.han) { (by[this.cls(c)] ??= []).push(this.size(glyphs.get(c).strokes)); } const all = median(Object.values(by).flat()); this.med = (k) => (by[k] ? median(by[k]) : all);
    this.info = this.han.map(([ch, o]) => { const [c, v, f] = split(ch), b = box(o.strokes), s = (this.med(this.cls(ch)) / this.size(o.strokes)) ** 0.75 * this.K, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; const L = this.level(o.strokes), nz = (ss) => ss.map((q) => q.map((p) => [(p[0] - cx) * s, -(p[1] - cy) * s, (p[2] ?? 50) * L])); return { ch, c, v, f, parts: o.parts.map(nz), all: nz(o.strokes), cut: o.cut || 0, q: o.q ? [...o.q] : [0.6, 0.6, 0.6], bad: Math.max(0, (o.cost || 0.6) - 0.62) }; });
    { // 조각의 좋고 나쁨은 같은 자모끼리 견준다: 가장 잘 맞는 것보다 많이 어긋나면 잘못 나뉜 조각일 때가 많다
      const lo = {}; const each = (f) => this.info.forEach((i) => [i.c, i.v, i.f].forEach((j, k) => j && f(i, k, (k === 1 ? 'V' : 'C') + j))); each((i, k, j) => (lo[j] ??= []).push(i.q[k])); for (const j in lo) lo[j].sort((a, b) => a - b); each((i, k, j) => { i.rel ??= [0, 0, 0]; i.rel[k] = pos(i.q[k] - lo[j][Math.floor((lo[j].length - 1) * 0.25)]); }); this.lo = lo; }
    this.byCh = new Map(this.info.map((i) => [i.ch, i])); this.cs = new Set(); this.vs = new Set(); this.fs = new Set(); for (const i of this.info) { this.cs.add(i.c); this.vs.add(i.v); if (i.f) this.fs.add(i.f); }
    this.geo = new Map(); this.memo = new Map();
  }
  cls(ch) { const [, v, f] = split(ch); return hk(v) + (f ? 1 : 0); }
  size(ss) { const b = box(ss); return Math.sqrt((b[2] - b[0] + this.pad) * (b[3] - b[1] + this.pad)); }
  level(ss) { return (50 / Math.max(median(ss.flat().map((p) => p[2] ?? 50)), 1)) ** 0.7 * 1; }
  hasC(j) { return this.cs.has(j) || this.fs.has(j); }
  hasCF(j) { return this.hasC(j) || (PAIR[j] ? [...PAIR[j]].every((x) => this.hasC(x)) : false); }
  can(ch) { if (this.g.has(ch) && !isHan(ch)) return true; if (!isHan(ch)) return ch === '_' && this.g.has('-'); if (this.byCh.has(ch)) return true; const [c, v, f] = split(ch); return this.hasCF(c) && this.vs.has(v) && (!f || this.hasCF(f)); }
  /** 아직 만들 수 없게 하는 자모 */
  lacking(ch) { if (this.can(ch)) return []; if (!isHan(ch)) return [ch]; const [c, v, f] = split(ch); return [...(this.hasCF(c) ? [] : [c]), ...(this.vs.has(v) ? [] : [v]), ...(!f || this.hasCF(f) ? [] : [f])]; }
  best(k, score) { if (this.memo.has(k)) return this.memo.get(k); let b = null; for (const i of this.info) { const s = score(i); if (s == null) continue; const t = s + 0.35 * i.cut + 0.22 * rnd(k + i.ch); if (!b || t < b[0]) b = [t, i]; } this.memo.set(k, b && b[1]); return b && b[1]; }
  pickV(c, v, f) { return this.best(`v${c}${v}${f}`, (i) => (i.v !== v ? null : (!!i.f !== !!f ? 3 : 0) + (i.c === c ? 0 : 0.5) + (i.f === f ? 0 : f ? 0.3 : 0) + 3 * i.rel[1] + i.bad)); }
  pickJ(j, first, v, f, base) {
    const own = (i) => (first ? i.c === j : i.f === j), alt = (i) => (first ? i.f === j : i.c === j);
    const r = this.best(`${first ? 'c' : 'f'}${j}${v}${f}${base}`, (i) => { const o = own(i); if (!o && !alt(i)) return null; const ph = hk(i.v), h = hk(v); return (i.ch === base ? 0 : 0.05) + (o ? 0 : 2.5) + (ph === h ? 0 : first ? (ph === 'C' || h === 'C' ? 1 : 2) : 0.5) + near(v, i.v) * (first ? 1 : 0.5) + (first && !!i.f !== !!f ? 0.8 : 0) + 3 * i.rel[o === first ? 0 : 2] + i.bad; });
    if (r) return { key: r.ch + (own(r) === first ? 0 : 2), ss: r.parts[own(r) === first ? 0 : 2], ch: own(r) ? r.ch : '' };
    if (!PAIR[j]) return null; const [a, b] = [...PAIR[j]].map((x) => this.pickJ(x, first, v, f, base)); if (!a || !b) return null; // 겹자모가 없으면 홑자모 둘을 나란히
    const A = box(a.ss), B = box(b.ss), h = Math.max(A[3] - A[1], B[3] - B[1], 1), fitTo = (ss, X, x0) => { const w = Math.max(X[2] - X[0], 1), sx = Math.min(0.62, (h * 0.55) / w); return shift(xf(ss, sx, 0.88, (X[0] + X[2]) / 2, (X[1] + X[3]) / 2), x0, 0); };
    const g = h * 0.31; return { key: `${a.key}+${b.key}`, ss: [...fitTo(a.ss, A, -g), ...fitTo(b.ss, B, g)], ch: '' };
  }
  /** 조각 하나를 크기 단계(0.07)로 맞춘 모양. 폰트에서는 이 모양 하나가 부품 글리프가 된다. */
  piece(key, ss, sx, sy) { sx = Q(sx) || 0.07; sy = Q(sy) || 0.07; const k = `${key}|${sx.toFixed(2)}|${sy.toFixed(2)}`; let p = this.geo.get(k); if (!p) { const b = box(ss), g = xf(ss, sx, sy, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2); p = { k, key, src: ss, sx, sy, ss: g, b: box(g), pts: Float32Array.from(g.flatMap((s) => resample(s, 14)).flatMap((q) => [q[0], q[1]])) }; this.geo.set(k, p); } return p; }
  dist(a, ax, ay, list) { let m = 1e9; for (const [b, bx, by] of list) { const dx = ax - bx, dy = ay - by; for (let i = 0; i < a.pts.length; i += 2) { const x = a.pts[i] + dx, y = a.pts[i + 1] + dy; for (let j = 0; j < b.pts.length; j += 2) { const p = x - b.pts[j], q = y - b.pts[j + 1], d = p * p + q * q; if (d < m) m = d; } } } return Math.sqrt(m); }
  apart(p, x, y, list, dx, dy, gap, most = 60) { for (let n = 0; n < most && this.dist(p, x, y, list) < gap; n++) { x += dx * 6; y += dy * 6; } return [x, y]; }
  close(p, x, y, list, dx, dy, gap, most = 30) { for (let n = 0; n < most && this.dist(p, x, y, list) > gap; n++) { x += dx * 6; y += dy * 6; } return [x, y]; }
  /** 글자 → 놓을 조각 [[조각, x, y], …] (가운데가 0,0) */
  compose(ch) {
    const [c, v, f] = split(ch), B = this.pickV(c, v, f); if (!B) return null; const kd = hk(v), T = this.T, mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; let vb = box(B.parts[1]), sy = 1, vy = mid(vb)[1];
    if (!!B.f !== !!f) { sy = f ? 0.75 : 1.2; const h = (vb[3] - vb[1]) * sy, top = vb[3] + (f ? 40 : 0); vy = top - h / 2; }
    const VP = this.piece(B.ch + 1, B.parts[1], 1, sy), out = [[VP, mid(vb)[0], vy]];
    const fit = (src, slot) => { const a = box(src), aw = Math.max(a[2] - a[0], 60), ah = Math.max(a[3] - a[1], 60), bw = Math.max(slot[2] - slot[0], 60), bh = Math.max(slot[3] - slot[1], 60); let sx = clamp((bw / aw) ** 0.6, 0.72, 1.35), s2 = clamp((bh / ah) ** 0.6, 0.72, 1.35); const m = Math.sqrt(sx * s2); sx = m * (sx / m) ** 0.6; s2 = m * (s2 / m) ** 0.6; const p = mid(a), q = mid(slot); return [sx, s2, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
    const cd = this.pickJ(c, true, v, f, B.ch); if (!cd) return null; let CP, x, y; const slot = box(B.parts[0]);
    if (cd.ch === B.ch) { CP = this.piece(cd.key, cd.ss, 1, 1); [x, y] = mid(slot); }
    else { const [sx, s2, X, Y] = fit(cd.ss, slot); CP = this.piece(cd.key, cd.ss, sx, s2); [x, y] = [X, Y]; if (kd === 'V') { [x, y] = this.apart(CP, x, y, out, -1, 0, T + 14); [x, y] = this.close(CP, x, y, out, 1, 0, 95); } else if (kd === 'H') { [x, y] = this.apart(CP, x, y, out, 0, 1, T + 8); [x, y] = this.close(CP, x, y, out, 0, -1, 75); } else [x, y] = this.apart(CP, x, y, out, -0.6, 0.8, T + 8); }
    out.unshift([CP, x, y]);
    if (f) { const fd = this.pickJ(f, false, v, f, B.ch); if (!fd) return null; let FP; const fs = B.f ? box(B.parts[2]) : [-150, -380, 150, -150]; if (fd.ch === B.ch) { FP = this.piece(fd.key, fd.ss, 1, 1); [x, y] = mid(fs); } else { const [sx, s2, X, Y] = fit(fd.ss, fs); FP = this.piece(fd.key, fd.ss, sx, s2); [x, y] = [X, Y]; } if (fd.ch !== B.ch || cd.ch !== B.ch) { [x, y] = this.apart(FP, x, y, out, 0, -1, T + 10); [x, y] = this.close(FP, x, y, out, 0, 1, 80); } out.push([FP, x, y]); }
    let b = [1e9, 1e9, -1e9, -1e9]; for (const [p, X, Y] of out) b = [Math.min(b[0], p.b[0] + X), Math.min(b[1], p.b[1] + Y), Math.max(b[2], p.b[2] + X), Math.max(b[3], p.b[3] + Y)]; const [mx, my] = mid(b), h = b[3] - b[1], s = h > 780 ? 780 / h : 1; // 너무 길쭉하면 굵기는 두고 조각의 높이만 줄인다
    return { comps: out.map(([p, X, Y]) => [s < 0.97 ? this.piece(p.key, p.src, p.sx, p.sy * s) : p, X - mx, (Y - my) * s]), w: b[2] - b[0] };
  }
  advance(w) { return Math.round(clamp(w + 104 + this.T, 560, 900)); }
  /** 글자 하나 → {contours, adv} 또는 {comps, adv}. 만들 수 없으면 null */
  glyph(ch) {
    if (isHan(ch)) {
      const own = this.byCh.get(ch); if (own) { const b = box(own.all), a = this.advance(b[2] - b[0]); return { adv: a, contours: ink(shift(own.all, a / 2 - (b[0] + b[2]) / 2, MID - (b[1] + b[3]) / 2), this.T) }; }
      const r = this.compose(ch); if (!r) return null; const a = this.advance(r.w); return { adv: a, s: 1, comps: r.comps.map(([p, x, y]) => [p, x + a / 2, y + MID]) };
    }
    if (ch >= 'ㄱ' && ch <= 'ㅣ') return this.jamo(ch); return this.latin(ch);
  }
  jamo(j) {
    const cons = !!C[j]; let ss = null; if (cons) { const r = this.pickJ(j, true, 'ㅏ', '', '') || this.pickJ(j, false, 'ㅏ', '', ''); ss = r && r.ss; } else { const i = this.pickV('ㅇ', j, ''); ss = i && i.parts[1]; } if (!ss) return null;
    const b = box(ss), w = b[2] - b[0], h = b[3] - b[1], [tw, th] = cons ? [480, 480] : [520, 560], s = Math.min(th / Math.max(h, 1), tw / Math.max(w, 1), 2.2), a = Math.round(Math.max(w * s + 110 + this.T, 330)); return { adv: a, contours: ink(shift(xf(ss, s, s, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2), a / 2, 290), this.T) };
  }
  latin(ch) {
    const o = this.g.get(ch), T = this.T; if (ch === '·' || ch === '…') { if (!this.g.has('.')) return null; const xs = ch === '·' ? [110] : [90, 250, 410]; return { adv: ch === '·' ? 220 : 500, contours: ink(xs.map((x) => [[x, ch === '·' ? 290 : 20, 50]]), T) }; }
    if (!o) { const line = { _: [470, -90, 500], '–': [420, 270, 520], '—': [760, 270, 860] }[ch], d = line && this.g.get('-'); if (!d) return null; const b = box(d.strokes), w = Math.max(b[2] - b[0], 1); return { adv: line[2], contours: ink(d.strokes.map((s) => s.map((p) => [((p[0] - b[0]) * line[0]) / w + (line[2] - line[0]) / 2, -(p[1] - b[1]) * this.K * 0.8 + line[1], 50])), T) }; }
    const L = this.level(o.strokes), K = this.K, b = box(o.strokes), h = Math.max((b[3] - b[1]) * K, 40), cy = (b[1] + b[3]) / 2; const at = (lo, hi) => [(hi - lo) / h, (lo + hi) / 2], raw = (y, s = 1) => [s, y]; let r; const CAP = 560, XH = 365, D = -170;
    if (/[0-9A-Z]/.test(ch)) r = at(0, CAP); else if ('acemnorsuvwxz'.includes(ch)) r = at(0, XH); else if ('bdfhkl'.includes(ch)) r = at(0, CAP + 30); else if (ch === 't') r = at(0, 500); else if (ch === 'i') r = at(0, 530); else if ('gpqy'.includes(ch)) r = at(D, XH); else if (ch === 'j') r = at(D, 530);
    else if ('!?&%#'.includes(ch)) r = at(0, CAP + 20); else if (ch === '$') r = at(-50, 620); else if (ch === '@') r = at(-70, 520); else if ('()[]{}|/\\'.includes(ch)) r = at(-110, 650); else if (ch === '.') r = raw(20); else if (ch === ',') r = raw(5); else if ('\'"`'.includes(ch)) r = raw(560); else if (ch === '^') r = raw(520); else if (ch === '*') r = raw(470, 1.3); else if (ch === ':') r = at(20, 330); else if (ch === ';') r = at(-60, 330); else r = raw(270, 1.15);
    const s = Math.min(r[0], 6) * K, w = (b[2] - b[0]) * s; return { adv: Math.round(w + 90 + T), contours: ink(o.strokes.map((q) => q.map((p) => [(p[0] - b[0]) * s + 45 + T / 2, -(p[1] - cy) * s + r[1], (p[2] ?? 50) * L])), T) };
  }
  /** 화면에 바로 그릴 외곽선(글자 좌표, y는 위가 +) */
  outline(ch) { const g = this.glyph(ch); if (!g) return null; const cs = g.contours || g.comps.flatMap(([p, x, y]) => this.inkOf(p).map((c) => c.map((q) => [q[0] * g.s + x, q[1] * g.s + y, q[2]]))); return { adv: g.adv, contours: cs }; }
  inkOf(p) { return (p.ink ??= ink(p.ss, this.T)); }
}
// ── 획 → 외곽선. 점은 [x, y, 선 위인지(1)/조절점인지(0)]
function smooth(s) {
  const q = s.filter((p, i) => !i || hyp(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) > 1.5); if (q.length < 3) return q; const e = [q[0].map((v, k) => 2 * v - q[1][k]), ...q, q.at(-1).map((v, k) => 2 * v - q.at(-2)[k])], out = [];
  for (let i = 1; i < e.length - 2; i++) { const [a, b, c, d] = e.slice(i - 1, i + 3), n = Math.max(1, Math.floor(hyp(c[0] - b[0], c[1] - b[1]) / 16)); for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } } out.push(q.at(-1)); return out;
}
function disc(x, y, r) { return Array.from({ length: 10 }, (_, i) => { const t = (-i / 10) * 2 * Math.PI; return [x + r * 1.05 * Math.cos(t), y + r * 1.05 * Math.sin(t), 0]; }); }
export function ink(ss, T) {
  const out = [];
  for (const s0 of ss) {
    const s = smooth(s0); let len = 0; for (let i = 1; i < s.length; i++) len += hyp(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); if (s.length === 1 || len < T * 0.35) { const b = box([s]); out.push(disc((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, T * 0.62)); continue; }
    const pr = s.map((_, i) => { let k = 0; for (let j = -2; j <= 2; j++) k += s[clamp(i + j, 0, s.length - 1)][2] ?? 50; return k / 5; }), R = pr.map((p) => (T / 2) * clamp(1 + 0.45 * (p / 50 - 1), 0.78, 1.25)); const dir = (i) => Math.atan2(s[i + 1][1] - s[i][1], s[i + 1][0] - s[i][0]);
    let a = 0; for (let i = 1; i < s.length; i++) { const last = i === s.length - 1; let t = 0; if (!last) { t = Math.abs(dir(i) - dir(i - 1)); if (t > Math.PI) t = 2 * Math.PI - t; } if (last || t > 0.6) { out.push(band(s.slice(a, i + 1), R.slice(a, i + 1))); a = i; } }
  }
  return out;
}
function band(s, R) { // 꺾이지 않는 토막 하나를 둥근 끝이 있는 띠로
  const n = s.length, L = [], Rr = [], ang = (i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  for (let i = 0; i < n; i++) { const t = ang(i), x = Math.sin(t) * R[i], y = Math.cos(t) * R[i]; L.push([s[i][0] - x, s[i][1] + y, i === 0 || i === n - 1 ? 1 : 0]); Rr.push([s[i][0] + x, s[i][1] - y, i === 0 || i === n - 1 ? 1 : 0]); }
  const cap = (p, t, r) => [0.25, 0.5, 0.75].map((k) => { const a = t + Math.PI / 2 - k * Math.PI; return [p[0] + Math.cos(a) * r * 1.06, p[1] + Math.sin(a) * r * 1.06, 0]; });
  return [...L, ...cap(s[n - 1], ang(n - 1), R[n - 1]), ...Rr.reverse(), ...cap(s[0], ang(0) + Math.PI, R[0])]; // 시계 방향(y 위) → 겹쳐도 모두 채워진다
}
export function toPath(contours, sx, sy, dx, dy) {
  const P = (p) => `${(p[0] * sx + dx).toFixed(1)} ${(p[1] * sy + dy).toFixed(1)}`, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let d = '';
  for (const c of contours) { const n = c.length; let i0 = c.findIndex((p) => p[2]); const st = i0 < 0 ? mid(c[n - 1], c[0]) : c[i0]; if (i0 < 0) i0 = n - 1; d += `M${P(st)}`; let off = null; for (let k = 1; k <= n; k++) { const p = c[(i0 + k) % n], end = k === n; if (end) { d += off ? `Q${P(off)} ${P(st)}` : `L${P(st)}`; break; } if (p[2]) { d += off ? `Q${P(off)} ${P(p)}` : `L${P(p)}`; off = null; } else { if (off) d += `Q${P(off)} ${P(mid(off, p))}`; off = p; } } d += 'Z'; }
  return d;
}
export function explain(ch, P) { const [c, v, f] = split(ch), all = box(P.flat()), step = Math.max(all[2] - all[0], all[3] - all[1]) / 50, k = ['C' + c, 'V' + v, 'C' + f]; return P.map((p, i) => `${k[i][1]} ${p.length}획 ${shape(p, k[i], step).toFixed(2)}`).join(' | ') + ' | 자리 ' + layout(P[0], P[1], P[2], kind(v), all).toFixed(2); }
