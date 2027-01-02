"""Plays every Learn to play lesson from start to finish on a phone-sized screen."""
import functools, http.server, os, re, sys, threading
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(__file__), '..')
shots = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}/'
problems = []
size = (1280, 900) if len(sys.argv) > 2 else (390, 844)

with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={'width': size[0], 'height': size[1]}, reduced_motion='reduce')
    page.set_default_timeout(5000)
    page.on('pageerror', lambda e: problems.append(str(e)))
    page.on('response', lambda r: r.status >= 400 and problems.append(f'{r.status} {r.url}'))
    n = [0]
    def snap():
        n[0] += 1
        if page.evaluate('document.documentElement.scrollWidth - innerWidth') > 1: problems.append(f'sideways scroll at {page.url} step {n[0]}')
        if shots: page.screenshot(path=f'{shots}/{n[0]:02d}.png', full_page=True)
    def hex(*ks):
        for k in ks: page.locator(f'[data-hex="{k}"]').dispatch_event('click')
    def nxt():
        snap(); page.locator('#l-next button').click()
    def pick(text): page.get_by_role('button', name=re.compile('^' + text)).first.click()
    def click(sel): page.locator(sel).first.click()
    def no():
        if page.locator('#l-msg.no').count() != 1: problems.append(f'wrong answer not flagged at {page.url}')

    page.goto(base + '#/learn'); snap(); page.locator('.l-hero .btn').click()
    # 1 goal
    nxt(); hex('3,8'); no(); hex('1,4', '5,5'); nxt(); hex('4,3'); no(); hex('4,7'); nxt(); pick('Chase'); no(); pick('Take star'); nxt()
    # back and forward, within a lesson and across lessons
    def title(): return page.locator('.l-brief h1').inner_text().lower()
    def back(): page.locator('#l-back').click(); page.wait_for_timeout(100)
    def fwd():
        if page.locator('#l-next button').inner_text().lower() not in ('forward', 'continue'): problems.append(f'no Forward button at {page.url}')
        page.locator('#l-next button').click(); page.wait_for_timeout(100)
    back()
    if title() != 'how you win' or page.locator('.l-dots i.on').count() != 1 or page.locator('.l-dots i.ok').count() != 3: problems.append('Back did not open the last step of the lesson before')
    for _ in range(3): back()
    if page.locator('#l-back').is_visible(): problems.append('Back shows on the very first step')
    for _ in range(4): fwd()
    if title() != 'read a unit board': problems.append('Forward did not return to the next lesson')
    # 2 board
    for i, s in enumerate(['health', 'range', 'cost', 'nofire']):
        if not i: click('[data-s="jeep"]'); no()
        click(f'[data-s="{s}"]'); nxt()
    # 3 deploy
    snap(); hex('2,10', '4,10'); click('[data-t="mortar"]'); hex('5,10'); nxt(); pick('Places all'); nxt()
    # 4 move
    nxt(); hex('4,10'); snap(); hex('4,7'); click('#l-end'); hex('2,10', '2,9', '2,9'); click('#l-again')
    hex('4,10', '4,7'); click('#l-end'); hex('2,10', '1,7'); click('#l-end'); hex('5,10', '5,8'); snap(); click('#l-set'); nxt(); pick('They are lost'); nxt()
    # 5 sight
    hex('5,5'); nxt(); hex('4,7'); nxt(); hex('1,5'); nxt(); pick('Yes'); nxt()
    # 6 dice
    for d, t in [('ai', 'gren'), ('ai', 'pz4'), ('ap', 'pz4'), ('ap', 'gren'), ('he', 'kubel')]:
        click(f'[data-die="{d}"]'); click(f'[data-at="{t}"]'); click('#l-fire'); page.wait_for_function("document.querySelector('#l-out').textContent")
    nxt(); pick('Buy an'); nxt()
    # 7 fight
    hex('5,5'); no(); hex('4,7', '5,5', '5,8'); snap(); hex('5,5'); nxt(); pick('2 XP'); nxt(); click('#l-do'); nxt(); click('#l-do'); nxt()
    back(); back()
    if page.locator('[data-unit="g"] .hp').inner_html() != '2': problems.append('Back did not restore the Grenadiers')
    click('#l-do'); nxt(); click('#l-do'); nxt(); nxt()
    # 8 pin
    hex('1,5'); no(); hex('2,5'); nxt(); nxt(); pick('Roll defence'); nxt(); pick('Another machine'); nxt()
    # 9 income
    hex('5,5'); no(); hex('4,7', '1,7'); nxt(); click('#l-check'); no()
    for k, c in [('mp', 1), ('mu', 2), ('fu', 1)]:
        for _ in range(c): click(f'[data-k="{k}"][data-d="1"]')
    snap(); click('#l-check'); nxt(); click('#l-do'); nxt()
    # 10 spend
    snap(); click('[data-buy="rifle"]'); hex('3,10'); click('[data-up="mu-ap"]'); snap(); click('#l-pass'); nxt(); hex('3,10'); nxt(); pick('Pay the cost'); nxt()
    # 11 wheels
    snap()
    if page.locator('[data-hex="1,5"]').count(): problems.append('the Jeep can enter a building')
    hex('1,4'); nxt(); pick('Carrying'); nxt()
    # 12 exam
    for a in ['Maneuver, Damage', '3 CP', '3, for', 'You$', 'You get 1 VP, they', 'The side with']: pick(a); nxt()
    snap()
    page.wait_for_timeout(300); snap()
    if 'complete' not in page.locator('h1').inner_text().lower(): problems.append('no graduation page')
    page.goto(base + '#/learn'); page.wait_for_timeout(200)
    if page.locator('.l-list a.ok').count() != 12: problems.append('progress not saved')
srv.shutdown()
print(f'{n[0]} lesson screens checked')
if problems: print('\n'.join(problems[:30])); sys.exit(1)
print('OK')
