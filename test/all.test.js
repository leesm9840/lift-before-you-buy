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
A.ok(home.includes('AI 쪽이 대개 더 가볍습니다') && home.includes('class="ruler"') && home.includes('class="src"') && route('/how', s, 'https://x').html.includes('id="official"'));
A.ok(route('/', { ...s, status: { ok: false, at: '2026-12-27T00:00:00Z', why: 'API 서버 오류' } }, 'https://x').html.includes('새 자료를 받지 못했습니다')); // 갱신 실패를 화면에 알린다
// 폰이 스스로 재는 규칙: 재생용 기록(가운데 14초는 실제 사람의 손목)을 넣으면 들린 순간과 내려놓은 순간을 맞힌다
const { createSense, drift } = require('../public/sense.js'), J = require('../public/motion.json');
const feel = (x, ms = J.ms) => { const ev = []; const S = createSense((s, e) => { if (s !== 'sway') ev.push([s, e]); }); x.forEach((v, i) => S.feed(i * ms, ...v)); return { ev: ev.map(e => e[0]), last: ev.at(-1)?.[1], S }; };
const still = J.x.slice(0, 150), real = J.x.slice(185, 885), a = feel(J.x);
A.deepStrictEqual(a.ev, ['ready', 'check', 'up', 'done']); A.strictEqual(a.last.how, 'landed'); A.ok(a.last.ms > 13500 && a.last.ms < 15800, a.last.ms); A.ok(a.last.trace.length > 50 && a.last.trace.every(v => v >= 0));
A.ok(!feel([...J.x.slice(0, 185), ...real, ...real, ...real]).ev.includes('done')); // 들고 있는 동안에는 끝내지 않는다
const nudge = still.map((v, i) => i >= 100 && i < 110 ? v.map(k => k * 1.3) : v); A.ok(!feel([...nudge, ...still, ...still]).ev.includes('up')); // 건드리기만 한 것은 든 것이 아니다
const soft = feel([...J.x.slice(0, 885), ...Array(6).fill(still).flat()]); A.ok(soft.ev.includes('ask') && soft.last.how === 'quiet' && soft.last.ms < 16500, '충격 없이 조용하면 묻고 나서, 조용해진 때까지만 센다');
// 크롬은 값을 0.1씩 끊어 준다. 놓인 폰의 값이 두 칸 사이를 오가며 떨려도 내려놓은 것을 안다
const cut = v => v.map(k => Math.round(k * 10) / 10), flick = Array.from({ length: 900 }, (_, i) => cut(still[0]).map((k, a) => +(k + ((i * 7 + a * 3) % 5 < 2 ? .1 : 0)).toFixed(1)));
const c = feel([...J.x.map(cut), ...flick]); A.ok(c.ev.includes('up') && c.ev.at(-1) === 'done' && c.last.ms > 13000 && c.last.ms < 16500, JSON.stringify([c.ev, c.last?.ms]));
const f = feel([...Array(300).fill(cut(still[0])), ...real.map(cut), ...flick]); A.ok(f.ev.at(-1) === 'done', JSON.stringify(f.ev));
A.ok(drift(Array(60).fill(.2)) === 1 && drift([1, 2]) === null); A.ok(/HHAR/.test(J.source));
// 폰 없이도 되고, 센서가 막힌 기기에는 그렇게 알린다
for (const t of ['움직임 센서가 막혀 있습니다', '폰의 움직임을 알려 주지 않습니다', '화면이 꺼지거나 가려져', '화면을 잠갔습니다', '여기까지 들어 봤습니다', '여기부터 버거웠습니다']) A.ok(app.includes(t)); A.ok(/id="sense"[^]*id="go"/.test(home) && home.includes('src="/sense.js"'));
// 다시 물으면 바뀌는 무게: 한 가지 무게를 적은 답이 셋 이상이고 10% 넘게 벌어진 것만 센다
const told = s.items.filter(i => i.told); A.strictEqual(told.length, s.wobble.often); A.ok(told.every(i => i.told.n >= 3)); A.strictEqual(told.filter(i => i.told.kg.at(-1) / i.told.kg[0] > 1.1).length, s.wobble.moved); A.strictEqual(Object.values(s.wobble.cats).reduce((n, c) => n + c[1], 0), s.wobble.moved);
A.ok(home.includes('id="wobble"') && home.includes(`${s.wobble.cats.stroller[0]}개 중 ${s.wobble.cats.stroller[1]}개`));
// 저울 하나에 올린 점: 종류마다 모든 제품이 한 번씩 있고, 제목의 두 숫자는 자료에서 가장 가벼운·무거운 "가볍다"와 같다
for (const c of s.cats) { const h = route('/c/' + c.key, s, 'https://x').html, m = h.match(/<section class="map"[^]*?<\/section>/)[0], k = s.items.filter(i => i.cat === c.key && i.called).map(i => i.called.kg);
  A.strictEqual((m.match(/<circle/g) || []).length, s.items.filter(i => i.cat === c.key).length); A.strictEqual((m.match(/class="lit/g) || []).length, k.length + 1);
  const f = v => v < 1 ? Math.round(v * 1000) + 'g' : +v.toFixed(2) + 'kg'; A.ok(m.includes(`<b>${f(Math.min(...k))}</b>부터 <b>${f(Math.max(...k))}</b>까지`), c.key); A.ok(/측정<\/p>/.test(m) && m.includes('GenRank.com')); }
// 자료가 나오는 구역마다 출처와 측정 기간이 붙는다. 같이 고르는 사람에게 보내는 링크에는 무게·시간·대답만 들어간다
for (const id of ['map', 'off', 'wobble']) A.ok(home.match(new RegExp(`id="${id}"[^]*?</section>`))[0].includes('class="cite"'), id);
A.ok(app.includes('#with=${l.kg},${l.s},${l.ok ? 1 : 0}') && app.includes('같은 무게로 들어 보세요'));
console.log('ok', s.items.length);
