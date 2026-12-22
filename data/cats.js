'use strict';
// 들어 볼 물건의 종류. q = GenRank 질문 주소에서 찾을 말, min·max = 받아들일 무게(kg), sec = 처음 보여 줄 목표 시간
module.exports = [
  { key: 'stroller', name: '유모차', q: /stroller/, not: /car-seats/, min: 3, max: 16, sec: 30, scene: '한 손엔 아이, 다른 손엔 접은 유모차. 버스가 왔습니다.', act: '한 손으로 들고 서 계세요.' },
  { key: 'vacuum', name: '무선청소기', q: /vacuum/, min: 0.5, max: 6, sec: 60, scene: '거실을 다 밀고 커튼 위까지 올립니다.', act: '한 손으로 들고 앞뒤로 천천히 미세요.' },
  { key: 'laptop', name: '노트북', q: /laptop|electronics-computers/, min: 0.7, max: 4, sec: 120, scene: '강의실에서 강의실로, 한쪽 어깨에 멥니다.', act: '가방에 넣어 한쪽 어깨에 메고 걸으세요.' },
  { key: 'luggage', name: '캐리어', q: /luggage|suitcase/, min: 1.5, max: 7, sec: 20, scene: '지하철 출구, 에스컬레이터가 없습니다. 이건 빈 가방 무게입니다.', act: '한 손으로 들고 계단을 오르세요.' },
  { key: 'projector', name: '휴대용 빔프로젝터', q: /projector/, min: 0.2, max: 6, sec: 60, scene: '캠핑 짐 위에 하나 더 얹습니다.', act: '다른 짐과 함께 들어 보세요.' },
  { key: 'ride', name: '전기자전거·킥보드', q: /micromob|e-bikes/, min: 8, max: 45, sec: 0, scene: '엘리베이터가 멈춘 날의 3층.', act: '집에서 흉내 내지 마세요. 매장에서 둘이 들어 보세요.' },
];
