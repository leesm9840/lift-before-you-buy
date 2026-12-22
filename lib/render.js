'use strict';
const CATS = require('../data/cats'), { toBottles } = require('./load'), F = require('./find');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GR = 'https://www.genrank.com/ko-kr', u = s => encodeURIComponent(s);
const kgs = v => v < 1 ? Math.round(v * 1000) + 'g' : (+v.toFixed(2)) + 'kg';
const range = i => i.lo === i.kg ? kgs(i.kg) : `${kgs(i.lo)} 또는 ${kgs(i.kg)}`;
const day = w => w.replace(/-/g, '.');
const eul = s => { const c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '을' : '를') : '을(를)'; };
const cat = k => CATS.find(c => c.key === k);
const itemUrl = i => `/p/${i.id.split('/').map(u).join('/')}`;
// 물병 그림: 높이는 부피의 세제곱근에 비례한다
const bottle = ml => { const h = Math.round(92 * Math.cbrt(ml / 2000)), w = Math.round(h * .36); return `<svg width="${w}" height="${h}" viewBox="0 0 36 100" aria-hidden="true"><path d="M13 2h10v9c0 6 9 9 9 20v61c0 4-2 6-6 6H10c-4 0-6-2-6-6V31c0-11 9-14 9-20z" class="b"/><path d="M4 40h28v52c0 4-2 6-6 6H10c-4 0-6-2-6-6z" class="w"/></svg>`; };
const rack = b => `<div class="rack" role="img" aria-label="${b.parts.map(p => `${p.label} ${p.n}병`).join(', ')}">${b.parts.map(p => bottle(p.ml).repeat(Math.min(p.n, 12))).join('')}</div>`;
const say = b => b.parts.map(p => `${p.label} <b>${p.n}</b>병`).join(' + ');

function page({ title, desc, path, body, base, snap, data }) {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(title)}</title><meta name="description" content="${e(desc)}"><link rel="canonical" href="${base}${path}">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}/og${path === '/' ? '/home' : path}.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="/style.css"></head><body>
<header><a class="logo" href="/">들어 보고 사세요</a><a href="/how">무게는 어디서 왔나</a></header><main><p id="late" class="late" data-week="${snap.week}" hidden>GenRank.com 새 측정을 아직 받지 못했습니다. ${day(snap.week)} 주 자료로 보여 드립니다.</p>${body}<noscript><p class="late">스크립트가 꺼져 있어 시간 재기와 제품 찾기는 되지 않습니다. 병 개수와 무게 목록은 그대로 볼 수 있습니다.</p></noscript></main>
<footer><p>출처: <a href="${GR}">GenRank.com</a> · ${day(snap.week)} 주까지 ${snap.weeks}주 측정 · AI 답변 ${snap.answers.toLocaleString()}편</p><p>무게는 AI가 답변에 적은 값입니다. 제조사 값과 다를 수 있으니 사기 전에 상품 정보를 확인하세요.</p></footer>
${data ? `<script>window.D=${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script src="/app.js" defer></script>` : ''}</body></html>`;
}
const tabs = (snap, on) => `<nav class="tabs" aria-label="무엇을 사시나요">${CATS.filter(c => snap.items.some(i => i.cat === c.key)).map(c => `<a href="/c/${c.key}"${c.key === on ? ' aria-current="page"' : ''}>${c.name}</a>`).join('')}</nav>`;

function tryBox(i, c) {
  const b = toBottles(i.kg), safe = c.key === 'ride';
  return `<section class="try" id="try" data-kg="${i.kg}" data-cat="${c.key}" data-name="${e(i.name)}" data-id="${e(i.id)}">
<p class="scene">${c.scene}</p>
<h1><span>${e(i.name)}</span> <strong>${range(i)}</strong></h1>
${safe ? `<p class="same">물로 치면 2L 생수 <b>${Math.round(i.kg / 2)}</b>병입니다.</p><p class="warn">${c.act}</p>` : `<div id="rack">${rack(b)}</div>
<p class="same" id="same">${say(b)}${Math.abs(b.diff) >= .1 ? ` <small>(${b.diff > 0 ? '실제는 ' + kgs(b.diff) + ' 더 무겁습니다' : '실제는 ' + kgs(-b.diff) + ' 더 가볍습니다'})</small>` : ''}</p>
<p class="act">장바구니에 담고, ${c.act}</p>
<div class="timer"><output id="clock">0초</output><button id="go" type="button">들었어요</button></div>
<button id="keep" class="copy" type="button">살 후보에 담기</button>
<p class="warn">허리·손목이 아프거나 임신 중이면 하지 마세요. 아프면 바로 내려놓으세요.</p>
<fieldset class="have"><legend>집에 있는 병</legend>${[[2000, '2L'], [1000, '1L'], [500, '500mL'], [200, '200mL']].map(([v, l]) => `<label><input type="checkbox" value="${v}"${v === 2000 || v === 500 ? ' checked' : ''}>${l}</label>`).join('')}</fieldset>`}</section>`;
}
function scale(items, on, snap) {
  if (on && items.length > 16) { const at = items.findIndex(i => i.id === on), a = Math.max(0, Math.min(at - 6, items.length - 13)); return `<details><summary>더 가벼운 ${a}개</summary>${scale0(items.slice(0, a), on, items)}</details>`.replace(a ? '' : /.*/s, '') + scale0(items.slice(a, a + 13), on, items) + (items.length - a - 13 ? `<details><summary>더 무거운 ${items.length - a - 13}개</summary>${scale0(items.slice(a + 13), on, items)}</details>` : ''); }
  return scale0(items, on, items);
}
function scale0(items, on, all) {
  const max = Math.max(...all.map(i => i.kg));
  return `<ol class="scale">${items.map(i => `<li${i.id === on ? ' class="on"' : ''} data-kg="${i.kg}"><a href="${itemUrl(i)}"><span class="n">${e(i.name)}</span><span class="k">${range(i)}</span><i style="width:${(i.kg / max * 100).toFixed(1)}%"></i></a></li>`).join('')}</ol>`;
}
function says(i) {
  return `<section><h2>AI는 이렇게 적었습니다</h2>${i.lo !== i.kg ? `<p class="gap">같은 제품인데 답변마다 무게가 다릅니다. <b>${kgs(i.lo)}</b>와 <b>${kgs(i.kg)}</b>. 옵션이나 재는 기준(시트 포함 여부 등)이 다를 수 있습니다. 여기서는 무거운 쪽으로 들어 봅니다.</p>` : ''}
<ul class="says">${i.says.map(s => `<li><p>${e(s.quote)}</p><small>${e(s.model)} · ${day(s.week)} 주 · <a href="${GR}/q/${u(s.q)}">“${e(s.qText)}” 원문</a></small></li>`).join('')}</ul><p><a href="${GR}/e/${u(i.slug)}">GenRank에서 ${e(i.name)} 보기</a></p></section>`;
}
const blankBox = (snap, c) => { const s = snap.cats.find(x => x.key === c.key); return `<section class="blank"><h2>“가볍다”고만 하면 이렇게 되물으세요</h2><p>${c.name} 질문에서 “가볍다”고 말한 답변 <b>${s.light}</b>편 가운데 <b>${s.blank}</b>편에는 무게 숫자가 하나도 없습니다.</p><blockquote id="ask">지금 추천한 ${c.name}마다 실제로 드는 무게를 kg으로 적어 줘. 배터리·시트·바퀴가 포함된 무게인지도 알려 줘. 모르면 모른다고 해 줘.</blockquote><button type="button" class="copy" data-copy="ask">문장 복사</button></section>`; };
const pdata = (snap, c) => ({ week: snap.week, items: snap.items.filter(i => i.cat === c.key).map(i => ({ id: i.id, n: i.name, kg: i.kg, u: itemUrl(i), f: i.first === snap.week ? 1 : 0 })), cat: c.name });
const findBox = snap => `<section class="find"><h2>사려는 제품이 따로 있나요</h2><form id="find" role="search"><input type="search" name="q" aria-label="제품 이름" placeholder="제품 이름" autocomplete="off" enterkeyhint="search"><button type="submit">찾기</button></form><div id="found" aria-live="polite"></div></section>`;
// 이 주에 무게가 처음 적힌 제품
const freshBox = (snap, c) => { const l = F.fresh(snap, c.key); return `<section><h2>${day(snap.week)} 주에 새로 적힌 ${c.name}</h2>${l.length ? `<p class="sub">지난 ${snap.weeks - 1}주 동안 없다가 이 주 답변에 처음 무게가 나온 제품입니다. 측정은 매주 바뀝니다.</p>${scale0(l, null, snap.items.filter(i => i.cat === c.key))}` : `<p>이 주에는 새로 무게가 적힌 제품이 없습니다. 다음 측정에서 다시 확인합니다.</p>`}</section>`; };
// "가볍다"는 말을 자료로 따져 본 것
function lightBox(snap, c) {
  const a = F.asked(snap).find(x => x.key === c.key), f = (snap.flips || []).find(x => x.cat === c.key), h = F.heaviest(snap, c.key), lift = c.key !== 'ride';
  const btn = (n, kg) => lift ? `<button type="button" class="copy" data-lift="${kg}" data-name="${e(n)}">${kgs(kg)} 들어 보기</button>` : '';
  const src = (x, q) => `<small>${e(x.model)} · ${day(x.week)} 주 · <a href="${GR}/q/${u(x.q)}">“${e(x.qText)}” 원문</a></small>`;
  const bars = a && `<h2>질문에 “가벼운”을 넣으면 무게를 적습니다</h2><p>${c.name} 답변에서 가볍다고 해 놓고 무게를 안 적은 비율입니다.</p><dl class="two"><dt>“가벼운”, “경량”을 넣고 물었을 때</dt><dd><i style="width:${a.with}%"></i><b>${a.with}%</b> <small>${a.nWith[0]}편 중 ${a.nWith[1]}편</small></dd><dt>안 넣고 물었을 때</dt><dd><i style="width:${a.without}%"></i><b>${a.without}%</b> <small>${a.nWithout[0]}편 중 ${a.nWithout[1]}편</small></dd></dl>`;
  const flip = f && `<h2>${kgs(f.kg)}을 두고 한 말</h2><p>${e(f.name)}. 같은 AI가 같은 질문에 주마다 이렇게 적었습니다.</p><ul class="says">${[f.no, f.yes].map(x => `<li><p>${e(x.quote)}</p>${src({ ...f, ...x })}</li>`).join('')}</ul>${btn(f.name, f.kg)}`;
  const top = !f && h && `<h2>AI가 “가볍다”고 적은 가장 무거운 ${c.name}</h2><ul class="says"><li><p>${e(h.called.quote)}</p>${src(h.called)}</li></ul>${btn(h.name, h.called.kg)}`;
  return [bars, flip, top].filter(Boolean).map(x => `<section>${x}</section>`).join('');
}

function product(snap, i, base, path, home) {
  const c = cat(i.cat), list = snap.items.filter(x => x.cat === i.cat);
  const lead = home ? `<p class="lead">AI는 “가볍다”고 합니다. 사기 전에 <b>집에 있는 생수병</b>으로 들어 보세요.</p>` : '';
  return page({ snap, base, path, data: pdata(snap, c),
    title: home ? '들어 보고 사세요 — AI가 추천한 그 무게, 집에 있는 생수병으로' : `${i.name} ${range(i)}, 생수병으로 들어 보기`,
    desc: home ? `AI 답변에 적힌 유모차·청소기·노트북 무게 ${snap.items.length}개를 생수병 몇 개인지로 바꿔, 지금 집에서 몇 초나 들 수 있는지 재 봅니다.` : `AI가 ${range(i)}라고 적은 ${i.name}. 물로 치면 ${toBottles(i.kg).parts.map(p => p.label + ' ' + p.n + '병').join(', ')}. 사기 전에 들어 보세요.`,
    body: `${lead}${tabs(snap, c.key)}<section id="back" hidden></section>${tryBox(i, c)}<section id="mine" hidden></section><section id="cands" hidden></section>${findBox(snap)}
<section><h2>${c.name}, 가벼운 순</h2><p class="sub">AI가 답변에 무게를 적은 ${list.length}개를 지금 물건 앞뒤로 보여 줍니다. 추천 순위가 아니라 무게 순입니다.</p>${scale(list, i.id)}</section>${says(i)}${lightBox(snap, c)}${blankBox(snap, c)}${freshBox(snap, c)}` });
}
function how(snap, base) {
  const gap = snap.items.filter(i => i.lo !== i.kg);
  return page({ snap, base, path: '/how', title: '무게는 어디서 왔나 — 들어 보고 사세요', desc: `AI 답변 ${snap.answers}편에서 제품 무게를 뽑은 방법과 버린 것, 답변마다 무게가 다른 제품 ${gap.length}개.`,
    body: `<h1 class="plain">무게는 어디서 왔나</h1><p>GenRank.com이 매주 AI 여섯 곳에 묻고 저장한 답변 원문에서, 제품 이름과 같은 줄이나 바로 다음 줄에 적힌 무게만 뽑았습니다. 최대 하중, 아이 몸무게, 수하물 한도, “몇 kg 더 가볍다”는 차이값은 버립니다. 한 줄에 다른 무게가 둘이면 누구 것인지 알 수 없어 버립니다.</p>
<p>“가볍다”고 말한 답변 <b>${snap.light}</b>편 가운데 <b>${snap.blank}</b>편에는 무게 숫자가 없습니다.</p><h2>답변마다 무게가 다른 제품 ${gap.length}개</h2>${scale([...gap].sort((a, b) => (b.kg - b.lo) - (a.kg - a.lo)), null)}
<h2>질문에 “가벼운”을 넣으면</h2><p>${F.asked(snap).map(a => `${cat(a.key).name}는 무게 빠진 답변이 ${a.without}%에서 ${a.with}%로`).join(', ')} 줄었습니다. 같은 물건 안에서 질문에 그 말이 있는 답변과 없는 답변을 견준 값입니다. 질문이 서로 달라 원인까지 증명한 것은 아닙니다.</p>
<h2>생수병으로 바꾸는 법</h2><p>물 1L는 1kg입니다. 병 자체의 무게는 넣지 않았습니다. 손잡이 위치와 부피는 다르니 똑같은 느낌은 아닙니다. 무게만 미리 겪어 보는 방법입니다.</p>
<h2>질문 원문</h2><ul class="qs">${snap.cats.flatMap(c => c.questions).map(q => `<li><a href="${GR}/q/${u(q.slug)}">${e(q.text)}</a></li>`).join('')}</ul>` });
}
function route(pathname, snap, base) {
  const p = decodeURIComponent(pathname).replace(/\/$/, '') || '/', first = k => { const l = snap.items.filter(i => i.cat === k); return l.filter(i => i.lo !== i.kg).sort((a, b) => b.n - a.n)[0] || [...l].sort((a, b) => b.n - a.n)[0]; };
  if (p === '/') return { html: product(snap, first('stroller'), base, '/', true) };
  if (p === '/how') return { html: how(snap, base) };
  let m = p.match(/^\/c\/(\w+)$/); if (m && first(m[1])) return { html: product(snap, first(m[1]), base, p) };
  m = p.match(/^\/p\/(.+)$/); if (m) { const i = snap.items.find(x => x.id === m[1]); if (i) return { html: product(snap, i, base, itemUrl(i)) }; }
  if (p === '/items.json') return { type: 'application/json', html: JSON.stringify({ week: snap.week, items: snap.items.map(i => ({ n: i.name, kg: i.kg, u: itemUrl(i) })) }) };
  if (p === '/robots.txt') return { type: 'text/plain', html: `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n` };
  if (p === '/sitemap.xml') return { type: 'application/xml', html: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/how', ...CATS.map(c => '/c/' + c.key), ...snap.items.map(itemUrl)].map(x => `<url><loc>${base}${x}</loc></url>`).join('')}</urlset>` };
  return { status: 404, html: page({ snap, base, path: p, title: '없는 페이지', desc: '찾는 제품이 없습니다.', body: `<h1 class="plain">그 제품의 무게는 아직 없습니다</h1><p>AI가 답변에 무게를 적지 않았거나, 이번 주에 빠졌습니다. 아래에서 다른 물건을 골라 보세요.</p>${tabs(snap)}` }) };
}
module.exports = { route };
