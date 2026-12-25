'use strict';
const http = require('http'), fs = require('fs'), path = require('path'); const { route } = require('./lib/render');
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', f), 'utf8')); } catch { return null; } };
const snap = () => ({ ...read('snapshot.json'), status: read('status.json') }); // status.json: 지난 갱신이 성공했는지
const T = { '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
module.exports = (req, res) => {
  let p; try { p = new URL(req.url, 'http://x').pathname; decodeURIComponent(p); } catch { res.writeHead(400); return res.end(); }
  const f = path.join(__dirname, 'public', path.normalize(decodeURIComponent(p)));
  if (T[path.extname(f)] && f.startsWith(path.join(__dirname, 'public')) && fs.existsSync(f)) { res.writeHead(200, { 'content-type': T[path.extname(f)] + '; charset=utf-8' }); return res.end(fs.readFileSync(f)); }
  const base = process.env.SITE_URL || (req.headers['x-forwarded-proto'] || 'http') + '://' + (req.headers['x-forwarded-host'] || req.headers.host), r = route(p, snap(), base);
  res.writeHead(r.status || 200, { 'content-type': (r.type || 'text/html') + '; charset=utf-8', 'cache-control': 'public, max-age=600' }); res.end(r.html);
};
if (require.main === module) http.createServer(module.exports).listen(process.env.PORT || 3200, () => console.log('http://localhost:' + (process.env.PORT || 3200)));
