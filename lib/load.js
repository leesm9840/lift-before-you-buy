'use strict';
// 제품 무게를 집에 있는 물로 바꾼다. 물 1L = 1kg, 병 무게는 넣지 않는다(빈 2L 페트병은 수십 g).
const BOTTLES = [{ ml: 2000, label: '2L 생수' }, { ml: 1000, label: '1L 우유' }, { ml: 500, label: '500mL 생수' }, { ml: 200, label: '200mL 우유' }];
function toBottles(kg, have = [2000, 500]) {
  const list = BOTTLES.filter(b => have.includes(b.ml)).sort((a, b) => b.ml - a.ml);
  if (!list.length || !(kg > 0)) return { parts: [], ml: 0, diff: kg };
  const target = Math.round(kg * 1000), last = list[list.length - 1].ml;
  let left = Math.max(last, Math.round(target / last) * last); const parts = [];
  for (const b of list) { const n = Math.floor(left / b.ml); if (n) { parts.push({ ...b, n }); left -= n * b.ml; } }
  const ml = parts.reduce((s, p) => s + p.n * p.ml, 0);
  return { parts, ml, diff: (target - ml) / 1000 };
}
module.exports = { toBottles, BOTTLES };
