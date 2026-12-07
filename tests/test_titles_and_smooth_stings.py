"""Ten Lanterns and Twelve Lamps put each world's title on a soft plaque so it reads over any picture; Twelve Lamps'
rule no longer repeats the round's title ("Three questions. Three questions."); and the opening stings of The Big Quiz,
Chapter & Verse and Hold The Throne move only with transforms and opacity, which smart televisions draw smoothly."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STING_PAGES = ('show-gen.html', 'show.html', 'throne.html', 'throne-bible.html')
LAYOUT_PROPS = ('width', 'height', 'top', 'left', 'right', 'bottom', 'margin', 'padding', 'border-width')


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


class WorldTitles(unittest.TestCase):
    def test_both_games_put_titles_on_a_plaque(self):
        for page in ('ten-lanterns.html', 'twelve-lamps.html'):
            html = read(page)
            self.assertIn('.rhead::before{', html, page)
            self.assertIn('#round.intro .rhead::before{opacity:1}', html, page)

    def test_round_rules_do_not_repeat_their_titles(self):
        for name in ('ten-lanterns-rounds.js', 'twelve-lamps-rounds.js'):
            js = read(name)
            for title, rule in re.findall(r"title:\s*'([^']+)',\s*\n?\s*rule:\s*c\s*=>\s*([^\n]+)", js):
                for text in re.findall(r"'([^']*)'", rule):
                    self.assertFalse(text.lower().startswith(title.lower()), '%s: "%s" repeats "%s"' % (name, text, title))
        self.assertIn("'Two right answers light the lamp.'", read('twelve-lamps-rounds.js'))

    def test_twelve_lamps_loads_the_new_rules(self):
        self.assertIn('twelve-lamps-rounds.js?v=6', read('twelve-lamps.html'))


class SmoothStings(unittest.TestCase):
    def test_sting_keyframes_change_only_transform_and_opacity(self):
        for page in STING_PAGES:
            html = read(page)
            for name in ('stRuleIn', 'stSeam', 'stSeamFade', 'stRing'):
                with self.subTest(page=page, keyframes=name):
                    m = re.search(r'@keyframes %s\{(.*?)\}\}' % name, html)
                    self.assertIsNotNone(m)
                    props = set(re.findall(r'([a-z-]+)\s*:', m.group(1)))
                    self.assertFalse(props & set(LAYOUT_PROPS), '%s %s still animates %s' % (page, name, props & set(LAYOUT_PROPS)))


try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

import functools, http.server, os, socketserver, threading


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class WorldTitleBrowser(unittest.TestCase):
    def test_title_plaque_shows_behind_the_world_name(self):
        handler = functools.partial(_Quiet, directory=str(ROOT))
        server = socketserver.TCPServer(('127.0.0.1', 0), handler)
        base = 'http://127.0.0.1:%d/' % server.server_address[1]
        threading.Thread(target=server.serve_forever, daemon=True).start()
        pw = sync_playwright().start()
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
        browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}))
        try:
            for page in ('ten-lanterns.html', 'twelve-lamps.html'):
                ctx = browser.new_context(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce')
                ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
                pg = ctx.new_page(); errors = []
                pg.on('pageerror', lambda e: errors.append(str(e)))
                pg.goto(base + page); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__tl && window.TL_ROUNDS')
                pg.click('#mode button[data-v="solo"]')
                if pg.locator('#settings').is_hidden(): pg.click('#setBtn')
                pg.click('#style button[data-v="simple"]')
                pg.click('#beginBtn'); pg.wait_for_selector('#spinBtn:not([disabled])')
                pg.evaluate('__tl.force(4)'); pg.click('#spinBtn'); pg.wait_for_selector('#goBtn:visible', timeout=20000); pg.click('#goBtn')
                pg.wait_for_function("__tl.R && __tl.R.phase === 'intro'", timeout=20000)
                plaque = pg.evaluate("(() => { const s = getComputedStyle(document.querySelector('.rhead'), '::before'); return { content: s.content, bg: s.backgroundImage }; })()")
                self.assertEqual(plaque['content'], '""', page)
                self.assertIn('radial-gradient', plaque['bg'], page)
                self.assertEqual(errors, [], page)
                ctx.close()
        finally:
            browser.close(); pw.stop(); server.shutdown(); server.server_close()


if __name__ == '__main__':
    unittest.main()
