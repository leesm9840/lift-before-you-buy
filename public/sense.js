/* 폰이 장바구니 안에서 "들렸다"와 "내려놓였다"를 스스로 알아채는 규칙.
 *
 * 쓰는 값은 가속도 세 축뿐이다. 위치, 마이크, 카메라는 쓰지 않고, 값은 이 기기 밖으로 나가지 않는다.
 * 1초 창에서 세 축이 얼마나 흔들렸는지(분산의 합의 제곱근, m/s²)를 "흔들림"이라고 부른다.
 *
 *   settle 바닥에 1.5초 가만히 있으면 그때의 흔들림을 이 폰의 바탕값으로 잡는다. 폰마다 센서 잡음이 다르기 때문이다.
 *          크롬은 지문 추적을 막으려고 값을 0.1씩 끊어 준다. 그러면 놓인 폰도 두 칸 사이를 오가며 떨리는 것처럼 보여, 바탕값을 0.05 밑으로 잡지 않는다.
 *   ready  흔들림이 바탕의 5배를 0.4초 넘기면 들린 후보. 건드리기만 한 것이면 다시 기다린다.
 *   up     들려 있는 동안 0.25초마다 흔들림을 적는다. 이것이 결과에 그려지는 줄이다.
 *          조용해도 폰이 천천히 기울고 있으면 아직 매달려 있는 것이다. 바닥에 놓인 폰은 기울기가 변하지 않는다.
 *   ask    조용하고 기울기도 그대로인데 바닥에 닿은 충격이 없으면 혼자 끝내지 않고 묻는다. 팔이 아주 차분한 사람도 있기 때문이다.
 *   done   충격 뒤 2초 조용하거나, 물은 뒤에도 4.5초 조용하면 끝. 조용해지기 시작한 때까지만 센다.
 *
 * 이 규칙을 실제 사람의 손목 기록으로 시험한 결과는 docs/sense-check.md 에 있다.
 */
(function (root) {
  const WIN = 1000;
  function createSense(on) {
    let state = 'settle', buf = [], base = 0, mean = null, first = null, quiet = null, over = null, t0 = 0, end = 0, jolt = -1e9, asked = 0, busy = 0, seen = [], trace = [], nextTrace = 0, told = false, lean = null, step = true;
    const go = (s, x) => { state = s; over = null; if (s !== 'ask') quiet = null; on(s, x || {}); };
    let avg = [0, 0, 0];
    const sway = () => { // 세 축 분산의 합의 제곱근. 1초 평균(폰이 기운 방향)도 함께 남긴다
      const n = buf.length; let v = 0;
      for (let k = 1; k <= 3; k++) { let m = 0, q = 0; for (const s of buf) m += s[k]; m /= n; avg[k - 1] = m; for (const s of buf) q += (s[k] - m) ** 2; v += q / n; }
      return Math.sqrt(v);
    };
    const tilting = () => Math.hypot(...avg.map((a, i) => a - lean[i])) > Math.max(.03, base * .6);
    function feed(t, x, y, z) {
      if (state === 'done' || ![t, x, y, z].every(Number.isFinite)) return;
      if (first === null) first = t;
      if (step && [x, y, z].some(a => Math.abs(a * 10 - Math.round(a * 10)) > .002)) step = false;
      buf.push([t, x, y, z]); while (buf[0][0] < t - WIN) buf.shift();
      if (!mean) mean = [x, y, z];
      const j = Math.hypot(x - mean[0], y - mean[1], z - mean[2]); mean = [x, y, z].map((a, i) => mean[i] + (a - mean[i]) * .06);
      if (t - buf[0][0] < WIN * .85 || buf.length < 12) return;
      const v = sway();
      if (state === 'up' || state === 'ask') {
        if (j > Math.max(1.5, base * 12)) jolt = t;
        if (t >= nextTrace) { trace.push(+v.toFixed(3)); nextTrace = t + 250; }
      }
      on('sway', { v, base, d: Math.hypot(x, y, z) - Math.hypot(...mean), t: state === 'up' || state === 'ask' ? t - t0 : 0 });
      if (t < busy) { quiet = over = null; seen = []; return; } // 폰이 말하는 동안에는 제 소리에 떨리므로 판정하지 않는다
      if (state === 'settle') {
        if (v < .35) { seen.push(v); quiet ??= t; } else { quiet = null; seen = []; }
        if (quiet !== null && t - quiet >= 1500) { base = Math.min(.2, Math.max(step ? .05 : .01, seen.sort((a, b) => a - b)[seen.length >> 1])); go('ready', { base }); }
        else if (!told && t - first > 20000) { told = true; on('restless', {}); }
      } else if (state === 'ready') {
        if (v > Math.max(base * 5, .3)) { over ??= t; if (t - over >= 400) { t0 = over - 200; trace = []; nextTrace = t; go('check'); } } else over = null;
      } else if (state === 'check') {
        if (v < base * 1.8) { quiet ??= t; if (t - quiet > 600) { t0 = 0; go('ready', { base, nudge: true }); } } else quiet = null;
        if (state === 'check' && t - t0 > 2200) go('up', { t0 });
      } else if (state === 'up') {
        if (v < base * 1.8) {
          if (quiet === null) { quiet = t; lean = [...avg]; } else if (tilting()) { quiet = t; lean = [...avg]; }
          const from = quiet - WIN * .9;
          if (t - quiet >= 2000 && jolt > from - 1200) finish(from, 'landed');
          else if (t - quiet >= 6000) { asked = t; go('ask', {}); }
        } else quiet = null;
      } else if (state === 'ask') {
        if (v > base * 2.5 || tilting()) { over ??= t; if (t - over > 300) go('up', { t0, again: true }); } else { over = null; if (t - asked > 4500) finish(quiet !== null ? Math.min(quiet - WIN * .9, asked - 6000) : asked - 6000, 'quiet'); }
        if (quiet === null && v < base * 1.8) quiet = t;
      }
    }
    function finish(at, how) { end = Math.max(at, t0 + 500); const n = Math.max(1, Math.round((end - t0) / 250)); trace = trace.slice(0, n); go('done', { ms: end - t0, trace, base, how, asked: asked > 0 }); }
    return { feed, hush(until) { busy = Math.max(busy, until); }, stop(t) { if (t0 && state !== 'done') finish(t, 'button'); }, get state() { return state; }, get started() { return t0; } };
  }
  // 처음 5초와 마지막 5초의 흔들림을 견준다. 12초보다 짧으면 견주지 않는다.
  function drift(trace) {
    if (trace.length < 48) return null;
    const mid = l => [...l].sort((a, b) => a - b)[l.length >> 1], a = mid(trace.slice(4, 24)), b = mid(trace.slice(-20));
    return a > 0 ? b / a : null;
  }
  const api = { createSense, drift };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sense = api;
})(typeof self !== 'undefined' ? self : this);
