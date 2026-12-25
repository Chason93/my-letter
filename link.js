// 이어 쓰기 주소: 쓴 글씨를 줄여 주소의 # 뒤에 담는다. # 뒤는 서버로 가지 않는다.
// 획은 눈에 띄지 않을 만큼만 줄이고(점은 2칸, 필압은 2 단위), 손으로 고친 초성·중성·받침 나누기도 그대로 옮긴다.
const MARK = 'g=', VER = 1, STEP = 2, MOST = 3e6;

/** 획의 모양과 필압이 거의 그대로인 점은 뺀다 */
function thin(s) {
  if (s.length < 3) return s;
  const a = s[0], b = s.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let far = 0, at = 0;
  for (let i = 1; i < s.length - 1; i++) {
    const p = s[i], t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
    const d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy, (p[2] - a[2] - t * (b[2] - a[2])) / 2); if (d > far) [far, at] = [d, i];
  }
  return far > 2.2 ? [...thin(s.slice(0, at + 1)).slice(0, -1), ...thin(s.slice(at))] : [a, b];
}

class Out {
  constructor() { this.b = []; }
  u(n) { for (n = Math.max(0, Math.round(n)); n > 127; n = Math.floor(n / 128)) this.b.push((n % 128) | 128); this.b.push(n); }
  i(n) { this.u(n < 0 ? -2 * n - 1 : 2 * n); }
  stroke(s) { const q = thin(s.map((p) => [p[0], p[1], p[2] ?? 50])); this.u(q.length); let o = [0, 0, 0]; for (const p of q) { const n = p.map((v) => Math.round(v / STEP)); n.forEach((v, k) => this.i(v - o[k])); o = n; } }
}
class In {
  constructor(b) { this.b = b; this.at = 0; }
  u() { let n = 0, m = 1, c; do { if (this.at >= this.b.length || m > 1e12) throw new Error('끝'); c = this.b[this.at++]; n += (c & 127) * m; m *= 128; } while (c > 127); return n; }
  i() { const n = this.u(); return n % 2 ? -(n + 1) / 2 : n / 2; }
  many(most) { const n = this.u(); if (n > most) throw new Error('너무 많음'); return n; }
  stroke() { const o = [0, 0, 0]; return Array.from({ length: this.many(3000) }, () => { for (let k = 0; k < 3; k++) o[k] += this.i(); return o.map((v) => v * STEP); }); }
}

/** 글씨 파일(dump)과 같은 모양 → 바이트 */
export function encode(d) {
  const w = new Out(), all = Object.entries(d.glyphs); w.u(VER); w.u(d.thick); w.u(d.thickSet ? 1 : 0); w.u(all.length);
  for (const [ch, g] of all) {
    w.u(ch.charCodeAt(0)); w.u((g.p ? 1 : 0) | (g.ph ? 2 : 0) | (g.ed ? 4 : 0) | (g.ok ? 8 : 0)); w.u(g.s.length); g.s.forEach((s) => w.stroke(s)); if (!g.p) continue;
    // 나눈 조각이 획 하나 그대로면 몇 번째 획인지만 적는다
    const ids = new Map(g.s.map((s, i) => [JSON.stringify(s), i + 1])); w.u(g.p.length);
    for (const part of g.p) { w.u(part.length); for (const s of part) { const id = ids.get(JSON.stringify(s)) || 0; w.u(id); if (!id) w.stroke(s); } }
    [0, 1, 2].forEach((k) => w.u((g.q[k] || 0) * 1000)); w.u((g.c || 0) * 1000); w.u((g.e || 0) * 1000);
  }
  return Uint8Array.from(w.b);
}
export function decode(b) {
  const r = new In(b); if (r.u() !== VER) throw new Error('모르는 모양'); const thick = r.u(), thickSet = !!r.u(), glyphs = {};
  for (let n = r.many(12000); n > 0; n--) {
    const ch = String.fromCharCode(r.u()), f = r.u(), g = { s: Array.from({ length: r.many(80) }, () => r.stroke()) };
    if (f & 1) { g.p = Array.from({ length: r.many(3) }, () => Array.from({ length: r.many(80) }, () => { const id = r.u(); if (id > g.s.length) throw new Error('없는 획'); return id ? g.s[id - 1] : r.stroke(); })); g.q = [r.u() / 1000, r.u() / 1000, r.u() / 1000]; g.c = r.u() / 1000; g.e = r.u() / 1000; }
    if (f & 2) g.ph = 1; if (f & 4) g.ed = 1; if (f & 8) g.ok = 1; glyphs[ch] = g;
  }
  return { app: 'my-letter', v: 1, thick, thickSet, glyphs };
}

const pipe = async (b, T) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
const to64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const from64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** 이어 쓰기 주소. 압축을 못 하는 브라우저면 압축 없이 담는다 */
export async function linkOf(d, base) {
  const raw = encode(d); let kind = 'r', b = raw; try { const z = await pipe(raw, CompressionStream); if (z.length < raw.length) [kind, b] = ['z', z]; } catch {}
  return `${base}#${MARK}${kind}${to64(b)}`;
}
export const isLink = (hash) => hash.startsWith('#' + MARK);
/** 주소의 # 뒤 → 글씨 파일과 같은 모양. 잘렸거나 이상하면 오류, 압축을 못 푸는 브라우저면 name이 'old'인 오류 */
export async function readLink(hash) {
  const t = hash.slice(1 + MARK.length), kind = t[0]; if (t.length > MOST || !'rz'.includes(kind || '-')) throw new Error('이상함'); const b = from64(t.slice(1)); if (kind === 'r') return decode(b);
  if (typeof DecompressionStream === 'undefined') throw Object.assign(new Error('풀 수 없음'), { name: 'old' }); return decode(await pipe(b, DecompressionStream));
}
