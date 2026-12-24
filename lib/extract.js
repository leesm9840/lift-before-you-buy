'use strict';
// AI 답변 원문에서 "제품 이름 – 그 제품의 무게"를 뽑는다. 애매하면 버린다(틀린 짝보다 빠진 짝이 낫다).
const W = /(약\s*)?(\d+(?:\.\d+)?)\s*(?:[~∼–-]\s*(\d+(?:\.\d+)?)\s*)?(kg|㎏|킬로그램|킬로(?!\s*(?:미터|와트|m))|g(?![a-z0-9가-힣]*b)|그램)(?![a-zA-Z])\s*(초반|중반|후반|대|이하|미만|이상|까지|정도|안팎)?/gi;
// 앞뒤 글에 이 말이 있으면 제품 무게가 아니다(버티는 무게, 아이 몸무게, 수하물 한도, 차이값, 배터리·부품 등)
const NOT = /하중|견디|버티|버틸|지지|체중|몸무게|아이|아기가|수하물|허용|한도|최대\s*(약\s*)?\d|적재|탑승|용량|까지\s*(사용|가능|태|수납)|더\s*가볍|차이|보다|세탁|건조|기준\s*무게|사료|쌀|탄소|필파워|충전재|솜털|다운\s*\d|안팎의\s*모델|모델을|파운드 이하|맞지만|부터|추가|배터리\s*무게|넘지\s*않/;
const clean = s => s.replace(/\]\([^)]*\)/g, ']').replace(/https?:\S+/g, '').replace(/\*\*|__|`/g, '').replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim();
const toKg = (v, u) => /kg|㎏|킬로/i.test(u) ? v : v / 1000;

function lineWeights(line) {
  const out = []; W.lastIndex = 0; let m;
  while ((m = W.exec(line))) {
    const a = toKg(+m[2], m[4]), b = m[3] ? toKg(+m[3], m[4]) : null;
    const near = line.slice(Math.max(0, m.index - 22), m.index + m[0].length + 12);
    if (/이하|미만|이상|까지/.test(m[5] || '') || NOT.test(near)) continue;
    // "2025 그램 14"의 그램은 단위가 아니라 노트북 이름이다
    if (/그램/.test(m[4]) && (/^\s*(\d|북|프로|AI|플러스|\+|스타일)/i.test(line.slice(m.index + m[0].length)) || /^20[2-3]\d$/.test(m[2]))) continue;
    if (a <= 0.05 || a > 60) continue;
    out.push({ kg: a, kg2: b, about: !!m[1] || !!m[5], at: m.index, text: m[0].trim() });
  }
  return out;
}
// 이름: 굵은 글씨·표 첫 칸·"이름 —/:" 앞부분. 영문자나 숫자 모델명이 있거나 GenRank가 짚은 브랜드가 들어 있어야 한다.
function headName(raw, brands) {
  const cands = [];
  const bold = [...raw.matchAll(/\*\*([^*]{2,60})\*\*/g)].map(x => x[1]);
  const cell = raw.trim().startsWith('|') ? raw.split('|').map(s => s.trim()).filter(Boolean)[0] : null;
  const lead = raw.replace(/^[\s\-*•#>\d.)]+/, '').split(/\s*(?:[:：—]|\s-\s|은 |는 |이 |가 )/)[0];
  for (const c of [cell, ...bold, lead]) if (c) cands.push(c);
  for (let c of cands) {
    c = clean(c).replace(/\].*$/, '').replace(/^.*→\s*/, '').replace(/\s+—.*$/, '').replace(/^\d+[.)]\s*/, '').replace(/^[^:：]{2,30}[:：]\s+/, '').replace(/^[^가-힣A-Za-z0-9]+|[\s:：\-—,.(]+$/g, '').replace(/^(추천|가성비|초경량|1순위|2순위|3순위|가장 가벼운 쪽|경량)\s*[:：]\s*/, '');
    if (c.length < 3 || c.length > 48) continue;
    const b = brands.find(x => c.replace(/\s/g, '').toLowerCase().includes(x.name.replace(/\s/g, '').toLowerCase()));
    if (!b) continue;
    if (/\d+(\.\d+)?\s*(kg|g)\b|추천|장점|단점|무게|브랜드|시리즈|반입|원대|가격|휴대성|모델$|원하|찾는|초보|처음|최신형|표준형|기능|[,·]/.test(c) || /^(kg|만|\d+\s*만)/.test(c)) continue;
    if (!/\d/.test(c) && c.split(/\s+/).length < 2) continue; // '미마'처럼 브랜드만 있으면 어느 제품인지 모른다
    const model = b.name.split(/\s+/).length > 1 || /\d/.test(b.name);
    if (!model && c.replace(/\s/g, '').length <= b.name.replace(/\s/g, '').length + 1) continue; // 브랜드만 있고 제품이 없다
    return { name: c, brand: b, model };
  }
  return null;
}
function extract(ans) {
  const brands = ans.e.map(([name, slug]) => ({ name, slug })).filter(b => b.name.length >= 2).sort((a, b) => b.name.length - a.name.length);
  const out = []; let cur = null, age = 0;
  for (const raw of ans.t.split('\n')) {
    if (!raw.trim()) { continue; }
    const h = headName(raw, brands); age++;
    if (h) { cur = h; age = 0; } else if (/^\s*#|^\s*\d+[.)]\s|^\s*\|/.test(raw) || age > 5) cur = null;
    if (!cur) continue;
    const line = clean(raw), ws = lineWeights(line);
    // 이름과 같은 줄이거나, 바로 이어지는 줄이 "무게…" 또는 숫자로 시작할 때만 그 제품의 무게로 본다
    if (age > 0 && !(/^[\s\-*•]*(제품\s*)?무게\s*[:：는가이]/.test(line) || (age === 1 && /^[\s\-*•]*(약\s*)?\d+(\.\d+)?\s*(kg|g)/i.test(line)))) continue;
    if (new Set(ws.map(w => w.kg)).size !== 1) continue; // 한 줄에 다른 무게가 둘이면 누구 것인지 모른다
    // 같은 줄이라도 이름이 먼저, 가까이 있어야 한다. 다른 브랜드를 견주는 줄은 버린다
    if (age === 0) { const at = line.toLowerCase().indexOf(cur.name.toLowerCase().split(/\s+/)[0]); if (at < 0 || at > ws[0].at || (!raw.includes('|') && ws[0].at - at > 90)) continue; }
    // 이름 줄이 아닌 곳에서 다른 브랜드가 나오면 버린다
    if (age > 0 && brands.some(b => b.name !== cur.brand.name && line.includes(b.name))) continue;
    const s = line.split(/(?<=[.!?])\s/).find(x => x.includes(ws[0].text)) || line;
    out.push({ product: cur.name, brand: cur.brand.name, brandSlug: cur.brand.slug, model1: cur.model, kg: ws[0].kg, kg2: ws[0].kg2, about: ws[0].about, quote: s.replace(/^[\s\-*•|]+/, '').slice(0, 160), q: ans.slug, qText: ans.q, model: ans.m, week: ans.week });
  }
  return out;
}
module.exports = { extract, lineWeights, clean };
