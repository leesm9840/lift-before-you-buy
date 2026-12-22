(() => {
  const $ = s => document.querySelector(s), box = $('#try'); if (!box) return;
  const kg = +box.dataset.kg, name = box.dataset.name, key = 'lift:' + box.dataset.cat, go = $('#go'), clock = $('#clock');
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return window.__m || []; } };
  const save = v => { window.__m = v; try { localStorage.setItem(key, JSON.stringify(v)); } catch {} };
  const fmt = k => k < 1 ? Math.round(k * 1000) + 'g' : +k.toFixed(2) + 'kg', time = s => s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초';
  document.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; const t = b.dataset.text || $('#' + b.dataset.copy).textContent; try { await navigator.clipboard.writeText(t); b.textContent = '복사했습니다'; } catch { b.textContent = '길게 눌러 복사하세요'; } });
  const limit = r => { const ok = r.filter(x => x.ok).map(x => x.kg), no = r.filter(x => !x.ok).map(x => x.kg); return { ok: ok.length ? Math.max(...ok) : 0, no: no.length ? Math.min(...no) : Infinity }; };
  function show() {
    const r = read(), m = $('#mine'); if (!r.length) return;
    const l = r[r.length - 1], L = limit(r), items = window.D.items, cap = Math.min(L.ok || Infinity, L.no === Infinity ? Infinity : L.no - .001);
    const can = items.filter(i => i.kg <= (L.ok || 0)), up = items.find(i => i.kg >= L.ok + .3 && i.kg < L.no && i.kg <= Math.max(L.ok * 1.4, L.ok + .6) && i.kg <= 12), next = L.ok ? up : items.filter(i => i.kg < L.no * .85).pop();
    m.hidden = false; m.innerHTML = '<h2></h2><p class="r1"></p><p class="r2"></p><div class="row"></div>';
    m.querySelector('h2').textContent = `${fmt(l.kg)}, ${time(l.s)} 들었습니다.`;
    m.querySelector('.r1').textContent = l.ok ? `이 무게는 괜찮다고 하셨습니다. 여기 나온 ${window.D.cat} ${items.length}개 중 ${can.length}개가 이만큼이거나 더 가볍습니다.` : `이 무게는 버겁다고 하셨습니다.${can.length ? '' : ' 더 가벼운 것으로 한 번 더 들어 보세요.'}`;
    if (next && next.id !== box.dataset.id) { const a = document.createElement('a'); a.href = next.u + '#try'; a.textContent = `다음은 ${next.n} ${fmt(next.kg)}`; m.querySelector('.r2').append(a); }
    const row = m.querySelector('.row'), c = document.createElement('button'); c.dataset.copy = 'x'; c.dataset.text = `${l.n} ${fmt(l.kg)}, 생수병으로 ${time(l.s)} 들어 봤어요. ${l.ok ? '이 정도는 괜찮아요.' : '이건 버거워요.'} ${location.href.split('#')[0]}`; c.textContent = '결과 문장 복사'; row.append(c);
    const d = document.createElement('button'); d.textContent = '기록 지우기'; d.onclick = () => { save([]); location.reload(); }; row.append(d);
    document.querySelectorAll('.scale .cut').forEach(x => x.remove());
    let cut = null; document.querySelectorAll('.scale li').forEach(li => { const over = +li.dataset.kg > (L.ok || cap); li.classList.toggle('over', over); if (over && !cut) cut = li; });
    if (cut && L.ok) { const li = document.createElement('li'); li.className = 'cut'; li.textContent = `여기까지 들어 봤습니다 (${fmt(L.ok)})`; cut.before(li); }
  }
  let t0 = 0, iv = 0, lock = null;
  if (go) go.onclick = async () => {
    if (!t0) { t0 = Date.now(); go.textContent = '내려놨어요'; go.classList.add('on'); iv = setInterval(() => { clock.textContent = time(Math.floor((Date.now() - t0) / 1000)); }, 200); try { lock = await navigator.wakeLock.request('screen'); } catch {} return; }
    clearInterval(iv); const s = Math.max(1, Math.round((Date.now() - t0) / 1000)); t0 = 0; go.classList.remove('on'); go.textContent = '다시 들기'; clock.textContent = time(s); try { lock && lock.release(); } catch {}
    const m = $('#mine'); m.hidden = false; m.innerHTML = `<h2>${time(s)}. 매일 이만큼 들 수 있겠어요?</h2><div class="row"><button type="button" data-ok="1">괜찮아요</button><button type="button" data-ok="0">버거워요</button></div>`;
    m.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { save([...read(), { n: name, kg, s, ok: b.dataset.ok === '1' }].slice(-20)); show(); }); m.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  };
  const L2 = { 2000: '2L 생수', 1000: '1L 우유', 500: '500mL 생수', 200: '200mL 우유' };
  const draw = () => { const have = [...document.querySelectorAll('.have input:checked')].map(x => +x.value).sort((a, b) => b - a), same = $('#same'); if (!have.length) { same.textContent = '집에 있는 병을 하나 이상 골라 주세요.'; $('#rack').innerHTML = ''; return; }
    const last = have[have.length - 1]; let left = Math.max(last, Math.round(kg * 1000 / last) * last), ml = left, h = '', t = [];
    for (const v of have) { const n = Math.floor(left / v); left -= n * v; if (!n) continue; const H = Math.round(92 * Math.cbrt(v / 2000)); h += `<svg width="${Math.round(H * .36)}" height="${H}" viewBox="0 0 36 100"><path d="M13 2h10v9c0 6 9 9 9 20v61c0 4-2 6-6 6H10c-4 0-6-2-6-6V31c0-11 9-14 9-20z" class="b"/><path d="M4 40h28v52c0 4-2 6-6 6H10c-4 0-6-2-6-6z" class="w"/></svg>`.repeat(Math.min(n, 30)); t.push(`${L2[v]} <b>${n}</b>병`); }
    ml -= left; const d = kg - ml / 1000; $('#rack').innerHTML = `<div class="rack">${h}</div>`; same.innerHTML = t.join(' + ') + (Math.abs(d) >= .1 ? ` <small>(실제는 ${fmt(Math.abs(d))} 더 ${d > 0 ? '무겁습니다' : '가볍습니다'})</small>` : ''); };
  document.querySelectorAll('.have input').forEach(x => x.onchange = draw);
  show();
})();
