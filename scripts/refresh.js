'use strict';
// 새 측정 주가 나왔을 때만 GenRank API를 불러 답변을 저장하고 화면용 자료를 다시 만든다.
// 키는 환경 변수 GENRANK_API_KEY 로만 읽는다. 사용: node scripts/refresh.js [--weeks 1]
const fs = require('fs'), path = require('path'), { build } = require('./snapshot');
const DIR = process.env.GENRANK_CACHE_DIR || path.join(__dirname, '../.cache'), KEY = process.env.GENRANK_API_KEY;
const QS = require('../data/questions.json'), wait = ms => new Promise(r => setTimeout(r, ms));
// 갱신 결과를 data/status.json에 남긴다. 실패하면 화면 맨 위에 그 사실이 나온다. 키나 응답 본문은 적지 않는다.
const note = o => fs.writeFileSync(path.join(__dirname, '../data/status.json'), JSON.stringify({ ...o, at: new Date().toISOString() }));
const why = m => /429/.test(m) ? '요청 한도 초과' : /401|403/.test(m) ? '인증 실패' : /5\d\d/.test(m) ? 'API 서버 오류' : /없습니다/.test(m) ? 'API 키 없음' : /너무 적어/.test(m) ? '측정이 아직 덜 끝남' : '연결 실패';
async function api(p, params, tries = 3) {
  const r = await fetch(`https://www.genrank.com/api/v2${p}?${new URLSearchParams({ language: 'ko', ...params })}`, { headers: { authorization: `Bearer ${KEY}` } });
  if (r.status === 429 && tries) { await wait((+r.headers.get('retry-after') || 30) * 1000); return api(p, params, tries - 1); }
  if (!r.ok) throw new Error(`${p} ${r.status}`); return r.json();
}
(async () => {
  if (!KEY) throw new Error('GENRANK_API_KEY 가 없습니다');
  fs.mkdirSync(DIR, { recursive: true });
  const done = (await api('/runs', {})).runs.filter(r => r.status === 'completed' && r.scope === 'national' && r.language === 'ko'), week = done[0].week_start, f = path.join(DIR, week + '.json');
  if (fs.existsSync(f)) { note({ ok: true, week }); return console.log('새 주가 없습니다:', week); }
  const out = [];
  for (let i = 0; i < QS.length; i += 20) { out.push(...(await api('/questions/results', { slugs: QS.slice(i, i + 20).join(',') })).results); await wait(2500); }
  const rows = out.flatMap(r => (r.responses || []).filter(a => a.response_text).map(a => ({ slug: r.question.slug, q: r.question.text, m: a.model_id, week: a.week_start, t: a.response_text, e: (a.entities || []).map(e => [e.name, e.slug, e.rank]) })));
  if (rows.length < QS.length * 3) throw new Error('답변이 너무 적어 저장하지 않습니다: ' + rows.length); // 덜 끝난 주로 덮어쓰지 않는다
  fs.writeFileSync(f, JSON.stringify(rows));
  const all = fs.readdirSync(DIR).filter(x => /^\d{4}-\d\d-\d\d\.json$/.test(x)).flatMap(x => JSON.parse(fs.readFileSync(path.join(DIR, x))));
  build(all); console.log('갱신:', week, rows.length);
  note({ ok: true, week });
})().catch(e => { console.error(e.message); note({ ok: false, why: why(e.message) }); process.exit(1); });
