'use strict';
const CATS = require('../data/cats'), { toBottles } = require('./load'), F = require('./find');
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const REPO = 'https://github.com/leesm9840/lift-before-you-buy';
const LAW = 'https://www.law.go.kr/LSW/lsInfoP.do?ancYnChk=0&lsId=007363'; // 산업안전보건기준에 관한 규칙 (제665조 중량의 표시 등)
const GR = 'https://www.genrank.com/ko-kr', u = s => encodeURIComponent(s);
const kgs = v => v < 1 ? Math.round(v * 1000) + 'g' : (+v.toFixed(2)) + 'kg';
const range = i => i.lo === i.kg ? kgs(i.kg) : `${kgs(i.lo)} 또는 ${kgs(i.kg)}`;
const day = w => w.replace(/-/g, '.');
const eul = s => { const c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '을' : '를') : '을(를)'; };
// 은/는: 한글은 받침, 영문은 읽는 소리(L M N R), 숫자는 0 1 3 6 7 8이 받침 있는 소리
const eun = s => { const c = s.trim().slice(-1), k = c.charCodeAt(0); return (k >= 0xac00 && k <= 0xd7a3 ? (k - 0xac00) % 28 > 0 : /[lmnr013678]/i.test(c)) ? '은' : '는'; };
// 자료를 보여 주는 곳마다 어느 주에 잰 것인지와 원문이 있는 GenRank.com 쪽을 붙인다
const since = snap => day(new Date(Date.parse(snap.week) - (snap.weeks - 1) * 6048e5).toISOString().slice(0, 10));
const cite = (snap, c) => `<p class="cite">출처: ${c ? `<a href="${GR}/q/${u(c.questions[0].slug)}">GenRank.com “${e(c.questions[0].text)}”</a>${c.questions.length > 1 ? ` 외 <a href="/how#asked">질문 ${c.questions.length - 1}개</a>` : ''}` : `<a href="${GR}">GenRank.com</a>`} · ${since(snap)}~${day(snap.week).slice(5)} 측정</p>`;
// 답변 원문에 섞인 표 기호만 걷어 낸다. 글자는 바꾸지 않는다
const tidy = q => e(q.replace(/\\([~*_|])/g, '$1').replace(/^[#\s|]+|[\s|]+$/g, '').replace(/\s*\|\s*/g, ' · '));
const asks = (snap, k) => snap.cats.find(x => x.key === k);
const cat = k => CATS.find(c => c.key === k);
const itemUrl = i => `/p/${i.id.split('/').map(u).join('/')}`;
// 물병 그림: 높이는 부피의 세제곱근에 비례한다
const bottle = ml => { const h = Math.round(92 * Math.cbrt(ml / 2000)), w = Math.round(h * .36); return `<svg width="${w}" height="${h}" viewBox="0 0 36 100" aria-hidden="true"><path d="M13 2h10v9c0 6 9 9 9 20v61c0 4-2 6-6 6H10c-4 0-6-2-6-6V31c0-11 9-14 9-20z" class="b"/><path d="M4 40h28v52c0 4-2 6-6 6H10c-4 0-6-2-6-6z" class="w"/></svg>`; };
const rack = b => `<div class="rack" role="img" aria-label="${b.parts.map(p => `${p.label} ${p.n}병`).join(', ')}">${b.parts.map(p => bottle(p.ml).repeat(Math.min(p.n, 12))).join('')}</div>`;
// 저울 눈금: 0에서 시작해 1kg마다 긴 금, 가벼운 물건은 100g마다 금. 빨간 바늘이 이 물건의 무게다.
const ruler = (kg, top = kg, hands = [kg]) => { const m = Math.max(kg, top), max = m <= 2 ? Math.ceil(m * 5 + .5) / 5 + .2 : Math.ceil(m * 1.2), step = m <= 2 ? .1 : m <= 12 ? .5 : 1, big = m <= 2 ? .5 : m <= 12 ? 1 : 5, W = 340, x = v => (v / max * W).toFixed(1); let t = '';
  for (let v = 0; v <= max + 1e-9; v += step) { const b = Math.abs(v / big - Math.round(v / big)) < 1e-6; t += `<path d="M${x(v)} 0v${b ? 12 : 6}"/>` + (b ? `<text x="${x(v)}" y="27">${+v.toFixed(1)}</text>` : ''); }
  return `<svg class="ruler" viewBox="-10 -13 ${W + 20} 44" role="img" aria-label="0에서 ${+max.toFixed(1)}kg까지 눈금 위 ${hands.map(kgs).join(', ')}">${t}${hands.map(h => `<path class="hand" d="M${x(h)} 0l-7 -12h14z"/>`).join('')}</svg>`; };
const say = b => b.parts.map(p => `${p.label} <b>${p.n}</b>병`).join(' + ');

function page({ title, desc, path, body, base, snap, data }) {
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(title)}</title><meta name="description" content="${e(desc)}"><link rel="canonical" href="${base}${path}">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}/og${path === '/' ? '/home' : path}.png">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><meta name="theme-color" content="#ffffff"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="/style.css"></head><body data-week="${snap.week}">
<header><a class="logo" href="/">들어 보고 사세요</a><a href="/how">무게는 어디서 왔나</a></header><main>${snap.status && snap.status.ok === false ? `<p class="late">${day(snap.status.at.slice(0, 10))}에 GenRank.com API에서 새 자료를 받지 못했습니다(${e(snap.status.why)}). ${day(snap.week)} 주 자료를 그대로 보여 드립니다.</p>` : ''}${body}<noscript><p class="late">스크립트가 꺼져 있어 시간 재기와 제품 찾기는 되지 않습니다. 병 개수와 무게 목록은 그대로 볼 수 있습니다.</p></noscript></main>
<footer><p>출처: <a href="${GR}">GenRank.com</a> · ${day(snap.week)} 주까지 ${snap.weeks}주 측정 · AI 답변 ${snap.answers.toLocaleString()}편</p><p>무게는 AI가 답변에 적은 값입니다. 제조사 값과 다를 수 있으니 사기 전에 상품 정보를 확인하세요.</p></footer>
${data ? `<script>window.D=${JSON.stringify(data).replace(/</g, '\\u003c')}</script><script src="/sense.js" defer></script><script src="/app.js" defer></script>` : ''}</body></html>`;
}
const tabs = (snap, on) => `<nav class="tabs" aria-label="무엇을 사시나요">${CATS.filter(c => snap.items.some(i => i.cat === c.key)).map(c => `<a href="/c/${c.key}"${c.key === on ? ' aria-current="page"' : ''}>${c.name}</a>`).join('')}</nav>`;

function tryBox(i, c, snap) {
  // 제조사 무게와 5% 넘게 다른 AI 값이 있으면 둘을 나란히 두고 번갈아 들어 보게 한다. 기본은 제조사 무게.
  const far = i.off && [i.lo, i.kg].sort((a, b) => Math.abs(b - i.off.kg) - Math.abs(a - i.off.kg))[0], diff = i.off && Math.abs(far - i.off.kg) > i.off.kg * .05;
  const kg = diff ? i.off.kg : i.kg, b = toBottles(kg), safe = c.key === 'ride', o = snap.official;
  const said = i.says.find(x => (x.kg === (diff ? far : i.kg))) || i.says[0];
  const from = `<p class="cite">${diff ? `AI ${kgs(far)}` : '이 무게'}의 출처: <a href="${GR}/q/${u(said.q)}">GenRank.com “${e(said.qText)}”</a> · ${e(said.model)} · ${day(said.week)} 주 측정</p>`;
  return `<section class="try" id="try" data-kg="${kg}" data-cat="${c.key}" data-name="${e(i.name)}" data-id="${e(i.id)}">
<p class="scene">${c.scene}</p>
<h1><span>${e(i.name)}</span> <strong>${diff ? kgs(kg) : range(i)}</strong></h1>
${diff ? `<p class="maker">AI는 ${kgs(far)}, 제조사는 <b>${kgs(i.off.kg)}</b>이라고 적습니다. ${i.off.note ? e(i.off.note) : `AI가 적은 숫자가 ${far < i.off.kg ? '더 가볍습니다' : '더 무겁습니다'}.`}</p><div class="pick" role="group" aria-label="어느 무게로 들어 볼까요"><button type="button" data-w="${far}" aria-pressed="false">AI ${kgs(far)}</button><button type="button" data-w="${i.off.kg}" aria-pressed="true">제조사 ${kgs(i.off.kg)}</button></div>` : i.off ? `<p class="maker">제조사가 적은 무게와 같습니다.</p>` : ''}
${safe ? `<p class="same">물로 치면 2L 생수 <b>${Math.round(i.kg / 2)}</b>병입니다.</p><p class="warn">${c.act}</p>${from}` : `<div id="rack">${rack(b)}</div><div id="ruler">${ruler(kg, diff ? far : kg)}</div>
<p class="same" id="same">${say(b)}${Math.abs(b.diff) >= .095 ? ` <small>(${b.diff > 0 ? '실제는 ' + kgs(b.diff) + ' 더 무겁습니다' : '실제는 ' + kgs(-b.diff) + ' 더 가볍습니다'})</small>` : ''}</p>
<p class="act" id="live" aria-live="polite">병과 폰을 담고 ${c.act}</p>
<div id="trace" hidden></div>
<div class="timer"><output id="clock">0초</output><button id="sense" type="button" class="main">폰 넣고 시작</button></div>
<div class="second"><button id="go" class="copy" type="button">직접 누르기</button><button id="keep" class="copy" type="button">살 후보에 담기</button></div>
${from}
<p class="warn">폰은 움직임 센서로 들린 순간과 내려놓은 순간을 느끼고, 소리로 시간을 셉니다. 병 없이 폰만 들어 봐도 됩니다. <a href="/how#phone">폰이 아는 법</a></p>
<p class="warn">허리·손목이 아프거나 임신 중이면 하지 마세요. 아프면 바로 내려놓으세요.</p>
${diff ? `<p class="fact"><a href="#off">제조사 무게와 대조한 ${o.said}번 중 ${o.light + o.heavy}번이 달랐고, ${o.light}번은 AI 쪽 숫자가 더 가벼웠습니다.</a></p>` : ''}<fieldset class="have"><legend>집에 있는 병</legend>${[[2000, '2L'], [1000, '1L'], [500, '500mL'], [200, '200mL']].map(([v, l]) => `<label><input type="checkbox" value="${v}"${v === 2000 || v === 500 ? ' checked' : ''}>${l}</label>`).join('')}</fieldset>`}</section>`;
}
function scale(items, on, snap) {
  if (on && items.length > 10) { const at = items.findIndex(i => i.id === on), a = Math.max(0, Math.min(at - 3, items.length - 7)); return `<details><summary>더 가벼운 ${a}개</summary>${scale0(items.slice(0, a), on, items)}</details>`.replace(a ? '' : /.*/s, '') + scale0(items.slice(a, a + 7), on, items) + (items.length - a - 7 ? `<details><summary>더 무거운 ${items.length - a - 7}개</summary>${scale0(items.slice(a + 7), on, items)}</details>` : ''); }
  return scale0(items, on, items);
}
function scale0(items, on, all) {
  const max = Math.max(...all.map(i => i.kg)), sorted = all.every((x, n) => !n || all[n - 1].kg <= x.kg), five = sorted && all[0].kg < 5 ? all.find(i => i.kg >= 5) : null; // 5kg 줄은 가벼운 순 목록에만 긋는다
  return `<ol class="scale">${items.map(i => `${i === five ? `<li class="law">여기부터 5kg. 일터에서는 사람이 5kg 넘는 물건을 들게 하려면 무게를 알려야 합니다. <a href="${LAW}" rel="nofollow">안전보건규칙 제665조</a></li>` : ''}<li${i.id === on ? ' class="on"' : ''} data-kg="${i.kg}"><a class="row" href="${itemUrl(i)}"><span class="n">${e(i.name)}</span><span class="k">${range(i)}</span><i style="width:${(i.kg / max * 100).toFixed(1)}%"></i></a><a class="src" href="${GR}/e/${u(i.slug)}" aria-label="${e(i.name)}, GenRank.com에서 보기">출처</a></li>`).join('')}</ol>`;
}
function says(i) {
  return `<section class="told"><h2>AI는 이렇게 적었습니다</h2>${i.lo !== i.kg ? `<p class="gap">같은 제품인데 답변마다 무게가 다릅니다. <b>${kgs(i.lo)}</b>와 <b>${kgs(i.kg)}</b>. 옵션이나 재는 기준(시트 포함 여부 등)이 다를 수 있습니다. 여기서는 무거운 쪽으로 들어 봅니다.</p>` : ''}
${i.off ? `<p class="gap">제조사 ${e(i.off.by)}가 적은 무게는 <b>${kgs(i.off.kg)}</b>입니다${i.off.what ? ` (${e(i.off.what)})` : ''}. <a href="${e(i.off.url)}" rel="nofollow">제조사 사이트</a></p>` : ''}
<ul class="says">${i.says.map(s => `<li><p>${tidy(s.quote)}</p><small>${e(s.model)} · ${day(s.week)} 주 · <a href="${GR}/q/${u(s.q)}">“${e(s.qText)}” 원문</a></small></li>`).join('')}</ul><p><a href="${GR}/e/${u(i.slug)}">GenRank에서 ${e(i.name)} 보기</a></p></section>`;
}
const blankBox = (snap, c) => { const s = snap.cats.find(x => x.key === c.key); return `<section class="blank"><h2>“가볍다”고만 하면 이렇게 되물으세요</h2><p>${c.name} 질문에서 “가볍다”고 말한 답변 <b>${s.light}</b>편 가운데 <b>${s.blank}</b>편에는 무게 숫자가 하나도 없습니다.</p>${cite(snap, s)}<blockquote id="ask">지금 추천한 ${c.name}마다 실제로 드는 무게를 kg으로 적어 줘. 배터리·시트·바퀴가 포함된 무게인지도 알려 줘. 모르면 모른다고 해 줘.</blockquote><button type="button" class="copy" data-copy="ask">문장 복사</button></section>`; };
const pdata = (snap, c) => ({ week: snap.week, items: snap.items.filter(i => i.cat === c.key).map(i => ({ id: i.id, n: i.name, kg: i.kg, u: itemUrl(i), f: i.first === snap.week ? 1 : 0 })), cat: c.name });
// 제조사 공식 무게와 대조한 결과. 숫자는 scripts/snapshot.js가 세어 snap.official에 넣는다.
function officialBox(snap, c, all) {
  const o = snap.official; if (!o) return ''; const diff = o.light + o.heavy, mine = o.products.filter(p => p.cases.length && (all || p.cat === c.key));
  const row = p => p.cases.map(x => `<li><p><b>${e(p.name)}</b> AI <b>${kgs(x.kg)}</b> · 제조사 <b>${kgs(p.kg)}</b>${p.what ? ` <small>(${e(p.what)})</small>` : ''}</p><p class="q">${tidy(x.quote)}</p><small>${e(x.model)} · ${day(x.week)} 주 · <a href="${GR}/q/${u(x.q)}">“${e(x.qText)}” 원문</a> · <a href="${e(p.url)}" rel="nofollow">제조사 사이트</a></small>${p.cat !== 'ride' && !all ? `<button type="button" class="copy" data-lift="${p.kg}" data-name="${e(p.name)}">${kgs(p.kg)} 들어 보기</button>` : ''}</li>`).join('');
  const top = Math.max(1, ...mine.flatMap(p => [p.kg, ...p.cases.map(x => x.kg)])) * 1.08, at = v => (v / top * 100).toFixed(1) + '%';
  const gaps = mine.map(p => { const k = [...new Set(p.cases.map(x => x.kg))].sort((a, b) => a - b), lo = Math.min(p.kg, ...k), hi = Math.max(p.kg, ...k); return `<li><p><b>${e(p.name)}</b><span>AI ${k.map(kgs).join(', ')} <b>제조사 ${kgs(p.kg)}</b></span></p><div class="gapline" aria-hidden="true"><i style="left:${at(lo)};width:${at(hi - lo)}"></i>${k.map(v => `<em style="left:${at(v)}"></em>`).join('')}<strong style="left:${at(p.kg)}"></strong></div></li>`; }).join('');
  return `<section class="off" id="off"><h2>제조사 무게와 다를 때, AI 쪽이 대개 더 가볍습니다</h2><p>${o.products.length}개 제품에서 AI가 무게를 적은 <b>${o.said}번</b>을 제조사 사이트와 하나씩 대조했습니다. <b>${diff}번</b>이 5% 넘게 달랐고, 그중 <b>${o.light}번</b>은 AI가 더 가볍게 적었습니다.</p>
${mine.length ? `<ul class="gaps">${gaps}</ul><p class="key"><em></em>AI가 적은 무게 <strong></strong>제조사가 적은 무게</p>` : `<p>${c.name}에서는 다른 답이 없었습니다.</p>`}${cite(snap, all ? null : asks(snap, c.key))}
<details><summary>왜 다른가, 답변 원문</summary><p>가벼웠던 12번을 제조사 페이지에서 다시 확인했습니다(2026.12.23). 8번은 제조사가 적은 어느 구성 무게와도 맞지 않았습니다(버터플라이, 폭스5 리뉴, 다이슨 펜슬백, LG 코드제로 A5). 2번은 부가부도 쓰는 가장 가벼운 구성의 숫자였고(드래곤플라이 7.9~9.9kg 중 7.9kg), 2번은 옛 모델의 무게로 보입니다(그램 14는 지금 1,120g, 옛 모델이 999g). 무거웠던 2번은 구성까지 확인하지 못했습니다. 답변에는 그런 설명이 없었습니다. ${day(o.checked)} 제조사 사이트 기준.</p>${mine.length ? `<ul class="says">${mine.map(row).join('')}</ul>` : ''}</details>${all ? '' : `<p class="next"><a href="/how#official">대조한 ${o.products.length}개 제품 모두 보기</a></p>`}</section>`;
}
// "가볍다"는 말이 실제로 몇 kg까지 쓰였나. 이 종류의 모든 제품을 저울 하나에 점으로 올린다.
// 채운 점 = AI가 "가볍다"고 적은 제품(그때 적은 무게), 빈 점 = 그런 말이 없던 제품. 바늘은 손으로 옮긴다(app.js).
function mapBox(snap, c, from) {
  const all = snap.items.filter(i => i.cat === c.key).map(i => ({ kg: i.called ? i.called.kg : i.kg, on: !!i.called, n: i.name })).sort((a, b) => a.kg - b.kg), lit = all.filter(i => i.on); if (lit.length < 3) return '';
  const lo = lit[0], hi = lit.at(-1), top = all.at(-1).kg, max = top <= 6 ? Math.ceil(top * 2) / 2 : Math.ceil(top), W = 340, x = v => v / max * W, D = 7.6, stack = {}, cs = asks(snap, c.key);
  const dots = [...lit, ...all.filter(i => !i.on)].map(i => { const b = Math.round(x(i.kg) / D), h = stack[b] = (stack[b] || 0) + 1; return { ...i, x: b * D, h }; }), H = Math.max(...Object.values(stack)) * D + 14, big = max <= 6 ? .5 : max <= 16 ? 1 : 5, step = big / (max <= 6 ? 5 : max <= 16 ? 2 : 5);
  let t = ''; for (let k = 0; k * step <= max + 1e-9; k++) { const v = k * step, B = Math.abs(v / big - Math.round(v / big)) < 1e-6; t += `<path d="M${x(v).toFixed(1)} 0v${B ? 12 : 6}"/>` + (B ? `<text x="${x(v).toFixed(1)}" y="27">${+v.toFixed(1)}</text>` : ''); }
  const kg = Math.min(from, max), under = all.filter(i => i.kg <= kg + 1e-9).length;
  return `<section class="map" id="map" data-max="${max}"><h2>AI가 “가볍다”고 한 ${c.name}, <b>${kgs(lo.kg)}</b>부터 <b>${kgs(hi.kg)}</b>까지</h2>
<p>같은 “가볍다”인데 ${(hi.kg / lo.kg).toFixed(1)}배 차이입니다. ${cs.over5 && cs.over5 < cs.called ? `“가볍다”던 ${cs.called}개 중 ${cs.over5}개는 5kg 이상입니다. ` : ''}큰 제품과 작은 제품이 섞여 있지만, 그 말만으로는 구별되지 않습니다. 바늘을 옮겨 내가 들 무게를 맞춰 보세요.</p>
<div class="board"><svg viewBox="-10 ${(-H).toFixed(1)} ${W + 20} ${(H + 34).toFixed(1)}" role="img" aria-label="${c.name} ${all.length}개의 무게. 가볍다고 적힌 ${lit.length}개는 ${kgs(lo.kg)}에서 ${kgs(hi.kg)}">${dots.map(d => `<circle cx="${d.x.toFixed(1)}" cy="${(3 - d.h * D).toFixed(1)}" r="3" data-kg="${d.kg}" class="${d.on ? 'lit' : 'dim'}${d.kg > kg ? ' off' : ''}"/>`).join('')}<path class="floor" d="M-10 0h${W + 20}"/>${t}<g id="cursor" transform="translate(${x(kg).toFixed(1)} 0)"><path class="stem" d="M0 0v${(-H + 2).toFixed(1)}"/><path class="hand" d="M0 1l-8 13h16z"/></g></svg><input id="upto" type="range" min="0" max="${max}" step="${max <= 6 ? .05 : .1}" value="${kg}" aria-label="들 수 있는 무게(kg)"></div>
<p class="key"><i class="lit"></i>AI가 “가볍다”고 함 <i class="dim"></i>그런 말 없음</p>
<div class="read-out" aria-live="polite"><output id="uptokg">${kgs(kg)}</output><p id="uptosay">${c.name} ${all.length}개 중 <b>${under}개</b>가 이 안에 듭니다.</p></div>${c.key === 'ride' ? '' : '<button type="button" class="copy" id="uptogo">이 무게로 들어 보기</button>'}${cite(snap, cs)}</section>`;
}
const fold = (title, body) => body ? `<details><summary>${title}</summary>${body}</details>` : '';
const findBox = snap => `<section class="find"><h2>사려는 제품이 따로 있나요</h2><form id="find" role="search"><input type="search" name="q" aria-label="제품 이름" placeholder="제품 이름" autocomplete="off" enterkeyhint="search"><button type="submit">찾기</button></form><div id="found" aria-live="polite"></div></section>`;
// 다시 물으면 무게가 바뀌는 제품. 저울 하나에 바늘이 여러 개 선다. 숫자는 scripts/snapshot.js가 센다.
const spread = i => i.told.kg.at(-1) - i.told.kg[0], moved = l => l.filter(i => i.told && i.told.kg.at(-1) / i.told.kg[0] > 1.1).sort((a, b) => b.told.n - a.told.n || spread(b) - spread(a));
const needles = i => `<li><p><a href="${itemUrl(i)}"><b>${e(i.name)}</b></a> 답 ${i.told.n}편에 <b>${i.told.kg.map(kgs).join(', ')}</b></p>${ruler(i.told.kg.at(-1), i.told.kg.at(-1), i.told.kg)}</li>`;
function wobbleBox(snap, c, all) {
  const l = moved(snap.items.filter(i => all || i.cat === c.key)), [n, m] = all ? [snap.wobble.often, snap.wobble.moved] : snap.wobble.cats[c.key]; if (!m) return '';
  const top = l[0], d = spread(top);
  return `<section class="wob" id="wobble"><h2>${all ? '다시 물으면 무게가 바뀌는 제품' : `${c.name}, 다시 물으면 무게가 바뀝니다`}</h2><p>답 세 편 이상에 무게가 적힌 ${all ? '제품' : c.name} <b>${n}개 중 ${m}개</b>는 답마다 무게가 10% 넘게 달랐습니다. ${e(top.name)}${eun(top.name)} 답 ${top.told.n}편에서 ${top.told.kg.map(kgs).join(', ')}이었습니다. ${kgs(+d.toFixed(2))} 차이${d >= 1.7 && d <= 2.3 ? ', 2L 생수 한 병입니다' : '입니다'}. 어느 쪽이 맞는지는 답만 봐서는 알 수 없습니다.</p><ul class="says">${(all ? l : l.slice(0, 2)).map(needles).join('')}</ul>${all ? '' : `<p><a href="/how#wobble">전체 ${snap.wobble.often}개 중 ${snap.wobble.moved}개 모두 보기</a></p>`}${cite(snap, all ? null : asks(snap, c.key))}</section>`;
}
// 이 주에 무게가 처음 적힌 제품
const freshBox = (snap, c) => { const l = F.fresh(snap, c.key); return fold(`이번 주(${day(snap.week).slice(5)}) 새로 적힌 ${c.name} ${l.length}개`, `${l.length ? `<p class="sub">지난 ${snap.weeks - 1}주 동안 없다가 이 주 답변에 처음 무게가 나온 제품입니다. 측정은 매주 바뀝니다.</p>${scale0(l, null, snap.items.filter(i => i.cat === c.key))}` : `<p>이 주에는 새로 무게가 적힌 제품이 없습니다. 다음 측정에서 다시 확인합니다.</p>`}${cite(snap, asks(snap, c.key))}`); };
// "가볍다"는 말을 자료로 따져 본 것
function lightBox(snap, c) {
  const a = F.asked(snap).find(x => x.key === c.key), f = (snap.flips || []).find(x => x.cat === c.key), h = F.heaviest(snap, c.key), lift = c.key !== 'ride';
  const btn = (n, kg) => lift ? `<button type="button" class="copy" data-lift="${kg}" data-name="${e(n)}">${kgs(kg)} 들어 보기</button>` : '';
  const src = (x, q) => `<small>${e(x.model)} · ${day(x.week)} 주 · <a href="${GR}/q/${u(x.q)}">“${e(x.qText)}” 원문</a></small>`;
  const bars = a && `<h2>“가벼운”을 넣은 질문의 답에는 무게가 더 자주 적혀 있습니다</h2><p>${c.name} 답변에서 가볍다고 해 놓고 무게를 안 적은 비율입니다.</p><dl class="two"><dt>“가벼운”, “경량”을 넣고 물었을 때</dt><dd><i style="width:${a.with}%"></i><b>${a.with}%</b> <small>${a.nWith[0]}편 중 ${a.nWith[1]}편</small></dd><dt>안 넣고 물었을 때</dt><dd><i style="width:${a.without}%"></i><b>${a.without}%</b> <small>${a.nWithout[0]}편 중 ${a.nWithout[1]}편</small></dd></dl>`;
  const flip = f && `<h2>${kgs(f.kg)}을 두고 한 말</h2><p>${e(f.name)}. 같은 AI가 같은 질문에 두 주에 걸쳐 이렇게 적었습니다. 가볍다는 말과 가볍지 않다는 말이 한 답 안에 함께 있기도 합니다.</p><ul class="says">${[f.no, f.yes].map(x => `<li><p>${tidy(x.quote)}</p>${src({ ...f, ...x })}</li>`).join('')}</ul>${btn(f.name, f.kg)}`;
  const top = !f && h && `<h2>AI가 “가볍다”고 적은 가장 무거운 ${c.name}</h2><ul class="says"><li><p>${tidy(h.called.quote)}</p>${src(h.called)}</li></ul>${btn(h.name, h.called.kg)}`;
  const cs = snap.cats.find(x => x.key === c.key), law = cs.called >= 5 && cs.over5 > 0 && cs.over5 < cs.called && `<h2>“가볍다”던 ${c.name} ${cs.called}개 중 ${cs.over5}개가 5kg 이상</h2><p>AI가 무게를 적으면서 “가볍다”, “경량”이라고 한 ${c.name}입니다. 5kg은 일터에서 사람이 들 물건에 무게를 표시하도록 정한 기준입니다. <a href="${LAW}" rel="nofollow">산업안전보건기준에 관한 규칙 제665조</a></p>`;
  return [law, bars, flip, top].filter(Boolean).map(x => { const m = x.match(/^<h2>(.*?)<\/h2>/); return fold(m[1], x.slice(m[0].length) + cite(snap, asks(snap, c.key))); }).join('');
}

function product(snap, i, base, path, home) {
  const c = cat(i.cat), list = snap.items.filter(x => x.cat === i.cat);
  const lead = home ? `<p class="lead">AI가 “가볍다”는 물건, 생수병으로 들어 보세요. <b>장바구니 속 폰이 셉니다.</b></p>` : '';
  return page({ snap, base, path, data: pdata(snap, c),
    title: home ? '들어 보고 사세요 — AI가 추천한 그 무게, 집에 있는 생수병으로' : `${i.name} ${range(i)}, 생수병으로 들어 보기`,
    desc: home ? `AI 답변에 적힌 유모차·청소기·노트북 무게 ${snap.items.length}개를 생수병 몇 개인지로 바꿔 줍니다. 폰을 장바구니에 같이 넣으면 들린 순간부터 몇 초 버티는지 폰이 셉니다.` : `AI가 ${range(i)}라고 적은 ${i.name}. 물로 치면 ${toBottles(i.kg).parts.map(p => p.label + ' ' + p.n + '병').join(', ')}. 사기 전에 들어 보세요.`,
    body: `${lead}${tabs(snap, c.key)}<section id="pair" hidden></section><section id="back" hidden></section><div class="cols"><div class="lift">${tryBox(i, c, snap)}<section id="mine" hidden></section><section id="cands" hidden></section></div><div class="read">
${mapBox(snap, c, i.off ? i.off.kg : i.kg)}${findBox(snap)}<section><h2>${c.name}, 가벼운 순</h2><p class="sub">AI가 답변에 무게를 적은 ${list.length}개입니다. 추천 순위가 아니라 무게 순입니다.</p>${scale(list, i.id)}${cite(snap, asks(snap, c.key))}</section>${officialBox(snap, c)}${wobbleBox(snap, c)}${blankBox(snap, c)}${says(i)}<section class="more"><h2>더 따져 본 것</h2>${freshBox(snap, c)}${lightBox(snap, c)}</section></div></div>` });
}
function how(snap, base) {
  return page({ snap, base, path: '/how', title: '무게는 어디서 왔나 — 들어 보고 사세요', desc: `AI 답변 ${snap.answers}편에서 제품 무게를 뽑은 방법과 버린 것, 다시 물으면 무게가 바뀌는 제품 ${snap.wobble.moved}개, 제조사 무게와 다른 답 ${snap.official.light + snap.official.heavy}번.`,
    body: `<h1 class="plain">무게는 어디서 왔나</h1><p>GenRank.com이 매주 AI 여섯 곳에 묻고 저장한 답변 원문에서, 제품 이름과 같은 줄이나 바로 다음 줄에 적힌 무게만 뽑았습니다. 최대 하중, 아이 몸무게, 수하물 한도, “몇 kg 더 가볍다”는 차이값은 버립니다. 한 줄에 다른 무게가 둘이면 누구 것인지 알 수 없어 버립니다.</p>
<p>“가볍다”고 말한 답변 <b>${snap.light}</b>편 가운데 <b>${snap.blank}</b>편에는 무게 숫자가 없습니다.</p>
${wobbleBox(snap, null, true)}<p class="sub">“9kg대”, “7.9~9.9kg”처럼 폭을 두고 적은 답은 다르다고 세지 않았습니다. 구성(시트 포함 여부)이나 연식이 달라서일 수 있지만, 답에는 그런 설명이 없었습니다.</p>
<h2 id="official">제조사 공식 무게와 대조한 ${snap.official.products.length}개 제품</h2><p>${e(snap.official.rule)}</p><table class="tbl"><thead><tr><th>제품</th><th>제조사</th><th>AI가 적은 횟수</th><th>가볍게</th><th>무겁게</th></tr></thead><tbody>${snap.official.products.map(p => `<tr><td><a href="${e(p.url)}" rel="nofollow">${e(p.name)}</a></td><td>${kgs(p.kg)}</td><td>${p.said}</td><td>${p.light || ''}</td><td>${p.heavy || ''}</td></tr>`).join('')}</tbody><tfoot><tr><td>합계</td><td></td><td>${snap.official.said}</td><td>${snap.official.light}</td><td>${snap.official.heavy}</td></tr></tfoot></table>${officialBox(snap, null, true).replace(/<h2>.*?<\/h2>/, '<h3>달랐던 답 전부</h3>')}
<h2>질문에 “가벼운”을 넣으면</h2><p>${F.asked(snap).map(a => `${cat(a.key).name}는 무게 빠진 답변이 ${a.without}%에서 ${a.with}%로`).join(', ')} 줄었습니다. 같은 물건 안에서 질문에 그 말이 있는 답변과 없는 답변을 견준 값입니다. 질문이 서로 달라 원인까지 증명한 것은 아닙니다.</p>
<h2 id="phone">폰은 들린 것을 어떻게 아나</h2><p>폰에 든 움직임 센서(가속도)만 씁니다. 바닥에 1.5초 가만히 두면 그 폰의 센서 잡음을 재고, 그 다섯 배로 흔들리면 들린 것으로 봅니다. 내려놓으면 바닥에 닿는 충격 뒤에 조용해지고 기울기가 멈춥니다. 충격 없이 조용하기만 하면 혼자 끝내지 않고 “내려놓으셨나요?”라고 묻습니다. 센서 값은 이 폰 밖으로 나가지 않고, 위치·마이크·카메라는 쓰지 않습니다.</p>
<p>이 규칙을 만들 때 쓰지 않은 실제 스마트폰 기록으로 시험했습니다. 아홉 사람이 폰 4종을 허리에 차고 서고 걷고 계단을 오른 40초짜리 <b>348토막</b>에서 들린 순간을 모두 알아챘고, 들고 있는 동안 멋대로 끝낸 적은 없었습니다. 가만히 서 있던 79토막 중 8토막에서는 “내려놓으셨나요?”라고 물었습니다. 안드로이드 크롬처럼 값을 거칠게 끊어 넣으면 물음이 14~15토막으로 늘고, 그중 4~5토막은 기록 속 사람이 답할 수 없어 끝났습니다. 들어 올리고 내려놓는 동작은 계산으로 만들어 붙였고, 장바구니에 넣은 폰의 기록은 아닙니다. <a href="${REPO}/blob/main/docs/sense-check.md" rel="nofollow">시험 방법과 결과</a></p>
<p>결과에 그려지는 빨간 줄은 0.25초마다 잰 흔들림입니다. 힘을 쓴 뒤 팔 떨림이 커졌다고 보고한 연구가 28편 중 68%였습니다(<a href="https://doi.org/10.1093/bmb/ldaf022" rel="nofollow">Kuliś 외, 2025</a>). 여기 그려지는 줄에는 걸음과 장바구니 흔들림도 섞이므로 건강이나 근력을 재는 값이 아닙니다.</p>
<h2>생수병으로 바꾸는 법</h2><p>물 1L는 1kg입니다. 병 자체의 무게는 넣지 않았습니다. 손잡이 위치와 부피는 다르니 똑같은 느낌은 아닙니다. 무게만 미리 겪어 보는 방법입니다.</p>
<h2 id="asked">질문 원문</h2><ul class="qs">${snap.cats.flatMap(c => c.questions).map(q => `<li><a href="${GR}/q/${u(q.slug)}">${e(q.text)}</a></li>`).join('')}</ul>` });
}
function route(pathname, snap, base) {
  const p = decodeURIComponent(pathname).replace(/\/$/, '') || '/', first = k => { const l = snap.items.filter(i => i.cat === k), gap = i => i.off ? Math.max(Math.abs(i.lo - i.off.kg), Math.abs(i.kg - i.off.kg)) / i.off.kg : 0, g = [...l].sort((a, b) => gap(b) - gap(a))[0]; if (g && gap(g) > .05) return g; return l.filter(i => i.lo !== i.kg).sort((a, b) => b.n - a.n)[0] || [...l].sort((a, b) => b.n - a.n)[0]; };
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
