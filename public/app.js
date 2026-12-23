(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, text, attrs = {}) => { const n = document.createElement(tag); if (text != null) n.textContent = text; for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const fmt = k => k < 1 ? Math.round(k * 1000) + 'g' : +k.toFixed(2) + 'kg';
  const time = s => s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초';
  const day = w => +w.slice(5, 7) + '월 ' + +w.slice(8) + '일';

  // 기록은 이 기기에만 둔다. 저장이 막힌 브라우저에서는 창을 닫을 때까지만 기억한다.
  const mem = {};
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem('lift:' + k)) ?? mem[k] ?? d; } catch { return mem[k] ?? d; } };
  const set = (k, v) => { mem[k] = v; try { localStorage.setItem('lift:' + k, JSON.stringify(v)); return true; } catch { return false; } };

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const text = b.dataset.text || $('#' + b.dataset.copy).textContent;
    // 휴대폰에서는 결과 문장을 메신저로 바로 보낼 수 있게 기기의 공유 창을 연다. 없으면 복사한다.
    if (b.dataset.text && navigator.share) { try { await navigator.share({ text }); return; } catch (err) { if (err && err.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); b.textContent = '복사했습니다'; } catch { b.textContent = '복사가 막혔습니다. 길게 눌러 복사하세요'; }
  });

  // 측정은 매주 나온다. 두 주 넘게 새 자료를 못 받았으면 화면 맨 위에 말한다.
  const week = document.body.dataset.week;
  if (week && Date.now() - Date.parse(week) > 15 * 864e5) $('main').prepend(el('p', `GenRank.com 새 측정을 아직 받지 못했습니다. ${day(week)} 주 자료로 보여 드립니다.`, { class: 'late' }));

  /* ---------- 제품 찾기: 제품 이름을 한 번만 받아 기기 안에서 찾는다 ---------- */
  const find = $('#find'), out = $('#found');
  let all = null;
  async function load() {
    if (all) return all;
    const slow = setTimeout(() => { out.replaceChildren(el('p', '목록을 받는 중입니다. 연결이 느립니다.')); }, 1200);
    const stop = new AbortController(), limit = setTimeout(() => stop.abort(), 10000);
    try {
      const r = await fetch('/items.json', { signal: stop.signal }); if (!r.ok) throw new Error(r.status);
      const j = await r.json(); if (!Array.isArray(j.items)) throw new Error('형식'); return all = j;
    } finally { clearTimeout(slow); clearTimeout(limit); }
  }
  const flat = s => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
  function byHand(why) {
    const f = el('form', null, { class: 'hand' }), i = el('input', null, { type: 'number', inputmode: 'decimal', step: '0.01', min: '0.1', max: '20', required: '', 'aria-label': '무게(kg)', placeholder: '예: 6.4' });
    f.append(el('p', why), i, el('span', 'kg'), el('button', '이 무게로 들기', { type: 'submit' }));
    f.onsubmit = ev => { ev.preventDefault(); const name = $('input', find).value.trim() || '직접 넣은 무게'; if (+i.value >= .1 && +i.value <= 20) custom(name, +i.value); };
    return f;
  }
  async function search() {
    const q = flat($('input', find).value); if (!q) { out.replaceChildren(); return; }
    let j;
    try { j = await load(); } catch {
      const again = el('button', '다시 받기', { type: 'button', class: 'copy' }); again.onclick = search;
      out.replaceChildren(el('p', navigator.onLine === false ? '인터넷이 끊겨 제품 목록을 못 받았습니다. 지금 화면의 들어 보기는 그대로 됩니다.' : '제품 목록을 못 받았습니다. 지금 화면의 들어 보기는 그대로 됩니다.'), again, byHand('상품 정보에 적힌 무게를 알면 바로 들어 볼 수 있습니다.')); return;
    }
    if (flat($('input', find).value) !== q) return;
    const hit = j.items.filter(i => flat(i.n).includes(q)).slice(0, 8);
    if (!hit.length) { out.replaceChildren(byHand('AI 답변에 무게가 적힌 적 없는 제품입니다. 상품 정보에 적힌 무게를 넣어 주세요.')); return; }
    const ul = el('ul'); for (const i of hit) { const a = el('a', null, { href: i.u + '#try' }); a.append(el('span', i.n), el('b', fmt(i.kg))); const li = el('li'); li.append(a); ul.append(li); }
    out.replaceChildren(ul);
  }
  if (find) { find.onsubmit = e => { e.preventDefault(); search(); }; $('input', find).oninput = search; }

  /* ---------- 들어 보기 ---------- */
  const box = $('#try'); if (!box) return;
  const now = { kg: +box.dataset.kg, n: box.dataset.name, id: box.dataset.id, u: location.pathname };
  const cat = box.dataset.cat, D = window.D, go = $('#go'), clock = $('#clock');
  const lifts = () => get(cat, []), limitOf = r => { const ok = r.filter(x => x.ok).map(x => x.kg), no = r.filter(x => !x.ok).map(x => x.kg); return { ok: ok.length ? Math.max(...ok) : 0, no: no.length ? Math.min(...no) : Infinity }; };

  function custom(name, kg) {
    Object.assign(now, { kg, n: name, id: null, u: location.pathname });
    $('h1 span', box).textContent = name; $('h1 strong', box).textContent = fmt(kg); $('#mine').hidden = true;
    const s = $('.scene', box); if (s) s.textContent = '직접 넣은 무게입니다.'; const mk = $('.maker', box); if (mk) mk.remove(); const pk = $('.pick', box); if (pk) pk.remove(); const fa = $('.fact', box); if (fa) fa.remove();
    reset(); draw(); keepLabel(); box.scrollIntoView({ block: 'start' });
  }
  // AI가 적은 무게와 제조사 무게를 번갈아 들어 본다
  $$('.pick button').forEach(b => b.onclick = () => { $$('.pick button').forEach(x => x.setAttribute('aria-pressed', x === b)); now.kg = +b.dataset.w; $('h1 strong').textContent = fmt(now.kg); reset(); draw(); keepLabel(); });
  $$('[data-lift]').forEach(b => b.onclick = () => custom(b.dataset.name, +b.dataset.lift));

  // 후보: 사려는 것 몇 개를 담아 두고, 들어 본 것과 안 들어 본 것을 나눠 본다
  const keep = $('#keep'), cands = () => get('cands', []);
  const isKept = () => cands().some(c => c.n === now.n && c.kg === now.kg);
  const keepLabel = () => { if (keep) { keep.textContent = isKept() ? '후보에서 빼기' : '살 후보에 담기'; keep.setAttribute('aria-pressed', isKept()); } };
  if (keep) keep.onclick = () => { const c = cands(); const kept = set('cands', isKept() ? c.filter(x => !(x.n === now.n && x.kg === now.kg)) : [...c, { n: now.n, kg: now.kg, u: now.id ? now.u : null, cat, cn: D.cat }].slice(-8)); keepLabel(); showCands(); if (!kept) $('#cands').append(el('p', '이 브라우저는 저장을 막아 두어, 창을 닫으면 후보가 지워집니다.', { class: 'sub' })); };
  function showCands() {
    const s = $('#cands'), c = cands(); s.hidden = !c.length; if (!c.length) return;
    const ul = el('ul', null, { class: 'cands' });
    for (const x of [...c].sort((a, b) => a.kg - b.kg)) {
      const r = get(x.cat, []).filter(l => l.n === x.n && l.kg === x.kg).pop(), L = limitOf(get(x.cat, []));
      const state = r ? `${time(r.s)} 들어 봄, ${r.ok ? '괜찮음' : '버거움'}` : x.kg <= L.ok ? '더 무거운 것도 괜찮았음' : x.kg >= L.no ? '더 가벼운 것도 버거웠음' : '아직 안 들어 봄';
      const li = el('li'), a = x.u ? el('a', x.n, { href: x.u + '#try' }) : el('span', x.n); li.append(a, el('b', fmt(x.kg)), el('small', state)); ul.append(li);
    }
    s.replaceChildren(el('h2', `살 후보 ${c.length}개`), ul);
  }

  // 다시 왔을 때: 지난 기록으로 이어서 하고, 새 측정 주에 내 한계 안으로 들어온 제품을 알려 준다
  function back() {
    const s = $('#back'), r = lifts(), seen = get('week', null); set('week', D.week); if (!s || !r.length) return;
    const L = limitOf(r), last = r[r.length - 1], fit = D.items.filter(i => i.f && i.kg <= L.ok);
    s.hidden = false; s.replaceChildren(el('p', L.ok ? `지난번에 ${D.cat} ${fmt(L.ok)}까지 괜찮다고 하셨습니다.` : `지난번에 ${last.n} ${fmt(last.kg)}은 버겁다고 하셨습니다.`));
    if (L.ok && fit.length) { const p = el('p', `${day(D.week)} 주에 새로 적힌 제품 중 그 안에 드는 것: `); fit.slice(0, 3).forEach((i, k) => { if (k) p.append(', '); p.append(el('a', `${i.n} ${fmt(i.kg)}`, { href: i.u + '#try' })); }); s.append(p); }
    else if (seen && seen !== D.week) s.append(el('p', `그 뒤로 ${day(D.week)} 주 답변이 더해졌습니다.`));
  }

  function mark() { // 가벼운 순 목록에 한계선을 긋는다
    const r = lifts(), L = limitOf(r); $$('.scale .cut').forEach(x => x.remove()); if (!r.length) return;
    const cap = L.ok || (L.no === Infinity ? Infinity : L.no - .001); let cut = null;
    $$('.scale li').forEach(li => { const over = +li.dataset.kg > cap; li.classList.toggle('over', over); if (over && !cut) cut = li; });
    if (cut && L.ok) { cut.before(el('li', `여기까지 들어 봤습니다 (${fmt(L.ok)})`, { class: 'cut' })); const d = cut.closest('details'); if (d) d.open = true; } // 한계선이 접힌 목록 안에 숨지 않게 연다
  }
  function show() {
    const r = lifts(), m = $('#mine'); mark(); showCands(); if (!r.length) return;
    const l = r[r.length - 1], L = limitOf(r), can = D.items.filter(i => i.kg <= L.ok).length;
    const next = L.ok ? D.items.find(i => i.kg >= L.ok + .3 && i.kg < L.no && i.kg <= Math.max(L.ok * 1.4, L.ok + .6) && i.kg <= 12) : D.items.filter(i => i.kg < L.no * .85).pop();
    m.hidden = false; m.replaceChildren(el('h2', `${fmt(l.kg)}, ${time(l.s)} 들었습니다.`));
    m.append(el('p', l.ok ? `이 무게는 괜찮다고 하셨습니다. 여기 나온 ${D.cat} ${D.items.length}개 중 ${can}개가 이만큼이거나 더 가볍습니다.` : `이 무게는 버겁다고 하셨습니다.${can ? '' : ' 더 가벼운 것으로 한 번 더 들어 보세요.'}`));
    if (next && next.id !== now.id) { const p = el('p'); p.append(el('a', `다음은 ${next.n} ${fmt(next.kg)}`, { href: next.u + '#try' })); m.append(p); }
    const row = el('div', null, { class: 'row' }), del = el('button', '기록 지우기', { type: 'button' });
    del.onclick = () => { set(cat, []); location.reload(); };
    row.append(el('button', navigator.share ? '결과 보내기' : '결과 문장 복사', { type: 'button', 'data-copy': 'x', 'data-text': `${l.n} ${fmt(l.kg)}, 생수병으로 ${time(l.s)} 들어 봤어요. ${l.ok ? '이 정도는 괜찮아요.' : '이건 버거워요.'} ${location.href.split('#')[0]}` }), del); m.append(row);
  }

  let t0 = 0, iv = 0, lock = null;
  const reset = () => { clearInterval(iv); t0 = 0; if (go) { go.classList.remove('on'); go.textContent = '들었어요'; clock.textContent = '0초'; } };
  if (go) go.onclick = async () => {
    if (!t0) {
      t0 = Date.now(); go.textContent = '내려놨어요'; go.classList.add('on'); iv = setInterval(() => { clock.textContent = time(Math.floor((Date.now() - t0) / 1000)); }, 200);
      try { lock = await navigator.wakeLock.request('screen'); } catch { /* 화면 꺼짐 방지가 없는 기기에서도 시간은 잰다 */ } return;
    }
    const s = Math.max(1, Math.round((Date.now() - t0) / 1000)); reset(); go.textContent = '다시 들기'; clock.textContent = time(s); try { lock && lock.release(); } catch { /* 이미 풀림 */ }
    const m = $('#mine'), row = el('div', null, { class: 'row' }); m.hidden = false;
    for (const [ok, t] of [[true, '괜찮아요'], [false, '버거워요']]) { const b = el('button', t, { type: 'button' }); b.onclick = () => { set(cat, [...lifts(), { n: now.n, kg: now.kg, s, ok }].slice(-20)); show(); }; row.append(b); }
    m.replaceChildren(el('h2', `${time(s)}. 매일 이만큼 들 수 있겠어요?`), row); m.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  };

  // 저울 눈금 (lib/render.js의 ruler와 같은 그림)
  const ruler = (kg, top = kg) => { const m = Math.max(kg, top), max = m <= 2 ? Math.ceil(m * 5 + .5) / 5 + .2 : Math.ceil(m * 1.2), step = m <= 2 ? .1 : m <= 12 ? .5 : 1, big = m <= 2 ? .5 : m <= 12 ? 1 : 5, W = 340, x = v => (v / max * W).toFixed(1); let t = '';
    for (let v = 0; v <= max + 1e-9; v += step) { const b = Math.abs(v / big - Math.round(v / big)) < 1e-6; t += `<path d="M${x(v)} 0v${b ? 12 : 6}"/>` + (b ? `<text x="${x(v)}" y="27">${+v.toFixed(1)}</text>` : ''); }
    return `<svg class="ruler" viewBox="-10 -13 ${W + 20} 44" role="img" aria-label="${fmt(kg)}">${t}<path class="hand" d="M${x(kg)} 0l-7 -12h14z"/></svg>`; };
  const LABEL = { 2000: '2L 생수', 1000: '1L 우유', 500: '500mL 생수', 200: '200mL 우유' };
  function draw() {
    const rack = $('#rack'), same = $('#same'); if (!rack) return; const ru = $('#ruler'); if (ru) ru.innerHTML = ruler(now.kg, Math.max(0, ...$$('.pick button').map(b => +b.dataset.w)));
    const have = $$('.have input:checked').map(x => +x.value).sort((a, b) => b - a); if (!have.length) { same.textContent = '집에 있는 병을 하나 이상 골라 주세요.'; rack.replaceChildren(); return; }
    const last = have[have.length - 1]; let left = Math.max(last, Math.round(now.kg * 1000 / last) * last), ml = left, h = ''; const t = [];
    for (const v of have) { const n = Math.floor(left / v); left -= n * v; if (!n) continue; const H = Math.round(92 * Math.cbrt(v / 2000)); h += `<svg width="${Math.round(H * .36)}" height="${H}" viewBox="0 0 36 100" aria-hidden="true"><path d="M13 2h10v9c0 6 9 9 9 20v61c0 4-2 6-6 6H10c-4 0-6-2-6-6V31c0-11 9-14 9-20z" class="b"/><path d="M4 40h28v52c0 4-2 6-6 6H10c-4 0-6-2-6-6z" class="w"/></svg>`.repeat(Math.min(n, 30)); t.push(`${LABEL[v]} <b>${n}</b>병`); }
    const d = now.kg - (ml - left) / 1000; rack.innerHTML = `<div class="rack">${h}</div>`;
    same.innerHTML = t.join(' + ') + (Math.abs(d) >= .095 ? ` <small>(실제는 ${fmt(Math.abs(d))} 더 ${d > 0 ? '무겁습니다' : '가볍습니다'})</small>` : '');
  }
  $$('.have input').forEach(x => x.onchange = draw);
  back(); keepLabel(); showCands(); mark();
})();
