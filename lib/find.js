'use strict';
// 화면에 쓰는 사실을 자료에서 계산한다. 숫자를 손으로 적지 않는다.
const pct = ([all, blank]) => Math.round(blank / all * 100);
// 질문에 "가벼운"이 있는 답변과 없는 답변을 같은 물건 안에서 견준다
const asked = snap => snap.cats.filter(c => c.asked && c.asked[0] >= 30 && c.unasked[0] >= 30).map(c => ({ key: c.key, with: pct(c.asked), without: pct(c.unasked), nWith: c.asked, nWithout: c.unasked }));
// AI가 "가볍다"고 적은 것 가운데 가장 무거운 것
const heaviest = (snap, key) => snap.items.filter(i => i.cat === key && i.called).sort((a, b) => b.called.kg - a.called.kg)[0];
// 이번 측정 주에 무게가 처음 적힌 제품
const fresh = (snap, key) => snap.items.filter(i => i.first === snap.week && (!key || i.cat === key));
module.exports = { asked, heaviest, fresh, pct };
