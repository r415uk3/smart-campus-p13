import json, sys
from playwright.sync_api import sync_playwright
port=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':900})
    pg.goto(f'http://localhost:{port}/'); pg.wait_for_selector('#result strong')
    pg.fill('#start','10:30'); pg.fill('#end','11:30'); pg.click('button[type=submit]')
    pg.click('#explain-btn')                 # request for the UNAVAILABLE decision is in flight (~150 ms)
    pg.fill('#start','11:00'); pg.fill('#end','12:00'); pg.click('button[type=submit]')  # new check: AVAILABLE
    pg.wait_for_timeout(800)
    r=dict(status=pg.inner_text('#result').split('\n')[0], panel_visible=pg.is_visible('#explain-panel'),
           explanation=pg.inner_text('#explain-text'))
    pg.screenshot(path='evidence/screens/H4-race-before-fix.png', full_page=True)
    print(json.dumps(r)); b.close()
