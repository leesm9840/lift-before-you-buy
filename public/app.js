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
    const s = $('.scene', box); if (s) s.textContent = '직접 넣은 무게입니다.'; const mk = $('.maker', box); if (mk) mk.remove(); const pk = $('.pick', box); if (pk) pk.remove(); const fa = $('.fact', box); if (fa) fa.remove(); const ci = $('.cite', box); if (ci) ci.remove(); // 다른 제품의 출처가 남지 않게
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
    const rule = (at, text) => { if (!at) return; at.before(el('li', text, { class: 'cut' })); const d = at.closest('details'); if (d) d.open = true; }; // 한계선이 접힌 목록 안에 숨지 않게 연다
    if (L.ok) rule(cut, `여기까지 들어 봤습니다 (${fmt(L.ok)})`);
    if (L.no < Infinity && L.no > L.ok) rule([...$$('.scale li:not(.cut)')].find(li => +li.dataset.kg >= L.no), `여기부터 버거웠습니다 (${fmt(L.no)})`);
  }
  // 바늘이 그린 줄: 0.25초마다 잰 흔들림을 가운데 줄 위아래로 그린다. 세로 끝은 그 기록의 가장 큰 흔들림이다.
  const line = tr => { const n = Math.max(tr.length, 40), top = Math.max(.4, ...tr), W = 340; return `<svg class="trace" viewBox="0 0 ${W} 56" preserveAspectRatio="none" role="img" aria-label="들고 있는 동안의 흔들림"><line x1="0" x2="${W}" y1="28" y2="28"/><path d="${tr.map((v, i) => `${i ? 'L' : 'M'}${(i / (n - 1) * W).toFixed(1)} ${(28 + (i % 2 ? 1 : -1) * Math.min(1, v / top) * 26).toFixed(1)}`).join('')}"/></svg>`; };
  // 두 사람이 같은 무게를 들었으면 나란히 놓고 한 줄로 결론을 낸다
  function pairOut(l) {
    const w = get('with:' + cat, null); if (!w || Math.abs(w.kg - l.kg) > .001) return null;
    const d = el('div', null, { class: 'pairs' }), top = Math.max(w.s, l.s);
    for (const [who, x] of [['나', l], ['같이 고르는 사람', w]]) { const p = el('p', null, { class: x.ok ? '' : 'no' }), i = el('i'); i.style.width = Math.max(2, x.s / top * 100) + '%'; p.append(el('span', who), el('b', `${time(x.s)}, ${x.ok ? '괜찮음' : '버거움'}`), i); d.append(p); }
    d.append(el('p', l.ok && w.ok ? `${fmt(l.kg)}은 둘 다 괜찮다고 했습니다.` : !l.ok && !w.ok ? `${fmt(l.kg)}은 둘 다 버겁다고 했습니다. 더 가벼운 것을 보세요.` : `${fmt(l.kg)}은 한 사람에게 버겁습니다. 자주 드는 사람 쪽에 맞추세요.`, { class: 'verdict' })); return d;
  }
  function show() {
    const r = lifts(), m = $('#mine'); mark(); showCands(); if (!r.length) return;
    const l = r[r.length - 1], L = limitOf(r), can = D.items.filter(i => i.kg <= L.ok).length; needle(L.ok || l.kg, L.ok ? '내가 괜찮다고 한 무게입니다.' : '버겁다고 한 무게입니다.');
    const next = L.ok ? D.items.find(i => i.kg >= L.ok + .3 && i.kg < L.no && i.kg <= Math.max(L.ok * 1.4, L.ok + .6) && i.kg <= 12) : D.items.filter(i => i.kg < L.no * .85).pop();
    m.hidden = false; m.replaceChildren(el('h2', `${fmt(l.kg)}, ${time(l.s)} 들었습니다.`));
    if (l.tr) { const d = el('div'); d.innerHTML = line(l.tr); m.append(d); const g = Sense.drift(l.tr); m.append(el('p', g ? `폰이 그린 흔들림입니다. 마지막 5초는 처음 5초${g > 1.25 || g < .8 ? `의 ${g.toFixed(1)}배였습니다.` : '와 비슷했습니다.'}` : '폰이 그린 흔들림입니다. 12초 넘게 들면 처음과 끝을 견줘 드립니다.', { class: 'sub' })); }
    m.append(el('p', l.ok ? `이 무게는 괜찮다고 하셨습니다. 여기 나온 ${D.cat} ${D.items.length}개 중 ${can}개가 이만큼이거나 더 가볍습니다.` : `이 무게는 버겁다고 하셨습니다.${can ? '' : ' 더 가벼운 것으로 한 번 더 들어 보세요.'}`));
    const both = pairOut(l); if (both) m.append(both);
    // 바로 할 일 하나: 괜찮았으면 살 후보에 담고(이미 담았으면 후보를 견주고), 버거웠으면 더 가벼운 것을 든다
    const to = next && next.id !== now.id ? next : null, mineNow = l.n === now.n && l.kg === now.kg;
    if (l.ok && mineNow && !isKept()) { const b = el('button', `${fmt(l.kg)}, 살 후보에 담기`, { type: 'button', class: 'main do' }); b.onclick = () => { keep.click(); show(); $('#cands').scrollIntoView({ block: 'center' }); }; m.append(b); }
    else if (l.ok && cands().length > 1) m.append(el('a', `살 후보 ${cands().length}개 견주기`, { href: '#cands', class: 'main do' }));
    else if (to) m.append(el('a', `${to.n} ${fmt(to.kg)} 들어 보기`, { href: to.u + '#try', class: 'main do' }));
    if (to && !(m.lastChild.href || '').includes(to.u)) { const p = el('p'); p.append(el('a', `${l.ok ? '더 무거운' : '더 가벼운'} ${to.n} ${fmt(to.kg)}도 들어 보기`, { href: to.u + '#try' })); m.append(p); }
    const row = el('div', null, { class: 'row' }), del = el('button', '기록 지우기', { type: 'button' }), out = el('button', navigator.share ? '같이 고르는 사람에게 보내기' : '결과 링크 복사', { type: 'button' });
    del.onclick = () => { set(cat, []); location.reload(); }; out.onclick = () => send(l, out); row.append(out, del); m.append(row);
  }
  // 결과를 그림 한 장으로: 병, 무게, 시간, 바늘이 그린 줄. 같이 고르는 사람에게 보낸다.
  async function send(l, btn) {
    const text = `${l.n} ${fmt(l.kg)}, 생수병으로 ${time(l.s)} 들어 봤어요. ${l.ok ? '이 정도는 괜찮아요.' : '이건 버거워요.'} 같은 무게로 들어 보세요. ${location.href.split('#')[0]}#with=${l.kg},${l.s},${l.ok ? 1 : 0}`;
    const c = el('canvas', null, { width: 1080, height: 1080 }), g = c.getContext('2d'), F = getComputedStyle(document.body).fontFamily, w = (s, size, y, weight = 700, color = '#16202a') => { g.fillStyle = color; g.font = `${weight} ${size}px ${F}`; while (g.measureText(s).width > 920 && size > 24) g.font = `${weight} ${size -= 2}px ${F}`; g.fillText(s, 80, y); };
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1080, 1080); w('들어 보고 사세요', 34, 110, 800); w(l.n, 50, 220, 600); w(fmt(l.kg), 190, 400, 800);
    const b = new Path2D('M13 2h10v9c0 6 9 9 9 20v61c0 4-2 6-6 6H10c-4 0-6-2-6-6V31c0-11 9-14 9-20z'), q = new Path2D('M4 40h28v52c0 4-2 6-6 6H10c-4 0-6-2-6-6z'), n = Math.max(1, Math.round(l.kg / 2)), k = Math.min(1.5, 24 / n);
    for (let i = 0; i < Math.min(n, 24); i++) { g.save(); g.translate(76 + i * 42 * k, 610 - 98 * k); g.scale(k, k); g.fillStyle = '#6fb6df'; g.fill(q); g.strokeStyle = '#16202a'; g.lineWidth = 3; g.stroke(b); g.restore(); }
    g.fillStyle = '#16202a'; g.fillRect(80, 610, 920, 5);
    if (l.tr) { const top = Math.max(.4, ...l.tr); g.strokeStyle = '#c8321f'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); l.tr.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](80 + i / Math.max(1, l.tr.length - 1) * 920, 715 + (i % 2 ? 1 : -1) * v / top * 70)); g.stroke(); }
    w(`${time(l.s)} 들었습니다`, 72, 880, 800); w(l.ok ? '매일 이 정도는 들 수 있겠어요.' : '매일 들기에는 버거워요.', 38, 945, 500); w('2L 생수병 개수로 그렸습니다. 출처: GenRank.com', 26, 1020, 400, '#5a6570');
    const file = await new Promise(r => c.toBlob(x => r(x && new File([x], 'lift.png', { type: 'image/png' })), 'image/png'));
    try { if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; } if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); btn.textContent = '링크를 복사했습니다'; return; } catch { /* 복사가 막히면 그림으로 저장한다 */ }
    if (file) { const a = el('a', null, { href: URL.createObjectURL(file), download: 'lift.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); btn.textContent = '그림을 저장했습니다'; }
  }

  /* ---------- 시간 재기: 폰이 스스로 재거나(sense.js), 손으로 누르거나 ---------- */
  const auto = $('#sense'), live = $('#live'), strip = $('#trace'), hint = live ? live.textContent : '';
  const phone = 'DeviceMotionEvent' in window && matchMedia('(pointer: coarse)').matches; // 컴퓨터에는 움직임 센서가 없다
  let t0 = 0, iv = 0, lock = null, S = null, onMove = null, lastMove = 0, watch = 0, play = 0, shown = 0;
  const labels = () => { if (!go) return; const big = phone ? auto : go, small = phone ? go : auto; big.className = 'main'; small.className = 'copy'; auto.textContent = phone ? '폰 넣고 시작' : '폰이 세는 모습 보기'; go.textContent = phone ? '직접 누르기' : '들었어요'; if (!phone && go.parentNode.classList.contains('second')) { const a = $('.timer', box), b = $('.second', box); a.append(go); b.prepend(auto); } };
  const awake = async on => { try { if (on) lock = await navigator.wakeLock.request('screen'); else if (lock) { lock.release(); lock = null; } } catch { /* 화면 꺼짐 방지가 없는 기기에서도 시간은 잰다 */ } };
  const tell = (text, speak = text) => { live.textContent = text; say(speak); };
  // 화면을 볼 수 없으니 소리로 알린다. 말하는 동안에는 폰이 제 소리에 떨리므로 판정을 쉰다.
  function say(text) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; speechSynthesis.speak(u); if (S && !play) S.hush(performance.now() + 500 + text.length * 170); } catch { /* 소리를 못 내는 브라우저에서는 글로만 알린다 */ } }
  // 물이 든 병이 화면에 닿으면 손가락으로 알아듣는다. 재는 동안에는 덮개를 씌워 누르기와 밀기를 막고, 아래 띠를 두 번 두드려야만 멈춘다.
  let guard = null;
  function lockScreen() {
    guard = el('div', null, { class: 'guard' }); const bar = el('button', '화면을 잠갔습니다. 멈추려면 여기를 두 번 톡톡', { type: 'button' }); let last = -1e9;
    bar.onclick = () => { const t = performance.now(); if (t - last < 500) { if (S && t0) S.stop(t); else reset(); } last = t; };
    guard.append(bar); document.body.append(guard);
  }
  const fit = () => { if (guard) scrollBy(0, Math.max(0, clock.parentElement.getBoundingClientRect().bottom + 84 - innerHeight)); }; // 초가 띠에 가리지 않게 한다
  function off() { if (guard) { guard.remove(); guard = null; } clearInterval(iv); clearInterval(play); clearTimeout(watch); if (onMove) removeEventListener('devicemotion', onMove); onMove = null; S = null; play = 0; t0 = 0; awake(false); const h = $('#ruler .hand'), r = $('#rack'); if (h) h.style.transform = ''; if (r) r.classList.remove('air'); }
  const reset = () => { off(); if (!go) return; labels(); go.classList.remove('on'); clock.textContent = '0초'; live.textContent = hint; strip.hidden = true; };
  const ticking = from => { t0 = from; iv = setInterval(() => { clock.textContent = time(Math.floor((performance.now() - t0) / 1000)); }, 200); };
  function ask(s, tr, note) { // 몇 초였는지 보여 주고, 매일 들 수 있는지 묻는다
    reset(); clock.textContent = time(s); if (phone) auto.textContent = '다시 들기'; else go.textContent = '다시 들기';
    const m = $('#mine'), row = el('div', null, { class: 'row' }); m.hidden = false;
    for (const [ok, t] of [[true, '괜찮아요'], [false, '버거워요']]) { const b = el('button', t, { type: 'button' }); b.onclick = () => { set(cat, [...lifts(), { n: now.n, kg: now.kg, s, ok, ...(tr && tr.length > 3 ? { tr: tr.slice(0, 480) } : {}) }].slice(-20)); show(); }; row.append(b); }
    m.replaceChildren(el('h2', `${time(s)}. 매일 이만큼 들 수 있겠어요?`)); if (tr && tr.length > 3) { const d = el('div'); d.innerHTML = line(tr); m.append(d); } if (note) m.append(el('p', note, { class: 'sub' })); m.append(row);
    m.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  }
  function begin(demo) {
    reset(); shown = 0; const tr = []; const big = phone ? auto : go;
    S = Sense.createSense((what, x) => {
      if (what === 'sway') { const h = $('#ruler .hand'); if (h) h.style.transform = `translateX(${Math.max(-16, Math.min(16, x.d * 7)).toFixed(1)}px)`; $('#rack').style.setProperty('--tilt', Math.max(-9, Math.min(9, x.d * 4)).toFixed(1) + 'deg'); if (x.t > 0 && x.t / 250 > tr.length) { tr.push(x.v); strip.hidden = false; strip.innerHTML = line(tr); if (tr.length === 1) fit(); } const s = Math.floor(x.t / 10000); if (t0 && s > shown) { shown = s; say(`${s * 10}초`); } }
      if (what === 'ready') tell(x.nudge ? '아직 바닥에 있습니다. 준비되면 드세요.' : '준비됐습니다. 이제 드세요.');
      if (what === 'restless') tell('폰이 아직 움직입니다. 바닥에 가만히 두세요.');
      if (what === 'up' && !x.again) { ticking(performance.now() - 2200); big.textContent = demo ? '들고 있는 중' : '내려놓으면 멈춤'; $('#rack').classList.add('air'); tell('들었습니다. 내려놓으면 멈춥니다.', '들었습니다.'); }
      if (what === 'ask') tell('내려놓으셨나요? 들고 있으면 살짝 흔들어 주세요.');
      if (what === 'done') { const s = Math.max(1, Math.round(x.ms / 1000)), was = demo; say(`내려놓으셨습니다. ${s}초.`); if (was) { off(); labels(); big.classList.remove('on'); clock.textContent = time(s); live.textContent = `재생이 끝났습니다. 폰이 센 시간은 ${time(s)}입니다. 휴대폰으로 열면 내 팔로 해 볼 수 있습니다.`; strip.innerHTML = line(x.trace); strip.hidden = false; } else ask(s, x.trace, x.gap ? '화면이 꺼지거나 가려져 여기까지만 쟀습니다.' : ''); }
    });
  }
  async function withPhone() {
    if (S) { reset(); return; }
    try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch { /* 소리 없는 브라우저 */ } // 아이폰은 누른 그 순간에 시작한 소리만 허락한다
    try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') throw new Error('거절'); } catch { live.textContent = '움직임 센서가 막혀 있습니다. 창을 닫았다가 다시 열어 ‘허용’을 누르거나, ‘직접 누르기’로 재 주세요.'; return; }
    begin(false); auto.textContent = '듣는 중'; lockScreen(); fit(); awake(true); tell('소리를 켜고, 폰을 병과 함께 장바구니에 넣어 바닥에 두세요.', '폰을 병과 함께 장바구니에 넣고 바닥에 두세요.'); lastMove = 0;
    onMove = e => { const a = e.accelerationIncludingGravity, t = performance.now(); if (!S || !a || a.x === null) return; if (lastMove && t - lastMove > 2500 && t0) { S.stop(lastMove); return; } lastMove = t; S.feed(t, a.x, a.y, a.z); };
    addEventListener('devicemotion', onMove);
    watch = setTimeout(() => { if (!lastMove) { reset(); live.textContent = '이 브라우저는 폰의 움직임을 알려 주지 않습니다. ‘직접 누르기’로 재 주세요.'; } }, 2500);
  }
  // 센서가 없는 컴퓨터에서는 실제 사람의 손목 기록(HHAR)을 같은 규칙에 넣어 어떻게 세는지 보여 준다
  async function replay() {
    if (S) { reset(); return; }
    let j; try { const r = await fetch('/motion.json'); if (!r.ok) throw new Error(r.status); j = await r.json(); } catch { live.textContent = '기록을 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; return; }
    begin(true); auto.textContent = '그만 보기'; live.textContent = '공개된 손목 움직임 기록을 재생합니다. 무게를 든 기록은 아닙니다.';
    const from = performance.now(); let i = 0; play = setInterval(() => { const t = performance.now(); while (S && i < j.x.length && from + i * j.ms <= t) { S.feed(from + i * j.ms, ...j.x[i]); i++; } if (i >= j.x.length && S) reset(); }, 40);
  }
  if (auto) auto.onclick = () => phone ? withPhone() : replay();
  if (go) go.onclick = () => {
    if (S) { if (t0) S.stop(performance.now()); return; }
    if (!t0) { reset(); ticking(performance.now()); $('#rack').classList.add('air'); go.className = 'main on'; go.textContent = '내려놨어요'; if (phone) auto.className = 'copy'; awake(true); return; }
    ask(Math.max(1, Math.round((performance.now() - t0) / 1000)));
  };
  labels();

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
  /* ---------- 저울 하나에 올린 점들: 바늘을 옮기면 그 안에 드는 개수가 바뀐다 ---------- */
  const upto = $('#upto'), dots = $$('#map circle').map(d => [d, +d.dataset.kg]);
  function needle(kg, why) {
    if (!upto) return; if (kg != null) upto.value = Math.min(+upto.max, kg); const v = +upto.value, lit = dots.filter(d => d[0].classList.contains('lit')), n = l => l.filter(d => d[1] <= v + 1e-9).length;
    dots.forEach(([d, k]) => d.classList.toggle('off', k > v + 1e-9)); $('#cursor').setAttribute('transform', `translate(${(v / upto.max * 340).toFixed(1)} 0)`);
    $('#uptokg').textContent = fmt(v || 0); upto.setAttribute('aria-valuetext', fmt(v || 0)); $('#uptosay').innerHTML = `${why ? why + ' ' : ''}${D.cat} ${dots.length}개 중 <b>${n(dots)}개</b>가 이 안에 듭니다. “가볍다”던 ${lit.length}개 중에서는 <b>${n(lit)}개</b>입니다.`;
    const g = $('#uptogo'); if (g) { g.disabled = v < .1 || v > 20; g.textContent = `${fmt(v || 0)} 들어 보기`; }
  }
  if (upto) { upto.oninput = () => needle(); const g = $('#uptogo'); if (g) g.onclick = () => custom(`${D.cat}, 내가 고른 무게`, +upto.value); }

  /* ---------- 같이 고르는 사람: 받은 링크의 무게와 시간을 보여 주고, 내가 든 뒤에 둘을 견준다 ---------- */
  function pairIn() {
    const m = /^#with=(\d{1,2}(?:\.\d{1,3})?),(\d{1,4}),([01])$/.exec(location.hash); if (!m || !go) return;
    const w = { kg: +m[1], s: +m[2], ok: m[3] === '1' }; if (!(w.kg >= .1 && w.kg <= 20) || !w.s) return;
    history.replaceState(null, '', location.pathname); set('with:' + cat, w);
    const sw = $$('.pick button').find(b => +b.dataset.w === w.kg); if (sw) sw.click(); else if (Math.abs(w.kg - now.kg) > .001) custom(`${D.cat}, 같이 고르는 무게`, w.kg);
    const s = $('#pair'); s.hidden = false; s.replaceChildren(el('h2', `같이 고르는 사람은 ${fmt(w.kg)}을 ${time(w.s)} 들었습니다`), el('p', `${w.ok ? '매일 들 수 있겠다고' : '매일 들기에는 버겁다고'} 했습니다. 이제 같은 무게로 들어 보세요. 끝나면 두 사람 것을 견줘 드립니다.`)); scrollTo(0, 0);
  }
  pairIn(); back(); keepLabel(); showCands(); mark(); { const L = limitOf(lifts()); needle(L.ok || null, L.ok ? '내가 괜찮다고 한 무게입니다.' : ''); }
})();
