'use strict';
// 모든 쪽을 완성된 HTML 파일로 내보낸다. 사용: SITE_URL=https://... node scripts/export.js  → dist/
const fs = require('fs'), path = require('path'), { route } = require('../lib/render');
const snap = require('../data/snapshot.json'); try { snap.status = require('../data/status.json'); } catch { /* 갱신 기록이 아직 없다 */ }
const CATS = require('../data/cats'), out = path.join(__dirname, '../dist'), base = process.env.SITE_URL || 'https://lift-before-you-buy.vercel.app';
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, '../public'), out, { recursive: true });
const put = (f, s) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
for (const p of ['/', '/how', ...CATS.map(c => '/c/' + c.key), ...snap.items.map(i => '/p/' + i.id)]) put(p === '/' ? 'index.html' : p.slice(1) + '.html', route(encodeURI(p), snap, base).html);
put('404.html', route('/x', snap, base).html); for (const f of ['robots.txt', 'sitemap.xml', 'items.json']) put(f, route('/' + f, snap, base).html);
console.log('dist', snap.items.length + CATS.length + 2);
