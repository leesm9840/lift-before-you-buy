# 공유 그림(1200x630)을 쪽마다 하나씩 만든다. 사용: python3 scripts/og.py
import json,os,html
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(__file__),'..'); s=json.load(open(R+'/data/snapshot.json')); N={'stroller':'유모차','vacuum':'무선청소기','laptop':'노트북','luggage':'캐리어','projector':'빔프로젝터','ride':'전기자전거·킥보드'}
k=lambda v:f'{round(v*1000)}g' if v<1 else f'{round(v,2):g}kg'
J=[('home','AI는 “가볍다”고 합니다','들어 보고 사세요',6),('how',f'“가볍다”는 답변 {s["light"]}편 중','무게 없음 '+str(s["blank"])+'편',0)]
for c,n in N.items():
    if any(i['cat']==c for i in s['items']): J.append(('c/'+c,'사기 전에 생수병으로',n+' 들어 보기',4))
for i in s['items']: J.append(('p/'+i['id'],i['name'],k(i['kg']) if i['lo']==i['kg'] else k(i['lo'])+' 또는 '+k(i['kg']),i['kg']))
B='<svg width="58" height="162" viewBox="0 0 36 100"><path d="M13 2h10v9c0 6 9 9 9 20v61c0 4-2 6-6 6H10c-4 0-6-2-6-6V31c0-11 9-14 9-20z" fill="#fff" stroke="#16202a" stroke-width="3"/><path d="M5 40h26v52c0 3-2 5-5 5H10c-3 0-5-2-5-5z" fill="#6fb7e2"/></svg>'
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1200,'height':630})
    for path,a,t,kg in J:
        n=min(14,max(0,round(kg/2)))
        g.set_content(f'<body style="margin:0;width:1200px;height:630px;box-sizing:border-box;padding:64px 72px;font-family:Pretendard,\'Noto Sans KR\',\'Noto Sans CJK KR\',sans-serif;color:#16202a;background:#fff;display:flex;flex-direction:column"><div style="font-size:42px;font-weight:600;white-space:nowrap;overflow:hidden">{html.escape(a)}</div><div style="font-size:112px;font-weight:800;letter-spacing:-4px;line-height:1.2;white-space:nowrap">{html.escape(t)}</div><div style="margin-top:auto;display:flex;gap:14px;border-bottom:6px solid #16202a;height:162px">{B*n}</div><div style="font-size:28px;margin-top:22px;display:flex;justify-content:space-between"><b>들어 보고 사세요</b><span>출처: GenRank.com</span></div></body>')
        f=f'{R}/public/og/{path}.png'; os.makedirs(os.path.dirname(f),exist_ok=True); g.screenshot(path=f)
    b.close(); print(len(J))
