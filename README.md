# 들어 보고 사세요

AI가 "가볍다"고 추천한 유모차·청소기·노트북·캐리어를, 사기 전에 **집에 있는 생수병**으로 들어 보는 휴대폰 웹입니다.

1. AI 답변에 적힌 제품 무게를 생수병 몇 개인지로 바꿔 보여 줍니다.
2. 병을 장바구니에 담아 들고, 버튼을 눌러 몇 초 드는지 잽니다.
3. 괜찮았는지 버거웠는지 답하면, 가벼운 순 목록에 내 한계선이 그어집니다. 기록은 이 기기에만 남습니다.

출처: GenRank.com

## 실행
`npm start` → http://localhost:3200 (설치할 패키지 없음, Node 20 이상) · `npm test`

`npm run build` — 모든 쪽을 완성된 HTML로 `dist/`에 내보냅니다. 배포본은 이 파일입니다.

새 측정 주 갱신: `GENRANK_API_KEY=... npm run refresh` — 새 주가 없으면 아무것도 하지 않습니다. 키는 환경 변수로만 읽습니다.

## 쓴 GenRank API v2 경로
- `GET /runs` — 새로 끝난 측정 주 확인
- `GET /questions/results?slugs=` — 답변 원문(response_text), 제품 이름(entities), AI(model_id), 측정 주
- `GET /questions/{slug}/results?week=` — 지난 주 답변

## 무게를 뽑는 규칙 (`lib/extract.js`)
제품 이름과 같은 줄, 또는 바로 다음 줄에 적힌 무게만 씁니다. 최대 하중, 아이 몸무게, 수하물 한도, 차이값("3kg 더 가볍다")은 버립니다. 한 줄에 다른 무게가 둘이면 버립니다. 무게를 손으로 적어 넣은 제품은 없습니다.

## 알아 둘 점
AI가 적은 무게라 제조사 값과 다를 수 있습니다. 목록은 무게 순이며 추천 순위가 아닙니다. 물 1L = 1kg로 계산하고 병 무게는 넣지 않습니다.

## 휴대폰 화면
![휴대폰 화면](docs/phone.png)

390px 폭을 먼저 만들고 넓은 화면은 `public/style.css`의 `@media(min-width:700px)`에서 여백만 넓힙니다.

## 만든 도구
기획·코드·테스트에 Claude(Anthropic)를 썼습니다. 화면 속 무게와 문장은 AI로 새로 만든 것이 아니라 GenRank.com API의 답변 원문에서 규칙으로 뽑은 값입니다.
