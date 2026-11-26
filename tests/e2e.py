"""
Browser tests for Done With Windows 10, in real Chrome.

Run from the repository:  python3 tests/e2e.py
Needs Python Playwright (pip install playwright). Uses Playwright's Chromium, or set CHROME
to a Chrome binary. Screenshots go to tests/shots/ (ignored by git).
"""
import os, re, subprocess, sys, time
from html.parser import HTMLParser
from playwright.sync_api import sync_playwright

SITE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shots')
os.makedirs(SHOTS, exist_ok=True)
PORT = 8766
BASE = f'http://localhost:{PORT}/'

server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', SITE],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('  ok   ' if cond else '  FAIL ') + name + (('  -- ' + str(extra)) if (extra and not cond) else ''))

def watch(page, bag):
    page.on('console', lambda m: bag.append(('console.' + m.type, m.text)) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bag.append(('pageerror', str(e))))

def no_outside_requests(ctx, bag):
    """The page must never talk to anyone. Anything that isn't this local server is recorded and blocked."""
    def handle(route, request):
        if request.url.startswith(BASE):
            route.continue_()
        else:
            bag.append(request.url)
            route.abort()
    ctx.route('**/*', handle)

def plan_step_ids(page):
    return page.eval_on_selector_all('#plan-steps li', 'els => els.map(e => e.dataset.step)')

def answer(page, w11, esu, uses):
    page.check(f'input[name="w11"][value="{w11}"]')
    page.click('#q-w11 button[type="submit"]')
    page.check(f'input[name="esu"][value="{esu}"]')
    page.click('#q-esu button[type="submit"]')
    for u in uses:
        page.check(f'input[name="use"][value="{u}"]')
    page.click('#q-use button[type="submit"]')
    page.wait_for_selector('#plan:not([hidden])')

# ------------------------------------------------ static checks on the HTML
class Collect(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids = set(); self.hrefs = []; self.guides = []; self.index_links = []; self.in_index = False; self.meta = {}
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.ids.add(a['id'])
        if tag == 'a' and 'href' in a:
            self.hrefs.append(a['href'])
            if self.in_index: self.index_links.append(a['href'])
        if tag == 'nav' and 'guide-index' in (a.get('class') or ''): self.in_index = True
        if tag == 'article' and 'guide' in (a.get('class') or '').split(): self.guides.append(a.get('id'))
        if tag == 'meta' and (a.get('property') or a.get('name')): self.meta[a.get('property') or a.get('name')] = a.get('content', '')
    def handle_endtag(self, tag):
        if tag == 'nav': self.in_index = False

html = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
c = Collect(); c.feed(html)
missing = [h for h in c.hrefs if h.startswith('#') and h[1:] not in c.ids]
check('A every link to a part of the page has somewhere to go', not missing, missing)
unlisted = [g for g in c.guides if '#' + g not in c.index_links]
check('A the list of guides links to every guide', c.guides and not unlisted, unlisted)
og = c.meta.get('og:image', '')
check('A the share picture is on the site and is 1200 by 630',
      og == 'https://lifeboatlabs.github.io/done-with-windows-10/og-image.png'
      and open(os.path.join(SITE, 'og-image.png'), 'rb').read()[16:24] == (1200).to_bytes(4, 'big') + (630).to_bytes(4, 'big'), og)
outside = [h for h in c.hrefs if not h.startswith('#') and h not in ('./',)]
check('A every outside link is https', all(h.startswith('https://') for h in outside), [h for h in outside if not h.startswith('https://')])
check('A the page allows no connections at all', "connect-src 'none'" in html and "default-src 'none'" in html)
check('A no inline scripts or styles (the CSP would block them)', '<script>' not in html and ' style="' not in html)

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox'])

        # ------------------------------------------------ B. desktop: the check, start to finish
        ctx = browser.new_context(viewport={'width': 1280, 'height': 900})
        outside_bag = []; no_outside_requests(ctx, outside_bag)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'], origin=BASE.rstrip('/'))
        page = ctx.new_page(); bag = []; watch(page, bag)
        page.goto(BASE); page.wait_for_load_state('networkidle')
        days = page.text_content('#days-left')
        check('B countdown shows a number of days', re.fullmatch(r'\d+ days?', days or '') is not None, days)
        check('B only the first question shows at the start', page.is_visible('#q-w11') and page.is_hidden('#q-esu') and page.is_hidden('#q-use'))
        check('B progress says question 1 of 3', page.text_content('#check-progress') == 'Question 1 of 3')
        page.screenshot(path=os.path.join(SHOTS, 'b-start.png'), full_page=True)

        page.click('#q-w11 button[type="submit"]')
        check('B can\'t carry on without an answer', 'Choose one answer' in page.text_content('#check-error') and page.is_visible('#q-w11'))

        page.check('input[name="w11"][value="no"]')
        page.click('#q-w11 button[type="submit"]')
        check('B second question shows and takes focus', page.is_visible('#q-esu') and page.evaluate("document.activeElement === document.querySelector('#q-esu legend')"))
        check('B the error clears when moving on', page.text_content('#check-error') == '')
        page.click('#q-esu [data-back]')
        check('B Back returns to the first question with the answer kept', page.is_visible('#q-w11') and page.is_checked('input[name="w11"][value="no"]'))
        page.click('#q-w11 button[type="submit"]')
        page.check('input[name="esu"][value="enrol"]')
        page.click('#q-esu button[type="submit"]')
        check('B third question shows', page.is_visible('#q-use') and page.text_content('#check-progress') == 'Question 3 of 3')
        page.check('input[name="use"][value="web"]')
        page.click('#q-use button[type="submit"]')
        page.wait_for_selector('#plan:not([hidden])')
        check('B plan: extra year, backup, ChromeOS Flex', plan_step_ids(page) == ['esu', 'backup', 'flex'], plan_step_ids(page))
        check('B plan headline names ChromeOS Flex', 'ChromeOS Flex' in page.text_content('#plan-title'))
        check('B the questions are hidden once the plan shows', page.is_hidden('#check-form'))
        check('B the link holds the answers', page.url.endswith('?w11=no&esu=enrol&use=web#plan'), page.url)
        page.screenshot(path=os.path.join(SHOTS, 'b-plan-desktop.png'), full_page=False)

        page.click('#plan-steps li[data-step="flex"] a')
        check('B "How to do it" goes to the ChromeOS Flex guide', page.url.endswith('#chromeos-flex'))

        page.click('#plan-copy')
        page.wait_for_selector('#plan-copy-status:not(:empty)')  # wait_for_function needs eval, which the page's CSP blocks
        copied = page.evaluate('navigator.clipboard.readText()')
        check('B copying the link copies the plan link', 'w11=no&esu=enrol&use=web' in copied, copied)

        page.click('#plan-restart')
        check('B Start again clears everything', page.is_visible('#q-w11') and not page.is_checked('input[name="w11"][value="no"]') and page.is_hidden('#plan') and '?' not in page.url)
        check('B no errors on the page', not bag, bag)
        check('B nothing was sent anywhere', not outside_bag, outside_bag)
        ctx.close()

        # ------------------------------------------------ C. a shared plan link opens straight onto the plan
        ctx = browser.new_context(viewport={'width': 1280, 'height': 900})
        outside_bag = []; no_outside_requests(ctx, outside_bag)
        page = ctx.new_page(); bag = []; watch(page, bag)
        page.goto(BASE + '?w11=unknown&esu=none&use=docs,winonly#plan')
        page.wait_for_selector('#plan:not([hidden])')
        check('C shared link shows the plan without asking again', page.is_hidden('#check-form'))
        check('C plan: extra year, backup, Health Check, keep Windows', plan_step_ids(page) == ['esu', 'backup', 'healthcheck', 'keep-windows'], plan_step_ids(page))
        check('C the answers are filled in behind the plan', page.is_checked('input[name="w11"][value="unknown"]') and page.is_checked('input[name="use"][value="winonly"]'))
        page.goto(BASE + '?w11=hack&esu=none')
        page.wait_for_load_state('networkidle')
        check('C a broken link just shows the questions', page.is_visible('#q-w11') and page.is_hidden('#plan'))
        page.goto(BASE + '?w11=ready&esu=enrolled')
        page.wait_for_selector('#plan:not([hidden])')
        check('C Windows 11 ready: backup then upgrade', plan_step_ids(page) == ['backup', 'win11'], plan_step_ids(page))
        check('C no errors, nothing sent', not bag and not outside_bag, (bag, outside_bag))
        ctx.close()

        # ------------------------------------------------ D. what the page says about the computer it's open on
        WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'
        for version, expect in (('10.0.0', 'has Windows 10'), ('15.0.0', 'already has Windows 11')):
            ctx = browser.new_context(user_agent=WIN)
            page = ctx.new_page()
            page.add_init_script("""(() => {
              const v = %r;
              Object.defineProperty(navigator, 'userAgentData', { get: () => ({
                platform: 'Windows', mobile: false, brands: [],
                getHighEntropyValues: () => Promise.resolve({ platformVersion: v })
              }) });
            })();""" % version)
            page.goto(BASE); page.wait_for_selector('#computer-note:not([hidden])')
            note = page.text_content('#computer-note')
            check(f'D platform version {version} is recognised', expect in note, note)
            ctx.close()

        # ------------------------------------------------ E. phone
        IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
        ctx = browser.new_context(user_agent=IPHONE, viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        outside_bag = []; no_outside_requests(ctx, outside_bag)
        page = ctx.new_page(); bag = []; watch(page, bag)
        page.goto(BASE); page.wait_for_load_state('networkidle')
        check('E phone note shows', 'phone or tablet' in (page.text_content('#computer-note') or ''))
        widths = page.evaluate('[document.documentElement.scrollWidth, window.innerWidth]')
        check('E nothing sticks out sideways on a phone', widths[0] <= widths[1], widths)
        page.screenshot(path=os.path.join(SHOTS, 'e-phone-start.png'), full_page=True)
        answer(page, 'no', 'enrolled', ['docs', 'media', 'games'])
        check('E phone plan: backup, Linux Mint', plan_step_ids(page) == ['backup', 'mint'], plan_step_ids(page))
        check('E games mention ProtonDB', 'ProtonDB' in page.text_content('#plan-steps'))
        page.screenshot(path=os.path.join(SHOTS, 'e-phone-plan.png'), full_page=False)
        check('E no errors, nothing sent', not bag and not outside_bag, (bag, outside_bag))
        ctx.close()

        # ------------------------------------------------ F. keyboard only
        ctx = browser.new_context(viewport={'width': 1280, 'height': 900})
        page = ctx.new_page()
        page.goto(BASE + '#check'); page.wait_for_load_state('networkidle')
        page.focus('input[name="w11"][value="ready"]')
        page.keyboard.press('Space')
        page.keyboard.press('Enter')
        check('F Enter on a choice moves to the next question', page.is_visible('#q-esu'))
        ctx.close()

        browser.close()
finally:
    server.terminate()

failed = [r for r in results if not r[1]]
print(f'\n{len(results) - len(failed)} passed, {len(failed)} failed')
sys.exit(1 if failed else 0)
