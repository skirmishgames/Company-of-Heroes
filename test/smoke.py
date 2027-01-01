"""Smoke test: every view renders on a phone-sized screen with no errors or broken links."""
import functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

root = os.path.join(os.path.dirname(__file__), '..')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}/'
problems = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: problems.append(str(e)))
    page.on('response', lambda r: r.status >= 400 and problems.append(f'{r.status} {r.url}'))
    page.goto(base)
    data = page.evaluate('({s: DATA.rules.sections.map(x => x.n), c: DATA.commanders.map(x => x.id), m: DATA.maps.missions.map(x => x.id)})')
    routes = ['', 'rules', 'rules/az', 'rules/search', 'rules/ref', 'turn', 'factions', 'commanders', 'maps', 'maps/panels', 'aid', 'learn', 'learn/graduate', 'resources', 'about']
    guide = page.evaluate('DATA.guide')
    routes += ['strategy'] + [f'strategy/{g["id"]}' for g in guide]
    routes += [f'rules/s/{n}' for n in data['s']] + [f'factions/{f}' for f in ['us', 'wm', 'uk', 'su', 'okw']]
    routes += [f'commanders/{c}' for c in data['c']] + [f'maps/{m}' for m in data['m']]
    for r in routes:
        page.goto(base + '#/' + r)
        if page.locator('#app h1').count() == 0: problems.append(f'no heading: {r}')
        if r.startswith('strategy'):
            page.wait_for_selector('.guide h2')
            gid = r.split('/')[-1] if '/' in r else guide[0]['id']
            sec = next(g for g in guide if g['id'] == gid)['sections']
            problems.extend(f'jump target missing: {r} {s[0]}' for s in sec if page.locator(f'[id="g-{s[0]}"]').count() != 1)
            problems.extend(f'missing picture {x}' for x in page.eval_on_selector_all('.guide img', 'els => els.map(e => e.getAttribute("src"))') if not os.path.exists(os.path.join(root, x)))
        wide = page.evaluate('document.documentElement.scrollWidth - innerWidth')
        if wide > 1: problems.append(f'sideways scroll {wide}px: {r}')
    # every referenced image exists
    refs = page.evaluate('''[...DATA.commanders.map(c => c.img), ...DATA.maps.missions.map(m => m.img), ...DATA.maps.panels.map(p => p.img),
      ...DATA.factions.flatMap(f => [...f.boards.map(b => b.img), ...f.brigades, ...f.planes])]''')
    problems += [f'missing file {x}' for x in refs if not os.path.exists(os.path.join(root, x))]
    seen = set()
    for r in ['turn', 'rules/ref', 'rules/az'] + [f'commanders/{data["c"][0]}', 'factions/us', f'maps/{data["m"][0]}']:
        page.goto(base + '#/' + r)
        seen.update(page.eval_on_selector_all('a[href^="#/rules/s/"]', 'els => els.map(e => e.getAttribute("href").split("/").pop())'))
    problems += [f'link to missing rule {n}' for n in sorted(seen - set(data['s']))]
    page.goto(base + '#/'); page.fill('#q', 'smoke')
    if page.locator('#hits a').count() == 0: problems.append('search found nothing for smoke')
    page.goto(base + '#/maps'); page.click('[data-size="3"]'); page.click('[data-box="Core x2"]')
    if page.locator('#list a').count() != 2: problems.append('map filter count wrong')
    page.goto(base + '#/commanders?f=us')
    if page.locator('#list a').count() != 17: problems.append('US commander filter count wrong')
    page.locator('#list a').first.click(); page.locator('[data-zoom]').first.click()
    if page.locator('#lightbox').is_hidden(): problems.append('image viewer did not open')
    browser.close()
srv.shutdown()
print(f'{len(routes)} views checked')
if problems: print('\n'.join(problems[:40])); sys.exit(1)
print('OK')
