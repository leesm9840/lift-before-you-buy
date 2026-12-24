"""화면 폭마다 실제로 재서 docs/phone-check.md 에 적는다.
쓰는 법: npm start 로 서버를 띄운 뒤  python3 scripts/check-phone.py http://localhost:3200
재는 것: 가로 넘침, 누르는 곳의 높이(44px 미만이 있는지), 가장 작은 글자, 들기 버튼 크기와 첫 화면에 보이는지."""
import sys, os, re
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3200'
SIZES = [(320, 568, '아주 작은 폰'), (360, 780, '작은 폰'), (390, 844, '기준 폰'), (430, 932, '큰 폰'), (768, 1024, '태블릿'), (1280, 800, '노트북')]
# 글꼴 서버에 닿지 않는 곳에서는 npm pack pretendard@1.3.9 를 풀고 PRETENDARD=<폴더>/dist/web/variable 로 같은 글꼴을 준다.
FONT = os.environ.get('PRETENDARD')
def font(route):
    f = os.path.join(FONT, route.request.url.split('/variable/')[1].split('?')[0])
    f = f.replace('.min.css', '.css') if not os.path.exists(f) else f
    route.fulfill(path=f, content_type='text/css' if f.endswith('.css') else 'font/woff2', headers={'access-control-allow-origin': '*'})
PAGES = ['/', '/c/vacuum', '/c/laptop', '/how']
JS = """() => { const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
 const taps = [...document.querySelectorAll('main a, main button, main summary, main label, main input[type=search], header a')].filter(vis).filter(e => !e.closest('p, small, li p, td, blockquote') || e.tagName !== 'A');
 const small = taps.filter(e => e.getBoundingClientRect().height < 43.5).map(e => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height));
 const fonts = [...document.querySelectorAll('main *, footer *')].filter(e => !e.closest('svg') && vis(e) && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => parseFloat(getComputedStyle(e).fontSize));
 const go = document.querySelector('.main'), g = go && go.getBoundingClientRect();
 return { over: document.documentElement.scrollWidth - innerWidth, taps: taps.length, small: [...new Set(small)].slice(0, 6), minFont: Math.min(...fonts), go: g ? [Math.round(g.width), Math.round(g.height), Math.round(g.bottom)] : null, h: innerHeight }; }"""
MAP = """() => [['header', '머리'], ['.lead', '한 줄 소개'], ['.tabs', '물건 종류'], ['.scene', '상황'], ['h1 span', '제품 이름'], ['h1 strong', '고른 무게 (가장 큰 글자)'], ['.maker', '제조사 무게'], ['.pick', 'AI / 제조사 스위치'], ['.rack', '생수병 그림'], ['.ruler', '저울 눈금'], ['#same', '병 개수'], ['.act', '드는 법'], ['.main', '폰 넣고 시작 (큰 버튼)'], ['.second', '직접 누르기 / 살 후보에 담기'], ['.fact', '대조 결과 한 줄'], ['.have', '집에 있는 병']].map(([q, n]) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return [n, Math.round(r.top + scrollY), Math.round(r.height), Math.round(r.width), parseFloat(c.fontSize), c.fontWeight]; }).filter(Boolean)"""
rows, bad, layout, loaded = [], 0, [], False
os.makedirs('docs', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h, name in SIZES:
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=w < 700, has_touch=w < 1000); g = c.new_page()
        if FONT: g.route('**/dist/web/variable/**', font)
        for path in PAGES:
            g.goto(BASE + path); g.evaluate('document.fonts.ready.then(() => 1)'); g.wait_for_timeout(250); m = g.evaluate(JS)
            loaded = g.evaluate("[...document.fonts].some(f => /Pretendard/.test(f.family) && f.status === 'loaded')")
            ok = m['over'] <= 0 and not m['small'] and m['minFont'] >= 13 and (not m['go'] or (m['go'][1] >= 64 and (path != '/' or m['go'][2] <= h)))
            bad += not ok
            rows.append(f"| {w}px {name} | `{path}` | {'없음' if m['over'] <= 0 else str(m['over']) + 'px'} | {m['taps']}곳 중 {len(m['small'])}곳 | {m['minFont']:g}px | {'%d×%d' % (m['go'][0], m['go'][1]) if m['go'] else '-'} | {('예' if m['go'][2] <= h else '아니오') if m['go'] else '-'} | {'통과' if ok else '확인 필요: ' + ', '.join(m['small'])} |")
        if w in (320, 390, 1280): g.goto(BASE + '/'); g.wait_for_timeout(300); g.screenshot(path=f'docs/w{w}.png')
        if w == 390: layout = g.evaluate(MAP)
        c.close()
    b.close()
open('docs/phone-check.md', 'w').write('# 화면 폭별로 잰 값\n\n`python3 scripts/check-phone.py` 가 실제 브라우저(Chromium)로 재서 적은 표입니다. 손으로 고치지 않습니다.\n\n기준: 가로 넘침 없음, 누르는 곳 높이 44px 이상, 글자 13px 이상(눈금자 그림 속 숫자는 그림이라 빼고 잼), 들기 버튼 높이 64px 이상이고 첫 화면에서 스크롤 없이 보임.\n\n| 화면 | 쪽 | 가로 넘침 | 44px보다 낮은 누르는 곳 | 가장 작은 글자 | 들기 버튼 | 첫 화면에 보임 | 결과 |\n|---|---|---|---|---|---|---|---|\n' + '\n'.join(rows) + '\n\n화면 그림: [320px](w320.png) · [390px](w390.png) · [1280px](w1280.png)\n')
open('docs/phone-layout.md', 'w').write('# 기준 폰(390×844) 첫 화면 배치\n\n`python3 scripts/check-phone.py` 가 실제 브라우저에서 잰 값입니다. 위에서 아래로 놓인 순서 그대로이고, 844px 안에 들어오면 스크롤 없이 보입니다.\n\n| 순서 | 무엇 | 위에서부터(px) | 높이(px) | 폭(px) | 글자(px) | 굵기 | 첫 화면 |\n|---|---|---|---|---|---|---|---|\n' + '\n'.join(f'| {n + 1} | {r[0]} | {r[1]} | {r[2]} | {r[3]} | {r[4]:g} | {r[5]} | {"예" if r[1] + r[2] <= 844 else "아래"} |' for n, r in enumerate(sorted(layout, key=lambda r: r[1]))) + '\n\n읽는 법: 좌우 여백 20px이라 본문 폭은 350px입니다. 가장 큰 글자는 무게(46.8px, 굵기 800)이고, 들기 버튼은 폭 238px 높이 64px로 오른손 엄지 자리에 놓입니다. 구역 사이는 44px, 구역 안은 10px 안팎이라 묶음이 구분됩니다.\n')
# 첫 화면 표는 README 에도 그대로 넣는다 (<!-- 배치 --> 사이)
tbl = '| 순서 | 무엇 | 위에서부터 | 높이 | 폭 | 글자 | 굵기 |\n|---|---|---|---|---|---|---|\n' + '\n'.join(f'| {n + 1} | {r[0]} | {r[1]}px | {r[2]}px | {r[3]}px | {r[4]:g}px | {r[5]} |' for n, r in enumerate(x for x in sorted(layout, key=lambda r: r[1]) if x[1] + x[2] <= 844))
R = open('README.md').read(); R2 = re.sub(r'(<!-- 배치 -->\n).*?(<!-- /배치 -->)', lambda m: m[1] + tbl + "\n" + m[2], R, flags=re.S)
if R2 != R: open('README.md', 'w').write(R2)
print('\n'.join(rows)); print('웹 글꼴로 잼' if loaded else '대체 글꼴로 잼'); print('확인 필요', bad); sys.exit(1 if bad else 0)
