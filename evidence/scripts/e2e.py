import sys, json, subprocess, time, os
from playwright.sync_api import sync_playwright
mode, port, out = sys.argv[1], sys.argv[2], sys.argv[3]
cases = json.loads(sys.argv[4])  # [[name,start,end,blocked,width]]
res = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, s, e, blocked, w in cases:
        pg = b.new_page(viewport={'width': w, 'height': 900})
        pg.goto(f'http://localhost:{port}/'); pg.wait_for_selector('#result strong')
        pg.fill('#start', s); pg.fill('#end', e)
        if blocked: pg.check('#blocked')
        pg.click('button[type=submit]'); pg.wait_for_timeout(150)
        status_before = pg.inner_text('#result')
        t0 = time.time()
        pg.click('#explain-btn'); pg.wait_for_selector('#explain-panel:not([hidden])', timeout=15000)
        ms = int((time.time() - t0) * 1000)
        status_after = pg.inner_text('#result')
        r = dict(case=name, mode=mode, width=w, status=status_before.split('\n')[0],
                 status_unchanged=status_before == status_after,
                 label=pg.inner_text('#explain-label'), text=pg.inner_text('#explain-text'), latency_ms=ms)
        res.append(r)
        pg.screenshot(path=f'{out}/{name}.png', full_page=True); pg.close()
    b.close()
print(json.dumps(res, ensure_ascii=False))
