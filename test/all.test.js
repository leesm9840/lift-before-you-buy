'use strict';
const A = require('assert'), { extract, lineWeights } = require('../lib/extract'), { toBottles } = require('../lib/load'), { route } = require('../lib/render');
const ans = (t, e) => extract({ t, e: e.map(n => [n, n]), slug: 'q', q: '질문', m: 'm', week: '2026-12-20' });
A.deepStrictEqual(ans('* **부가부 버터플라이**\n* 무게: 약 7.3kg', ['부가부 버터플라이']).map(x => x.kg), [7.3]);
A.strictEqual(ans('- **나인봇 MAX G2**: 최대 하중 120kg', ['나인봇 MAX G2']).length, 0);      // 버티는 무게
A.strictEqual(ans('- 코니 플렉스: 3.2~20kg까지 사용', ['코니 플렉스']).length, 0);              // 아이 몸무게
A.strictEqual(ans('| 이지턴2 | 8kg | 비교 9kg |', ['이지턴2']).length, 0);                     // 누구 무게인지 모름
A.strictEqual(ans('**캐논 CP1500**\n좋습니다.\n인스탁스는 약 455g입니다', ['캐논 CP1500']).length, 0); // 다른 제품
A.strictEqual(ans('| 나노휠 듀얼퓨리 2 | 40킬로미터 | 3200와트 |', ['나노휠 듀얼퓨리 2']).length, 0); // 거리
A.strictEqual(ans('- **미마**: 12.8kg', ['미마']).length, 0); // 어느 제품인지 모름
A.strictEqual(lineWeights('보다 3kg 가벼운')[0], undefined);
let b = toBottles(7.3); A.deepStrictEqual(b.parts.map(p => [p.ml, p.n]), [[2000, 3], [500, 3]]); A.ok(Math.abs(b.diff + .2) < 1e-9);
A.strictEqual(toBottles(0.33).ml, 500); A.strictEqual(toBottles(5, []).parts.length, 0);
const s = require('../data/snapshot.json');
for (const p of ['/', '/how', ...s.items.map(i => '/p/' + i.id.split('/').map(encodeURIComponent).join('/'))]) { const r = route(p, s, 'https://x'); A.ok(!r.status && /<title>.+<\/title>/.test(r.html) && r.html.includes('GenRank.com') && !/undefined|NaN/.test(r.html), p); }
A.strictEqual(route('/p/없음', s, 'https://x').status, 404);
A.strictEqual(new Set(s.items.map(i => i.id)).size, s.items.length);
console.log('ok', s.items.length);
