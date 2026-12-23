// 쪽 그림(JPEG)만 담는 가장 단순한 PDF. 라이브러리 없이 직접 쓴다.
export function imagesToPdf(images, [W, H], title = '') {
  const enc = new TextEncoder(), chunks = [], off = []; let len = 0; const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); len += b.length; };
  const obj = (n, body, stream) => { off[n] = len; push(`${n} 0 obj\n${body}\n`); if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); } push('endobj\n'); };
  const hex = 'FEFF' + [...title].map((c) => [...Array(c.length)].map((_, i) => c.charCodeAt(i).toString(16).padStart(4, '0')).join('')).join('').toUpperCase(), ids = images.map((_, i) => 4 + i * 3);
  push('%PDF-1.4\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10])); obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Kids [${ids.map((i) => i + ' 0 R').join(' ')}] /Count ${ids.length} >>`); obj(3, `<< /Title <${hex}> >>`);
  images.forEach((im, i) => { const p = ids[i], draw = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`; obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /I ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`); obj(p + 1, `<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${im.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpeg.length} >>`, im.jpeg); obj(p + 2, `<< /Length ${draw.length} >>`, draw); });
  const n = 4 + images.length * 3, at = len; push(`xref\n0 ${n}\n0000000000 65535 f \n`); for (let i = 1; i < n; i++) push(`${String(off[i]).padStart(10, '0')} 00000 n \n`); push(`trailer\n<< /Size ${n} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${at}\n%%EOF\n`);
  const out = new Uint8Array(len); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out;
}
