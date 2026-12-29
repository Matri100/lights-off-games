// Runs when the site is built: fetches the Neon Freefall models and pictures, makes them small, and measures where you can stand on each plane.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, quantize, textureCompress } from '@gltf-transform/functions'; import sharp from 'sharp'; import fs from 'node:fs';
const OUT = new URL('../public/neon-freefall/', import.meta.url).pathname, CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_3NbXrRICgxDaZxGC9V0mhslU3KV/hf_20261229_', LIVE = 'https://lights-off-games-production.up.railway.app/neon-freefall/';
// turn: radians so that the nose points to -z. size: metres for the model's unit. eng: engine flames [x, y, z, radius] in model units after turning
const MODELS = {
  cargo: { src: '184809_0fe681af-0ac9-4bd9-b468-5d4c7206b5af', tex: 1536, turn: Math.PI, size: 46, c: .4, eng: [[.233, -.01, .06, .02], [-.233, -.01, .06, .02], [0, .02, .47, .026]] },
  fighter: { src: '184810_9377acc0-ac98-45a7-9829-56f71180fd09', tex: 1024, turn: -Math.PI / 2, size: 17, c: .35, eng: [[.083, .03, .36, .03], [-.083, .03, .36, .03]] },
  bomber: { src: '184811_8dfeb919-80ab-4998-8a56-b2febb2f287f', tex: 1536, turn: 0, size: 44, c: .4, eng: [[.211, -.01, .13, .02], [-.211, -.01, .13, .02]] },
  airship: { src: '184812_dc23d4ca-e441-4c3d-a009-fd3110f686de', tex: 2048, turn: Math.PI / 2, size: 112, c: .8, eng: [[0, 0, .45, .035]] },
  soldier: { src: '184813_ede1fed1-506f-425e-b54b-a2371d7407e1', tex: 1024, turn: -2.42, size: 1.86 },
  gun: { src: '184814_cc334e30-a2c0-414f-8fb4-21cc4c8f8c7b', tex: 1024, turn: 3.405, size: .4, back: .405 }
};
const PICS = { sky: ['184751_f9addf08-fb2d-4fda-bf02-b8b87d3bb153', 3072], facade: ['184753_05f325f5-2b43-4408-aa0d-21e08bd5d427', 1024], ads: ['184755_f22799da-0add-466a-961b-2372bfe2b234', 1024] };
const get = async u => { for (let i = 0; ; i++) { try { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return new Uint8Array(await r.arrayBuffer()); } catch (e) { if (i >= 3) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); } } };
function measure(k, m, root) {
  const cs = Math.cos(m.turn), sn = Math.sin(m.turn), tri = [], v = [0, 0, 0];
  for (const n of root.listNodes()) { const me = n.getMesh(); if (!me) continue; const M = n.getWorldMatrix(); for (const p of me.listPrimitives()) { const a = p.getAttribute('POSITION'), P = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); const x = M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12], y = M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13], z = M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]; P.push([(x * cs + z * sn) * m.size, y * m.size, (-x * sn + z * cs) * m.size]); } const I = p.getIndices().getArray(); for (let i = 0; i < I.length; i += 3) tri.push([P[I[i]], P[I[i + 1]], P[I[i + 2]]]); } }
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const t of tri) for (const p of t) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  const o = { m: [m.turn, m.size, k === 'soldier' ? -lo[1] : 0] };
  if (k === 'soldier') return o;
  if (k === 'gun') { let n = 0, s = [0, 0, 0]; for (const t of tri) for (const p of t) if (p[2] < lo[2] + .012) { n++; for (let i = 0; i < 3; i++) s[i] += p[i]; } o.muzzle = [s[0] / n, s[1] / n, lo[2]]; o.box = [lo, hi]; return o; }
  const c = m.c, nx = Math.ceil((hi[0] - lo[0]) / c), nz = Math.ceil((hi[2] - lo[2]) / c), T = new Float64Array(nx * nz).fill(-1e9), B = new Float64Array(nx * nz).fill(1e9), put = (i, j, y) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return; const q = j * nx + i; if (y > T[q]) T[q] = y; if (y < B[q]) B[q] = y; };
  for (const [a, b, d] of tri) { for (const p of [a, b, d]) put(Math.min(nx - 1, Math.floor((p[0] - lo[0]) / c)), Math.min(nz - 1, Math.floor((p[2] - lo[2]) / c)), p[1]); const D = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2]); if (Math.abs(D) < 1e-9) continue;
    const i0 = Math.floor((Math.min(a[0], b[0], d[0]) - lo[0]) / c), i1 = Math.floor((Math.max(a[0], b[0], d[0]) - lo[0]) / c), j0 = Math.floor((Math.min(a[2], b[2], d[2]) - lo[2]) / c), j1 = Math.floor((Math.max(a[2], b[2], d[2]) - lo[2]) / c);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const [fx, fz] of [[.5, .5], [.2, .2], [.8, .8], [.2, .8], [.8, .2]]) { const x = lo[0] + (i + fx) * c, z = lo[2] + (j + fz) * c, u = ((b[2] - d[2]) * (x - d[0]) + (d[0] - b[0]) * (z - d[2])) / D, w = ((d[2] - a[2]) * (x - d[0]) + (a[0] - d[0]) * (z - d[2])) / D; if (u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6) put(i, j, u * a[1] + w * b[1] + (1 - u - w) * d[1]); } }
  // knock off aerials and spikes, so you don't trip over them
  const has = q => T[q] > -1e8, at = (A, i, j) => i < 0 || j < 0 || i >= nx || j >= nz || !has(j * nx + i) ? null : A[j * nx + i];
  for (let r = 0; r < 2; r++) { const N = T.slice(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const q = j * nx + i; if (!has(q)) continue; const l = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const h = at(T, i + a, j + b); if (h !== null) l.push(h); } l.sort((a, b) => a - b); const md = l[l.length >> 1]; if (l.length < 4) { N[q] = -1e9; continue; } if (T[q] - md > .45) N[q] = md; } T.set(N); }
  for (let q = 0; q < T.length; q++) if (has(q) && T[q] - B[q] < .3) B[q] = T[q] - .3;
  const near = (i, j, r) => { let mn = 1e9, mx = -1e9, miss = 0; const R = Math.ceil(r / c); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { if (a * a + b * b > R * R) continue; const h = at(T, i + a, j + b); if (h === null) miss++; else { mn = Math.min(mn, h); mx = Math.max(mx, h); } } return { flat: mx - mn, miss }; };
  const xz = q => [+(lo[0] + (q % nx + .5) * c).toFixed(2), +(lo[2] + ((q / nx | 0) + .5) * c).toFixed(2)], spread = (L, n) => { const out = []; if (!L.length) return out; let d = L.map(() => 1e9), k2 = L.reduce((b, q, i) => { const p = xz(q), e = xz(L[b]); return Math.hypot(...p) < Math.hypot(...e) ? i : b; }, 0); for (let n2 = 0; n2 < n; n2++) { const p = xz(L[k2]); out.push(p); let bd = -1; L.forEach((q, i) => { const e = xz(q); d[i] = Math.min(d[i], Math.hypot(e[0] - p[0], e[1] - p[1])); if (d[i] > bd) { bd = d[i]; k2 = i; } }); if (bd < 1.2) break; } return out; };
  const flat = [], grab = []; for (let q = 0; q < T.length; q++) { if (!has(q)) continue; const i = q % nx, j = q / nx | 0, a = near(i, j, k === 'airship' ? 2.4 : k === 'fighter' ? .8 : 1.3), b = near(i, j, .9); if (!a.miss && a.flat < (k === 'airship' ? 1.5 : k === 'fighter' ? .8 : .9)) flat.push(q); if (!b.miss && b.flat < 1.6) grab.push(q); }
  const spots = spread(flat, k === 'airship' ? 40 : 26), grabs = spread(grab, k === 'airship' ? 60 : 34), len = nz * c;
  Object.assign(o, { c, nx, nz, x0: +lo[0].toFixed(3), z0: +lo[2].toFixed(3), top: [...T].map(t => t > -1e8 ? Math.round(t * 100) : -9999), bot: [...B].map((t, q) => has(q) ? Math.round(t * 100) : -9999), spots, grabs, eng: m.eng.map(e => e.map(x => +(x * m.size).toFixed(2))) });
  const best = f => spots.slice().sort((a, b) => f(a) - f(b))[0];
  if (k === 'cargo') o.start = best(p => Math.abs(p[0]) + Math.abs(p[1] - len * .3)); if (k === 'bomber') o.turret = best(p => Math.abs(p[0]) * 1.5 + Math.abs(p[1] - 2)); if (k === 'airship') { const got = []; for (const f of [-.3, -.1, .1, .3]) { const s = spots.filter(p => !got.includes(p)).sort((a, b) => Math.abs(a[0]) + Math.abs(a[1] - f * len) - Math.abs(b[0]) - Math.abs(b[1] - f * len))[0]; got.push(s); } o.cores = got; o.spots = spots.filter(p => !got.includes(p)); }
  return o;
}
// press everything behind `back` flat: the gun has a plug on its rear that looks like a second barrel
function flatten(m, root) { const s = Math.sin(m.turn), c = Math.cos(m.turn), v = [0, 0, 0]; let n = 0; for (const me of root.listMeshes()) for (const p of me.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); const x = v[0] * c + v[2] * s, z = -v[0] * s + v[2] * c; if (z > m.back) { n++; a.setElement(i, [x * c - m.back * s, v[1], x * s + m.back * c]); } } } console.log('flattened', n); }
async function main() {
  fs.mkdirSync(OUT, { recursive: true }); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), shapes = {};
  for (const [k, m] of Object.entries(MODELS)) { const d = await io.readBinary(await get(CDN + m.src + '.glb')); if (m.back) flatten(m, d.getRoot()); shapes[k] = measure(k, m, d.getRoot());
    await d.transform(dedup(), prune(), weld(), quantize({ quantizePosition: 14, quantizeNormal: 9, quantizeTexcoord: 12 }), textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /baseColor/, resize: [m.tex, m.tex], quality: 84 }), textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /normal|metallic/i, resize: [m.tex / 2, m.tex / 2], quality: 82 }));
    const b = await io.writeBinary(d); fs.writeFileSync(OUT + k + '.glb', b); console.log(k, b.length, shapes[k].spots ? `${shapes[k].spots.length} spots, ${shapes[k].grabs.length} grabs` : ''); }
  fs.writeFileSync(OUT + 'shapes.json', JSON.stringify(shapes));
  for (const [k, [src, w]] of Object.entries(PICS)) { const b = await sharp(await get(CDN + src + '.png')).resize({ width: w }).jpeg({ quality: 86 }).toBuffer(); fs.writeFileSync(OUT + k + '.jpg', b); console.log(k, b.length); }
}
main().catch(async e => { // if the originals are ever gone, carry over the copies the live site already has
  console.warn('building from the originals failed:', e.message, '- copying from the live site'); for (const f of [...Object.keys(MODELS).map(k => k + '.glb'), 'shapes.json', ...Object.keys(PICS).map(k => k + '.jpg')]) fs.writeFileSync(OUT + f, await get(LIVE + f)); });
