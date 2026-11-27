# Practice #12 – browser run of T1–T8 on the code-based page (Playwright, Chromium).
import json, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5173/p12.html'
OUT = 'evidence/p12/screens'
CASES = [  # id, start, duration, blocked, expected title, expected reason, width
  ('T1', '2027-03-01T12:00', '60', False, 'Available', 'OK', 1100),
  ('T2', '2027-03-01T10:30', '60', False, 'Unavailable', 'OVERLAP', 1100),
  ('T3', '2027-03-01T12:00', '60', True, 'Unavailable', 'ROOM_BLOCKED', 1100),
  ('T4', '2027-03-01T12:00', '0', False, 'Check your input', 'INVALID_DURATION', 1100),
  ('T5', '2027-03-01T12:00', '121', False, 'Check your input', 'INVALID_DURATION', 1100),
  ('T6', '2026-11-01T12:00', '60', False, 'Check your input', 'START_IN_PAST', 1100),
  ('T7', '2027-03-01T11:00', '60', False, 'Available', 'OK', 1100),
  ('T2-mobile', '2027-03-01T10:30', '60', False, 'Unavailable', 'OVERLAP', 375),
]
res = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1100, 'height': 1000})
    pg.goto(URL); pg.wait_for_selector('#bookings tbody tr')
    table_before = pg.inner_text('#bookings')
    for cid, s, d, blocked, title, reason, w in CASES:
        pg.set_viewport_size({'width': w, 'height': 1000})
        pg.fill('#start', s); pg.fill('#duration', d)
        pg.set_checked('#blocked', blocked)
        pg.click('button[type=submit]')
        got_title = pg.inner_text('#result strong')
        got_reason = pg.get_attribute('#result', 'data-reason')
        msg = pg.inner_text('#result span:not(.code)')
        ok = got_title == title and got_reason == reason
        res.append(dict(id=cid, input=f'{s} / {d} min / blocked={blocked}', expected=f'{title} ({reason})',
                        observed=f'{got_title} ({got_reason}) – {msg}', passed=ok))
        pg.screenshot(path=f'{OUT}/{cid}.png', full_page=True)
    # T8: the visible bookings table and the in-page integrity check after all runs
    pg.set_viewport_size({'width': 1100, 'height': 1000})
    table_after = pg.inner_text('#bookings')
    integrity = pg.get_attribute('#integrity', 'data-unchanged')
    res.append(dict(id='T8', input='after T1–T7 + T2-mobile', expected='bookings unchanged',
                    observed=f'table identical={table_before == table_after}, integrity flag={integrity}',
                    passed=table_before == table_after and integrity == 'true'))
    pg.screenshot(path=f'{OUT}/T8.png', full_page=True)
    # DAST probe: script-like text forced into the start field must not become markup
    pg.evaluate("""() => { const i = document.getElementById('start'); i.type = 'text';
        i.value = '<img src=x onerror="window.__xss=1">'; }""")
    pg.fill('#duration', '60'); pg.set_checked('#blocked', False); pg.click('button[type=submit]')
    pg.wait_for_timeout(300)
    xss = pg.evaluate('() => ({ fired: !!window.__xss, imgs: document.querySelectorAll("#result img, .err img").length })')
    res.append(dict(id='SEC-XSS', input='start = <img onerror=...> (field forced to text)', expected='INVALID_INPUT, no markup, no script',
                    observed=f"{pg.get_attribute('#result', 'data-reason')}, script fired={xss['fired']}, img elements={xss['imgs']}",
                    passed=(not xss['fired']) and xss['imgs'] == 0))
    pg.screenshot(path=f'{OUT}/SEC-xss-probe.png', full_page=True)
    b.close()
print(json.dumps(res, ensure_ascii=False, indent=1))
