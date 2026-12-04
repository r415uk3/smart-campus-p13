# Practice #13 browser check: needs `npx vite --port 5173 --strictPort` running. Usage: python3 evidence/p13/e2e_p13.py <out-dir>
import sys, json
from playwright.sync_api import sync_playwright
out = sys.argv[1]
cases = [('0','2027-03-01T12:00'),('120','2027-03-01T15:00'),('121','2027-03-01T12:00'),('1.5','2027-03-01T12:00'),('-5','2027-03-01T12:00'),('999','2027-03-01T12:00')]
res = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w,h,tag in [(1000,900,''),(390,844,'-mobile')]:
        pg = b.new_page(viewport={'width':w,'height':h})
        pg.goto('http://localhost:5173/p12.html')
        for dur,start in cases:
            pg.fill('#start', start); pg.fill('#duration', dur); pg.click('button[type=submit]')
            pg.wait_for_timeout(150)
            r = dict(duration=dur, viewport=tag or 'desktop', reason=pg.get_attribute('#result','data-reason'),
                     message=pg.inner_text('#result span:nth-of-type(1)'), field_error=pg.inner_text('#duration-err'),
                     integrity=pg.inner_text('#integrity'))
            res.append(r)
            if dur in ('121','0') : pg.screenshot(path=f'{out}/dur-{dur}{tag}.png', full_page=True)
        pg.close()
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
