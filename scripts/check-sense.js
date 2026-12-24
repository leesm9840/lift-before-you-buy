'use strict';
// 폰이 들림과 내려놓음을 맞히는지, 실제 사람의 움직임 기록을 public/sense.js 에 그대로 넣어 센다.
// 쓰는 법: node scripts/check-sense.js held.json [0.1]   (held.json 은 scripts/hhar-export.py 가 만든다)
// 사람이 지니고 있던 40초는 실제 기록이고, 앞뒤의 가만히 있는 시간·들어 올리기·내려놓기는 계산으로 붙인다.
const cut = v => STEP ? Math.round(v / STEP) * STEP : v;
const { createSense } = require('../public/sense.js'), H = JSON.parse(require('fs').readFileSync(process.argv[2])), STEP = Number(process.argv[3] || 0); // 크롬처럼 값을 이만큼씩 끊어 넣는다(m/s²). 0이면 그대로
const NOISE = { lgwatch_1: .055, gear_1: .042, nexus4_1: .045, s3_1: .036, s3mini_1: .025, samsungold_1: .078 }; // 기기마다 가장 조용할 때의 흔들림(m/s²)
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
function run(h, land) { // land: 바닥에 닿을 때의 충격(m/s²)
  const dt = 1000 / h.hz, N = NOISE[h.p] / Math.sqrt(3), ev = []; let t = 0;
  const S = createSense((s, x) => { if (s !== 'sway') ev.push([s, t, x]); }), push = (v, k = 0) => { S.feed(t, ...v.map(a => cut(a * (1 + k / 9.8) + N * gauss()))); t += dt; };
  const A = h.x[0], B = h.x.at(-1);
  for (let i = 0; i < 4000 / dt; i++) push(A);
  const lift = t; for (let i = 0; i < 700 / dt; i++) push(A, Math.sin(Math.PI * i * dt / 700) * 2.5);
  for (const s of h.x) { S.feed(t, ...s.map(cut)); t += dt; }
  const down = t; for (let i = 0; i < 120 / dt; i++) push(B, land * (1 - i * dt / 120)); for (let i = 0; i < 30000 / dt; i++) push(B);
  const up = ev.some(e => e[0] === 'up'), d = ev.find(e => e[0] === 'done'), end = d ? S.started + d[2].ms : null;
  return { up, early: !!d && end < down - 2500, asked: ev.some(e => e[0] === 'ask' && e[1] < down), off: d ? Math.abs(end - down) : Infinity };
}
const name = { stand: '가만히 서 있음', walk: '걸음', stairsup: '계단 오름' };
for (const [land, how] of [[6, '쿵 내려놓음'], [.8, '살살 내려놓음']]) for (const act of Object.keys(name)) {
  const r = H.filter(h => h.act === act).map(h => run(h, land)); if (!r.length) continue;
  console.log(`| ${name[act]} | ${how} | ${r.length} | ${r.filter(x => x.up).length} | ${r.filter(x => x.early).length} | ${r.filter(x => x.asked).length} | ${r.filter(x => x.off < 1500).length} |`);
}
