// Runs when the site is built: fetches Long Shadow's rider, raider and armour pictures and makes them small.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, quantize, textureCompress } from '@gltf-transform/functions'; import sharp from 'sharp'; import fs from 'node:fs';
const OUT = new URL('../public/long-shadow/', import.meta.url).pathname, CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_3NbXrRICgxDaZxGC9V0mhslU3KV/hf_20261229_', LIVE = 'https://lights-off-games-production.up.railway.app/long-shadow/';
const MODELS = { rider: '225218_30e7aa4e-6141-4104-bdde-a061dd981ac8', skiff: '225411_1974a734-c059-4d27-88a0-b0adcbf7b55e' };
const PICS = { plate: '225412_c675d177-9c46-47f3-8749-7b4c219b1d51.4f9a1c4ce4dd2cb173aa0b4ed830a6e12b8f87b1c72e99daef639b14e84b8ebe', metal: '225419_d2744e02-4408-4c45-a9f8-22e9fc71e08a.ad47b83dae98c72ae46bf505914e5284fa92edcd2cb585a2b5a277a28361217b' };
const get = async u => { for (let i = 0; ; i++) { try { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return new Uint8Array(await r.arrayBuffer()); } catch (e) { if (i >= 3) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); } } };
async function main() {
  fs.mkdirSync(OUT, { recursive: true }); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  for (const [k, src] of Object.entries(MODELS)) { const d = await io.readBinary(await get(CDN + src + '.glb')), w = k === 'rider' ? 2048 : 1024;
    await d.transform(dedup(), prune(), weld(), quantize({ quantizePosition: 14, quantizeNormal: 9, quantizeTexcoord: 12 }), textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /baseColor/, resize: [w, w], quality: 84 }), textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /normal/i, resize: [w / 2, w / 2], quality: 82 }));
    const b = await io.writeBinary(d); fs.writeFileSync(OUT + k + '.glb', b); console.log(k, b.length); }
  for (const [k, src] of Object.entries(PICS)) { const b = await sharp(await get(CDN + src + '.png')).resize({ width: 1024 }).jpeg({ quality: 84 }).toBuffer(); fs.writeFileSync(OUT + k + '.jpg', b); console.log(k, b.length); }
}
main().catch(async e => { // if the originals are ever gone, carry over the copies the live site already has
  console.warn('building from the originals failed:', e.message, '- copying from the live site'); for (const f of ['rider.glb', 'skiff.glb', 'plate.jpg', 'metal.jpg']) fs.writeFileSync(OUT + f, await get(LIVE + f)); });
