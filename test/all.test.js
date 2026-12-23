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
A.strictEqual(lineWeights('LG전자 2025 그램 14 14Z90T')[0], undefined); // 제품 이름 속 '그램'
A.strictEqual(lineWeights('무게 980그램으로 가볍다')[0].kg, 0.98);
let b = toBottles(7.3); A.deepStrictEqual(b.parts.map(p => [p.ml, p.n]), [[2000, 3], [500, 3]]); A.ok(Math.abs(b.diff + .2) < 1e-9);
A.strictEqual(toBottles(0.33).ml, 500); A.strictEqual(toBottles(5, []).parts.length, 0);
const s = require('../data/snapshot.json');
for (const p of ['/', '/how', ...s.items.map(i => '/p/' + i.id.split('/').map(encodeURIComponent).join('/'))]) { const r = route(p, s, 'https://x'); A.ok(!r.status && /<title>.+<\/title>/.test(r.html) && r.html.includes('GenRank.com') && !/undefined|NaN/.test(r.html), p); }
A.strictEqual(route('/p/없음', s, 'https://x').status, 404);
A.strictEqual(new Set(s.items.map(i => i.id)).size, s.items.length);
// 새로 더한 것: 찾기용 목록, 계산한 사실, 화면에 알리는 문장
const F = require('../lib/find'), fs = require('fs'), app = fs.readFileSync(__dirname + '/../public/app.js', 'utf8'), home = route('/', s, 'https://x').html;
A.strictEqual(JSON.parse(route('/items.json', s, 'https://x').html).items.length, s.items.length);
for (const a of F.asked(s)) A.ok(a.nWith[1] <= a.nWith[0] && a.with < a.without && home.includes('무게를 안 적은 비율'));
for (const c of s.cats) { A.strictEqual(c.asked[0] + c.unasked[0], c.light); A.strictEqual(c.asked[1] + c.unasked[1], c.blank); const h = F.heaviest(s, c.key); if (h) A.ok(h.called.quote.length > 5); }
for (const f of s.flips) A.ok(/가벼운|초경량/.test(f.yes.quote) && /아니|않/.test(f.no.quote));
A.ok(!s.items.some(i => /A16/.test(i.name) && i.says.every(x => /A14/.test(x.quote) && !/A16/.test(x.quote)))); // 남의 무게가 붙지 않는다
for (const t of ['연결이 느립니다', '못 받았습니다', '무게가 적힌 적 없는']) A.ok(app.includes(t)); A.ok(app.includes('새 측정을 아직 받지 못했습니다') && home.includes('<noscript>'));
// 첫 화면: 한 줄 소개 다음에 바로 들어 보기가 오고, AI 무게와 제조사 무게를 번갈아 드는 스위치가 있다
A.ok(home.indexOf('class="lead"') < home.indexOf('id="try"') && home.indexOf('id="try"') < home.indexOf('id="go"') && /class="pick"[^]*data-w="7.9"[^]*data-w="9.9"/.test(home));
A.ok(/<h1>[^]*?<strong>9\.9kg<\/strong>/.test(home), '큰 숫자는 스위치에서 고른 무게와 같아야 한다');
A.ok(home.includes('class="law"') && home.includes('제665조')); for (const c of s.cats) A.ok(c.over5 <= c.called);
// 제조사 공식 무게 대조: 합계가 맞고, 다르다고 센 답은 실제로 5% 넘게 다르며, 출처 주소가 있다
const O = s.official; A.strictEqual(O.products.reduce((n, p) => n + p.light + p.heavy, 0), O.light + O.heavy); A.ok(O.said >= O.light + O.heavy && O.products.length >= 10);
for (const p of O.products) { A.ok(/^https:\/\//.test(p.url) && p.kg > 0); for (const c of p.cases) A.ok(Math.abs(c.kg - p.kg) > p.kg * .05 && c.quote && c.q, p.name); }
A.ok(home.includes('대개 가벼운 쪽입니다') && home.includes('class="ruler"') && home.includes('class="src"') && route('/how', s, 'https://x').html.includes('id="official"'));
A.ok(route('/', { ...s, status: { ok: false, at: '2026-12-27T00:00:00Z', why: 'API 서버 오류' } }, 'https://x').html.includes('새 자료를 받지 못했습니다')); // 갱신 실패를 화면에 알린다
console.log('ok', s.items.length);
