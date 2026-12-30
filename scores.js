// Shared scoreboards, one per game. Players keep the same name in every game. One line of JSON per event in files on the volume; everything is kept in memory while running.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, '.data'));
fs.mkdirSync(DIR, { recursive: true });
// the most anyone could plausibly score in s seconds, for each game
const GAMES = { 'neon-freefall': s => 20000 + s * 1200 + s * s * 9, 'long-shadow': s => 20000 + s * 1200 + s * s * 9, 'slipline': s => 20000 + s * 1200 + s * s * 9, 'slipline-flow': s => 20000 + s * 1200 + s * s * 9 }, FIRST = 'neon-freefall';
const file = g => path.join(DIR, g + '.jsonl'), KEY = path.join(DIR, 'secret');
if (!fs.existsSync(KEY)) fs.writeFileSync(KEY, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const secret = fs.readFileSync(KEY, 'utf8'), DAY = 864e5, TOP = 20;
const A = 'Turbo Neon Chrome Velvet Static Cosmic Rusty Silent Electric Lucky Midnight Hyper Plasma Dizzy Golden Pixel Savage Sleepy Laser Atomic Frosty Crimson Quantum Spicy Phantom Wobbly Mega Analog Shiny Radical Stormy Grumpy Holo Magnetic Reckless Tiny Acid Solar Binary Nitro'.split(' ');
const N = 'Pelican Koala Falcon Pierogi Otter Raven Noodle Badger Comet Walrus Mantis Gecko Panda Toaster Viper Moth Cactus Lynx Penguin Hornet Yeti Dumpling Shark Ferret Bison Wombat Phoenix Pickle Jackal Squid Moose Goblin Heron Samurai Hamster Cobra Donut Tiger Ninja Stork'.split(' ');
const players = new Map(), boards = Object.fromEntries(Object.keys(GAMES).map(g => [g, { best: new Map(), recent: [] }])), used = new Map(), hits = new Map();
const hmac = s => crypto.createHmac('sha256', secret).update(s).digest('base64url').slice(0, 22), same = (a, b) => typeof a === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
function apply(e, g) {
  if (e.k === 'n') { players.set(e.id, e.name); return; }
  const { best, recent } = boards[g], o = best.get(e.id); if (!o || e.score > o.score) best.set(e.id, e); if (e.t > Date.now() - DAY) recent.push(e);
}
for (const g in GAMES) if (fs.existsSync(file(g))) for (const l of fs.readFileSync(file(g), 'utf8').split('\n')) { if (l) try { apply(JSON.parse(l), g); } catch (e) { console.warn('skipped a broken score line'); } }
const write = (e, g = FIRST) => { apply(e, g); fs.appendFile(file(g), JSON.stringify(e) + '\n', err => { if (err) console.error('score not saved', err.message); }); };
const taken = n => { for (const v of players.values()) if (v === n) return true; return false; };
function name() { for (let i = 0; i < 50; i++) { const n = `${A[crypto.randomInt(A.length)]} ${N[crypto.randomInt(N.length)]} ${crypto.randomInt(10, 100)}`; if (!taken(n)) return n; } return 'Lucky Pilot ' + crypto.randomInt(1000, 9999); }
function table(list, id) {
  const m = new Map(); for (const e of list) { const o = m.get(e.id); if (!o || e.score > o.score) m.set(e.id, e); }
  const s = [...m.values()].sort((a, b) => b.score - a.score || a.t - b.t), row = (e, i) => ({ rank: i + 1, name: players.get(e.id) || 'Pilot', score: e.score, kills: e.kills, combo: e.combo, secs: e.secs, you: e.id === id || undefined }), i = s.findIndex(e => e.id === id);
  return { top: s.slice(0, TOP).map(row), you: i < 0 ? null : row(s[i], i), players: s.length };
}
function board(id, g) { const { best, recent } = boards[g], from = Date.now() - DAY; while (recent.length && recent[0].t < from) recent.shift(); return { day: table(recent, id), all: table(best.values(), id) }; }
const okId = b => typeof b.id === 'string' && /^[\w-]{8,24}$/.test(b.id) && same(b.key, hmac('player.' + b.id)) && players.has(b.id);
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const which = g => g === undefined || g === null ? FIRST : Object.hasOwn(GAMES, g) ? g : null;
function handle(url, b, ip) {
  const now = Date.now(), h = hits.get(ip) || { n: 0, t: now }; if (now - h.t > 6e4) { h.n = 0; h.t = now; } h.n++; hits.set(ip, h); if (hits.size > 5000) hits.clear();
  if (h.n > 60) return [429, { error: 'Too many requests. Wait a minute.' }];
  if (url === '/api/name') {
    if (b.id !== undefined) { if (!okId(b)) return [403, { error: 'unknown player' }]; const n = name(); write({ k: 'n', id: b.id, name: n, t: now }); return [200, { id: b.id, key: b.key, name: n }]; }
    const id = crypto.randomBytes(9).toString('base64url'), n = name(); write({ k: 'n', id, name: n, t: now }); return [200, { id, key: hmac('player.' + id), name: n }];
  }
  if (!okId(b)) return [403, { error: 'unknown player' }];
  const g = which(b.game); if (!g) return [400, { error: 'unknown game' }];
  if (url === '/api/run') { const s = `${b.id}.${now}.${crypto.randomBytes(6).toString('base64url')}`; return [200, { run: s + '.' + hmac('run.' + g + s) }]; }
  if (url === '/api/score') {
    const p = String(b.run || '').split('.'), s = p.slice(0, 3).join('.'), t = +p[1];
    if (p.length !== 4 || p[0] !== b.id || !same(p[3], hmac('run.' + g + s)) || used.has(p[2])) return [400, { error: 'bad run' }];
    if (!int(b.score, 1e8) || !int(b.kills, 1e5) || !int(b.combo, 1e4) || !int(b.secs, 7200) || b.secs * 1000 > now - t + 3000 || now - t > 3 * 36e5 || b.score > GAMES[g](b.secs)) return [400, { error: 'score not accepted' }];
    used.set(p[2], now); for (const [k, v] of used) if (now - v > 4 * 36e5) used.delete(k);
    write({ k: 's', id: b.id, score: b.score, kills: b.kills, combo: b.combo, secs: b.secs, t: now }, g); return [200, board(b.id, g)];
  }
  return [404, { error: 'not found' }];
}
module.exports = (req, res) => {
  const send = (c, o) => { const s = JSON.stringify(o); res.writeHead(c, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(s); };
  const [url, q] = req.url.split('?');
  if (req.method === 'GET' && url === '/api/scores') { const p = new URLSearchParams(q || ''), g = which(p.get('game')); return g ? send(200, board(p.get('id') || '', g)) : send(400, { error: 'unknown game' }); }
  if (req.method !== 'POST') return send(405, { error: 'use POST' });
  let s = '', big = false; req.on('data', d => { s += d; if (s.length > 2048 && !big) { big = true; send(413, { error: 'too big' }); req.destroy(); } });
  req.on('end', () => { if (big) return; let b; try { b = JSON.parse(s || '{}'); } catch (e) { return send(400, { error: 'bad request' }); } if (!b || typeof b !== 'object') return send(400, { error: 'bad request' });
    try { send(...handle(url, b, String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0])); } catch (e) { console.error(e); send(500, { error: 'something went wrong' }); } });
};
