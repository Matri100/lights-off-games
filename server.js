// Serves everything in /public. No dependencies.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), scores = require('./scores');
const root = path.join(__dirname, 'public'), files = new Map();
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.json': 'application/json', '.bin': 'application/octet-stream' };
(function load(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name), ext = path.extname(e.name);
    if (e.isDirectory()) load(full);
    else if (types[ext]) {
      const body = fs.readFileSync(full);
      files.set('/' + path.relative(root, full).split(path.sep).join('/'), { body, ext, gzip: ext === '.js' || ext === '.bin' ? zlib.gzipSync(body) : null, tag: '"' + crypto.createHash('sha1').update(body).digest('hex').slice(0, 16) + '"' });
    }
  }
})(root);
http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return scores(req, res);
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  let name = req.url.split('?')[0];
  if (name === '/health') { res.writeHead(200); return res.end('ok'); }
  if (!name.endsWith('/') && files.has(name + '/index.html')) { res.writeHead(301, { Location: name + '/' }); return res.end(); }
  if (name.endsWith('/')) name += 'index.html';
  const f = files.get(name);
  if (!f) { res.writeHead(404, { 'Content-Type': types['.html'] }); return res.end('<title>Not found</title><p>Nothing here. <a href="/">All games</a></p>'); }
  const head = { 'Content-Type': types[f.ext], 'Cache-Control': f.ext === '.html' || f.ext === '.js' ? 'no-cache' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' };
  let body = f.body;
  if (f.ext === '.html') { // link previews need full addresses
    const host = /^[a-z0-9.-]+(:\d+)?$/i.test(req.headers.host || '') ? req.headers.host : 'localhost';
    body = Buffer.from(body.toString().replaceAll('__ORIGIN__', (host.startsWith('localhost') ? 'http://' : 'https://') + host));
  } else {
    head.ETag = f.tag;
    if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, head); return res.end(); }
    if (f.gzip && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { body = f.gzip; head['Content-Encoding'] = 'gzip'; head.Vary = 'Accept-Encoding'; }
  }
  head['Content-Length'] = body.length;
  res.writeHead(200, head);
  res.end(req.method === 'HEAD' ? undefined : body);
}).listen(process.env.PORT || 3000, () => console.log('Lights Off Games is running,', files.size, 'files'));
