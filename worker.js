import { Hand } from './core.js'; import { buildTTF } from './ttf.js';
onmessage = async (e) => { try { const { glyphs, thick, name } = e.data, r = await buildTTF(new Hand(new Map(glyphs), thick), name, (p) => postMessage({ step: p })); postMessage({ done: r }, [r.buffer]); } catch (x) { postMessage({ error: String(x) }); } };
