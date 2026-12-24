'use strict';
// GenRank /questions/results 응답을 읽어 data/snapshot.json 을 만든다. 무게는 전부 답변 원문에서 뽑는다.
const fs = require('fs'), path = require('path'), z = require('zlib');
const { extract, lineWeights, clean } = require('../lib/extract'), CATS = require('../data/cats');
const catOf = slug => CATS.find(c => c.q.test(slug) && !(c.not && c.not.test(slug)));
const MODEL = { 'claude-haiku-5.5': 'Claude', 'gemini-3.5-flash-lite': 'Gemini', 'gpt-6-luna': 'GPT', 'google-ai-overview': '구글 AI 개요', 'naver-ai-mode': '네이버 AI탭', 'naver-ai-overview': '네이버 AI 브리핑', 'bing-copilot': 'Copilot', 'google-ai-mode': '구글 AI 모드', 'gemini-3.6-flash': 'Gemini' };
// 그 제품을 가볍다고 말한 문장인가 ("가벼운 편은 아니다", "보다 가볍다"는 빼고)
const CALLS = q => /가벼운|가볍(?!지)|경량/.test(q) && !/아니|않|보다|무겁|덜 |원하|찾는|이라면/.test(q);
const LIGHT = /가벼|가볍|경량/, NUM = /\d\s*(kg|㎏|킬로|g(?![a-z])|그램)/i;
function build(A) {
const S = A.filter(a => catOf(a.slug));
const light = S.filter(a => LIGHT.test(a.t)), blank = light.filter(a => !NUM.test(a.t));
const loose = x => x.kg2 || /(kg|㎏|킬로그램|킬로|g)\s*(대|안팎|내외|수준|급|전후|초반|중반|후반|가량)/.test(x.quote); // "9kg대", "7.9~9.9kg"처럼 폭을 둔 답은 다르다고 세지 않는다
const P = new Map(), all = {}; // all: 제품마다 어느 답에서 몇 kg이라고 적혔는지 전부
// 문장에 다른 제품의 모델명만 있고 제 모델명은 없으면 남의 무게다 (A16 자리에 붙은 "A14는 1.46kg")
const codes = n => n.toLowerCase().split(/[\s()/]+/).slice(1).filter(t => t.length >= 2);
const allCodes = {};
for (const a of S) for (const x of extract(a)) for (const t of codes(x.product)) if (/[a-z]/.test(t) && /\d/.test(t) && t.length >= 3) (allCodes[catOf(a.slug).key] ??= new Set()).add(t);
const stolen = (x, k) => { const q = x.quote.toLowerCase(), all = codes(x.model1 ? x.brand : x.product), m = all.filter(t => /[a-z]/.test(t) && /\d/.test(t)), own = m.length ? m : all; return !own.some(t => q.includes(t)) && [...(allCodes[k] || [])].some(t => !own.includes(t) && new RegExp('(^|[^a-z0-9])' + t.replace(/[^a-z0-9가-힣]/g, '\\$&') + '($|[^a-z0-9])').test(q)); };
for (const a of S) { const c = catOf(a.slug);
  for (const x of extract(a)) { if (x.kg < c.min || x.kg > c.max || stolen(x, c.key)) continue;
    const norm = x.product.replace(/\(.*?\)/g, '').trim().toLowerCase().replace(/[^가-힣a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const disp = (x.model1 ? x.brand : x.product.replace(/\s*\(.*?\)/g, '')).replace(/\\/g, '').replace(/\s+/g, ' ').trim(); if (disp.length > 34 || /[*–]|^OLED|회의용|UV 살균/.test(disp) || (!/\d/.test(disp) && !disp.includes(' '))) continue;
    const id = c.key + '/' + (norm && disp.toLowerCase().replace(/[^가-힣a-z0-9]+/g, '-').replace(/^-|-$/g, '')); const p = P.get(id) || { id, cat: c.key, slug: x.brandSlug, name: disp, says: [], first: a.week }; (all[id] ??= new Map()).set([a.slug, a.m, a.week].join('|'), loose(x) ? null : x.kg);
    if (a.week < p.first) p.first = a.week;
    if (CALLS(x.quote) && NUM.test(x.quote) && codes(disp).every(t => x.quote.toLowerCase().includes(t)) && !(p.called && p.called.week >= a.week)) p.called = { kg: x.kg, quote: x.quote, model: MODEL[x.model.split('/').pop()] || x.model, q: x.q, qText: x.qText, week: x.week };
    if (!p.says.some(s => s.model === MODEL[x.model.split('/').pop()] && s.kg === x.kg)) p.says.push({ kg: x.kg, kg2: x.kg2, about: x.about, quote: x.quote, model: MODEL[x.model.split('/').pop()] || x.model, q: x.q, qText: x.qText, week: x.week });
    P.set(id, p); } }
const items = [...P.values()].map(p => { const tok = p.name.toLowerCase().split(' ')[0], sure = p.says.filter(s => /^무게\s*[:：]/.test(s.quote) || s.quote.toLowerCase().includes(tok)); if (sure.length) p.says = sure; const k = p.says.map(s => s.kg); const kg = Math.max(...k), lo = Math.min(...k); return { ...p, kg, lo: kg / lo <= 1.05 ? kg : lo, n: p.says.length, says: p.says.sort((a, b) => b.week.localeCompare(a.week)).filter((s, i, A) => i < 4 || (s.kg === lo && !A.slice(0, i).some(z => z.kg === lo)) || (s.kg === kg && !A.slice(0, i).some(z => z.kg === kg))) }; }).filter(p => p.kg / p.lo <= 1.8) // 두 배 가까이 벌어지면 다른 물건을 잘못 이은 것으로 보고 버린다
   .sort((a, b) => a.kg - b.kg);
// 다시 물으면 무게가 바뀌나: 한 가지 무게를 딱 적은 답이 세 편 이상인 제품만 세고, 가장 가벼운 값과 무거운 값이 10% 넘게 벌어지면 다르다고 본다
for (const i of items) { const k = [...all[i.id].values()].filter(v => v !== null).sort((a, b) => a - b); if (k.length >= 3) i.told = { n: k.length, kg: [...new Set(k)] }; }
const often = items.filter(i => i.told), moved = often.filter(i => i.told.kg.at(-1) / i.told.kg[0] > 1.1);
const wobble = { often: often.length, moved: moved.length, cats: Object.fromEntries(CATS.map(c => [c.key, [often.filter(i => i.cat === c.key).length, moved.filter(i => i.cat === c.key).length]])) };
const tally = l => [l.length, l.filter(a => !NUM.test(a.t)).length];
const cats = CATS.map(c => { const s = S.filter(a => catOf(a.slug) === c), l = s.filter(a => LIGHT.test(a.t)); return { key: c.key, answers: s.length, light: l.length, blank: l.filter(a => !NUM.test(a.t)).length, asked: tally(l.filter(a => LIGHT.test(a.q))), unasked: tally(l.filter(a => !LIGHT.test(a.q))), questions: [...new Map(s.map(a => [a.slug, a.q]))].map(([slug, text]) => ({ slug, text })) }; });
// 같은 AI가 같은 질문에서 같은 제품·같은 무게를 어느 주엔 "가볍다", 다른 주엔 "가볍지 않다"고 적었나
const G = new Map(), flips = [];
for (const a of S) for (const raw of a.t.split('\n')) { const line = clean(raw), same = line.replace(/잉글리시나/g, '잉글레시나'), w = [...new Set(lineWeights(line).map(x => x.kg))]; if (w.length !== 1 || w[0] < catOf(a.slug).min) continue;
  const no = /가벼운 편은 아니|가볍지(는|가)? 않|가벼운 제품은 아니/.test(line), yes = !no && /가벼운 무게|초경량|무게로? 가볍/.test(line); if (!no && !yes) continue;
  for (const b of [...new Set(a.e.map(e => e[0]))].filter(n => n.length > 3 && same.includes(n)).sort((x, y) => y.length - x.length)) {
  const k = [a.slug, a.m, b, w[0]].join('|'), g = G.get(k) || {}; g[no ? 'no' : 'yes'] = { week: a.week, quote: line.replace(/^[\s\-*•|]+/, '').slice(0, 220) }; G.set(k, g);
  if (g.no && g.yes && !flips.some(f => f.q === a.slug && f.kg === w[0])) flips.push({ key: k, cat: catOf(a.slug).key, name: b, kg: w[0], model: MODEL[a.m.split('/').pop()] || a.m, q: a.slug, qText: a.q, ...g }); } }
// 제조사 공식 무게(data/official.json)와 AI가 적은 무게를 한 번 한 번 견준다. 5% 안이면 같다고 본다.
// "1kg대", "7.9~9.9kg"처럼 범위로 적어 공식 값을 품은 답은 다르다고 세지 않는다.
const OFF = require('../data/official.json'), TOL = 0.05, vague = t => /(대|안팎|초반|중반|후반|내외)$/.test(t.trim());
const official = OFF.products.map(o => { const re = new RegExp(o.match, 'i'), said = [];
  const add = x => { if (x.kg > o.kg * 0.55 && x.kg < o.kg * 1.6 && !said.some(y => y.q === x.q && y.model === x.model && y.week === x.week && y.kg === x.kg)) said.push(x); };
  for (const a of S) { if (catOf(a.slug).key !== o.cat) continue; const base = { model: MODEL[a.m.split('/').pop()] || a.m, q: a.slug, qText: a.q, week: a.week };
    for (const x of extract(a)) if (re.test(x.product)) add({ ...base, kg: x.kg, kg2: x.kg2, vague: vague(x.quote.slice(0, x.quote.search(/kg|㎏|킬로/i) + 6)), quote: x.quote });
    for (const raw of a.t.split('\n')) { const line = clean(raw), m = re.exec(line); if (!m || /하중|체중|까지|이하|미만/.test(line)) continue;
      const ws = lineWeights(line).filter(w => w.at > m.index && w.at - m.index < 70); if (new Set(ws.map(w => w.kg)).size !== 1) continue;
      const between = line.slice(m.index + m[0].length, ws[0].at); if (/[,·\/]|와 |과 |및 /.test(between) && between.length > 25) continue;
      add({ ...base, kg: ws[0].kg, kg2: ws[0].kg2, vague: vague(ws[0].text), quote: line.replace(/^[\s\-*•|]+/, '').slice(0, 170) }); } }
  const same = x => x.vague || (x.kg2 ? x.kg <= o.kg * (1 + TOL) && x.kg2 >= o.kg * (1 - TOL) : Math.abs(x.kg - o.kg) <= o.kg * TOL);
  const pick = l => [...new Map(l.sort((a, b) => b.week.localeCompare(a.week)).map(x => [x.kg + x.model, x])).values()];
  return { name: o.name, cat: o.cat, kg: o.kg, what: o.what, by: o.by, url: o.url, said: said.length, light: said.filter(x => !same(x) && x.kg < o.kg).length, heavy: said.filter(x => !same(x) && x.kg > o.kg).length, cases: pick(said.filter(x => !same(x))) }; });
for (const i of items) { const o = OFF.products.find(o => o.cat === i.cat && new RegExp(o.match, 'i').test(i.name)); if (o) i.off = { kg: o.kg, by: o.by, url: o.url, what: o.what, note: o.note }; }
// 5kg: 산업안전보건기준에 관한 규칙 제665조가 일터에서 무게를 알리도록 한 기준. AI가 "가볍다"고 적은 제품 중 몇 개가 이 이상인지 센다.
for (const c of cats) { const l = items.filter(i => i.cat === c.key && i.called); c.called = l.length; c.over5 = l.filter(i => i.called.kg >= 5).length; }
const snap = { wobble, flips, official: { checked: OFF.checked, rule: OFF.rule, products: official, said: official.reduce((n, o) => n + o.said, 0), light: official.reduce((n, o) => n + o.light, 0), heavy: official.reduce((n, o) => n + o.heavy, 0) }, week: A.map(a => a.week).sort().pop(), weeks: new Set(A.map(a => a.week)).size, answers: S.length, light: light.length, blank: blank.length, cats, items };
fs.writeFileSync(path.join(__dirname, '../data/snapshot.json'), JSON.stringify(snap, null, 1));
return snap;
}
module.exports = { build };
if (require.main === module) {
const snap = build(z.gunzipSync(fs.readFileSync(process.argv[2])).toString().trim().split('\n').map(JSON.parse)), items = snap.items;
console.log(snap.week, { weeks: snap.weeks, answers: snap.answers, light: snap.light, blank: snap.blank, items: items.length });
for (const i of items) console.log(i.cat, i.lo === i.kg ? i.kg : i.lo + '≠' + i.kg, i.name, '|', i.slug, '|', i.says.map(s => s.model + ':' + s.quote.slice(0, 60)).join(' // '));
}
