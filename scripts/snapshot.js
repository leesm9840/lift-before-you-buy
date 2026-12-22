'use strict';
// GenRank /questions/results 응답을 읽어 data/snapshot.json 을 만든다. 무게는 전부 답변 원문에서 뽑는다.
const fs = require('fs'), path = require('path'), z = require('zlib');
const { extract } = require('../lib/extract'), CATS = require('../data/cats');
const catOf = slug => CATS.find(c => c.q.test(slug) && !(c.not && c.not.test(slug)));
const MODEL = { 'claude-haiku-5.5': 'Claude', 'gemini-3.5-flash-lite': 'Gemini', 'gpt-6-luna': 'GPT', 'google-ai-overview': '구글 AI 개요', 'naver-ai-mode': '네이버 AI탭', 'naver-ai-overview': '네이버 AI 브리핑', 'bing-copilot': 'Copilot', 'google-ai-mode': '구글 AI 모드', 'gemini-3.6-flash': 'Gemini' };
const LIGHT = /가벼|가볍|경량/, NUM = /\d\s*(kg|㎏|킬로|g(?![a-z])|그램)/i;
function build(A) {
const S = A.filter(a => catOf(a.slug));
const light = S.filter(a => LIGHT.test(a.t)), blank = light.filter(a => !NUM.test(a.t));
const P = new Map();
for (const a of S) { const c = catOf(a.slug);
  for (const x of extract(a)) { if (x.kg < c.min || x.kg > c.max) continue;
    const norm = x.product.replace(/\(.*?\)/g, '').trim().toLowerCase().replace(/[^가-힣a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const disp = (x.model1 ? x.brand : x.product.replace(/\s*\(.*?\)/g, '')).replace(/\\/g, '').replace(/\s+/g, ' ').trim(); if (disp.length > 34 || /[*–]|^OLED|회의용|UV 살균/.test(disp) || (!/\d/.test(disp) && !disp.includes(' '))) continue;
    const id = c.key + '/' + (norm && disp.toLowerCase().replace(/[^가-힣a-z0-9]+/g, '-').replace(/^-|-$/g, '')); const p = P.get(id) || { id, cat: c.key, slug: x.brandSlug, name: disp, says: [] };
    if (!p.says.some(s => s.model === MODEL[x.model.split('/').pop()] && s.kg === x.kg)) p.says.push({ kg: x.kg, kg2: x.kg2, about: x.about, quote: x.quote, model: MODEL[x.model.split('/').pop()] || x.model, q: x.q, qText: x.qText, week: x.week });
    P.set(id, p); } }
const items = [...P.values()].map(p => { const tok = p.name.toLowerCase().split(' ')[0], sure = p.says.filter(s => /^무게\s*[:：]/.test(s.quote) || s.quote.toLowerCase().includes(tok)); if (sure.length) p.says = sure; const k = p.says.map(s => s.kg); const kg = Math.max(...k), lo = Math.min(...k); return { ...p, kg, lo: kg / lo <= 1.05 ? kg : lo, n: p.says.length, says: p.says.sort((a, b) => b.week.localeCompare(a.week)).filter((s, i, A) => i < 4 || (s.kg === lo && !A.slice(0, i).some(z => z.kg === lo)) || (s.kg === kg && !A.slice(0, i).some(z => z.kg === kg))) }; }).filter(p => p.kg / p.lo <= 1.8) // 두 배 가까이 벌어지면 다른 물건을 잘못 이은 것으로 보고 버린다
   .sort((a, b) => a.kg - b.kg);
const cats = CATS.map(c => { const s = S.filter(a => catOf(a.slug) === c), l = s.filter(a => LIGHT.test(a.t)); return { key: c.key, answers: s.length, light: l.length, blank: l.filter(a => !NUM.test(a.t)).length, questions: [...new Map(s.map(a => [a.slug, a.q]))].map(([slug, text]) => ({ slug, text })) }; });
const snap = { week: A.map(a => a.week).sort().pop(), weeks: new Set(A.map(a => a.week)).size, answers: S.length, light: light.length, blank: blank.length, cats, items };
fs.writeFileSync(path.join(__dirname, '../data/snapshot.json'), JSON.stringify(snap, null, 1));
return snap;
}
module.exports = { build };
if (require.main === module) {
const snap = build(z.gunzipSync(fs.readFileSync(process.argv[2])).toString().trim().split('\n').map(JSON.parse)), items = snap.items;
console.log(snap.week, { weeks: snap.weeks, answers: snap.answers, light: snap.light, blank: snap.blank, items: items.length });
for (const i of items) console.log(i.cat, i.lo === i.kg ? i.kg : i.lo + '≠' + i.kg, i.name, '|', i.slug, '|', i.says.map(s => s.model + ':' + s.quote.slice(0, 60)).join(' // '));
}
