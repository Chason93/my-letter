// txt와 PDF에서 글을 꺼낸다. 파일은 브라우저 안에서만 읽는다.
export const MAX_TEXT = 20000;
export async function readText(file) {
  const name = file.name || '', pdf = /\.pdf$/i.test(name) || file.type === 'application/pdf'; if (file.size > 20e6) return { error: '파일이 너무 커요. 20MB까지 올릴 수 있어요.' }; const buf = new Uint8Array(await file.arrayBuffer()); let r;
  if (pdf) r = await fromPdf(buf); else if (/\.txt$/i.test(name) || file.type.startsWith('text/')) r = { text: decode(buf) }; else return { error: 'txt나 PDF 파일만 올릴 수 있어요. 한글·워드 문서는 PDF로 저장해서 올려 주세요.' };
  if (r.error) return r; let t = (r.text || '').normalize('NFC').replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(/[ \t]+$/gm, '').trim(); if (!t) return { error: pdf ? '이 PDF에는 글자 정보가 없어요. 스캔한 그림이면 읽을 수 없으니, 글을 복사해 붙여 넣어 주세요.' : '파일이 비어 있어요.' }; const cut = t.length > MAX_TEXT; return { text: cut ? t.slice(0, MAX_TEXT) : t, cut, pdf };
}
export function decode(b) { const d = (e, f) => { try { return new TextDecoder(e, { fatal: f }).decode(b); } catch { return null; } }; if (b[0] === 0xff && b[1] === 0xfe) return d('utf-16le', false); if (b[0] === 0xfe && b[1] === 0xff) return d('utf-16be', false); return d('utf-8', true) ?? d('euc-kr', true) ?? d('utf-8', false); }
async function fromPdf(data) {
  let lib; try { lib = await import('./vendor/pdf.min.mjs'); } catch { return { error: 'PDF 읽는 기능을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 올려 주세요.' }; } lib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
  try {
    const doc = await lib.getDocument({ data, cMapUrl: new URL('./vendor/cmaps/', import.meta.url).href, cMapPacked: true, isEvalSupported: false }).promise, out = []; for (let n = 1; n <= Math.min(doc.numPages, 50); n++) { const pg = await doc.getPage(n), c = await pg.getTextContent(); out.push(join(c.items)); } return { text: out.join('\n').replace(/\n{3,}/g, '\n\n') };
  } catch (e) { return { error: e?.name === 'PasswordException' ? '암호가 걸린 PDF예요. 암호를 풀고 다시 올려 주세요.' : 'PDF를 읽지 못했어요. 파일이 깨졌거나 PDF가 아닐 수 있어요.' }; }
}
/** 글자 조각들을 줄로, 줄을 문단으로. 오른쪽 끝까지 찬 줄은 다음 줄과 이어지는 것으로 본다. */
export function join(items) {
  const all = items.map((i) => i.str || '').join(''), wide = (all.match(/ /g) || []).length > all.length * 0.05 ? 0.5 : 0.18; // 띄어쓰기가 글자로 들어 있으면 틈으로 짐작하지 않는다
  const lines = []; for (const it of items) { if (typeof it.str !== 'string' || (!it.str.trim() && !it.str)) continue; const [a, b, , , x, y] = it.transform, h = Math.hypot(a, b) || it.height || 10; let l = lines.at(-1); if (!l || Math.abs(l.y - y) > h * 0.5) { if (!it.str.trim()) { if (l) l.sp = true; continue; } l = { y, h, x0: x, x1: x, t: '' }; lines.push(l); } else if (x - l.x1 > h * wide && l.t && !/\s$/.test(l.t) && !/^\s/.test(it.str)) l.t += ' '; l.t += it.str; l.x1 = Math.max(l.x1, x + (it.width || 0)); l.x0 = Math.min(l.x0, x); l.h = Math.max(l.h, h); }
  if (!lines.length) return ''; const right = Math.max(...lines.map((l) => l.x1)), left = Math.min(...lines.map((l) => l.x0)), gaps = lines.slice(1).map((l, i) => lines[i].y - l.y).filter((g) => g > 0).sort((p, q) => p - q), gap = gaps[Math.floor(gaps.length * 0.3)] || 0; let t = lines[0].t.trimEnd();
  for (let i = 1; i < lines.length; i++) { const p = lines[i - 1], l = lines[i], g = p.y - l.y, full = p.x1 > right - Math.max(p.h * 2.2, (right - left) * 0.09), same = g > 0 && g < gap * 1.45, ind = l.x0 > left + l.h * 0.7; if (same && full && !ind && right - left > p.h * 12) t += (/\s$/.test(p.t) || p.sp || /[.,!?]$/.test(p.t.trim()) || /^[A-Za-z]/.test(l.t) ? ' ' : ' ') + l.t.trim(); else t += (gap && g > gap * 1.6 ? '\n\n' : '\n') + l.t.trimEnd(); } return t;
}
