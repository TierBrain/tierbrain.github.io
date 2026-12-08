"""The front page menu (links on wide screens, a Menu button on phones), Start here with mood tabs, and a shorter catalogue."""
import functools
import http.server
import os
import re
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = (ROOT / 'index.html').read_text(encoding='utf-8')
ETSY = 'https://www.etsy.com/uk/shop/TierBrain'


class MenuSource(unittest.TestCase):
    def test_header_menu_links(self):
        header = HOME[HOME.index('<header class="top">'):HOME.index('</header>')]
        for href in ('#sec-multi', '#sec-adv', '#sec-quick', '#sec-quiz', 'bible-games.html', 'packs.html', 'quiz-maker.html', 'wall.html'):
            self.assertIn('href="%s"' % href, header)
        self.assertIn('aria-controls="gamesMenu"', header)
        self.assertIn('aria-controls="phoneMenu"', header)
        self.assertIn('<a class="nav-shop" href="%s" target="_blank" rel="noopener">Shop</a>' % ETSY, header)
        phone = HOME[HOME.index('<nav class="phone-menu" id="phoneMenu"'):]
        phone = phone[:phone.index('</nav>')]
        for href in ('#sec-multi', '#sec-quiz', 'bible-games.html', 'packs.html', 'quiz-maker.html', '#qotd', 'wall.html'):
            self.assertIn('href="%s"' % href, phone)
        for target in ('bible-games.html', 'packs.html', 'quiz-maker.html', 'wall.html'):
            self.assertTrue((ROOT / target).is_file(), target)
        for anchor in ('sec-multi', 'sec-adv', 'sec-quick', 'sec-quiz', 'qotd', 'tray'):
            self.assertEqual(HOME.count('id="%s"' % anchor), 1, anchor)

    def test_moods_live_in_start_here(self):
        self.assertNotIn('id="tonight"', HOME)
        start = HOME[HOME.index('<section class="sec" id="start"'):]
        start = start[:start.index('</section>')]
        self.assertEqual(re.findall(r'role="tab"[^>]*>([^<]+)</button>', start), ['Favourites', 'Family night', 'Church', 'Quiz night', 'Just me'])
        self.assertEqual(start.count('<article class="tn"'), 4)
        # the moods come before the carousel, so the carousel's own markup is unchanged
        self.assertLess(start.rindex('<article class="tn"'), start.index('<div class="spot" id="spot"'))


try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class MenuBrowser(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(_Quiet, directory=str(ROOT)))
        cls.url = 'http://127.0.0.1:%d/index.html' % cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
        cls.browser = cls.pw.chromium.launch(**({'executable_path': exe} if exe else {}))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.shutdown(); cls.server.server_close()

    def open(self, width, height=844):
        ctx = self.browser.new_context(viewport={'width': width, 'height': height})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        ctx.add_init_script('(() => { const t = Date.UTC(2026, 10, 30, 12); Date.now = () => t; })();')
        self.addCleanup(ctx.close)
        page = ctx.new_page(); page.goto(self.url); page.wait_for_load_state('load')
        return page

    def test_games_menu_on_a_laptop(self):
        pg = self.open(1280)
        self.assertTrue(pg.locator('#menuBtn').is_hidden())
        pg.click('#gamesBtn')
        self.assertTrue(pg.locator('#gamesMenu').is_visible())
        self.assertEqual(pg.get_attribute('#gamesBtn', 'aria-expanded'), 'true')
        pg.keyboard.press('Escape')
        self.assertTrue(pg.locator('#gamesMenu').is_hidden())
        pg.click('#gamesBtn'); pg.mouse.click(1240, 700)
        self.assertTrue(pg.locator('#gamesMenu').is_hidden())

    def test_menu_button_on_a_phone(self):
        for width in (390, 320):
            with self.subTest(width=width):
                pg = self.open(width)
                self.assertTrue(pg.locator('.topnav').is_hidden())
                self.assertLessEqual(pg.evaluate('document.documentElement.scrollWidth'), width)
                pg.click('#menuBtn')
                self.assertTrue(pg.locator('#phoneMenu').is_visible())
                pg.click('#phoneMenu a[href="#sec-quiz"]')
                self.assertTrue(pg.locator('#phoneMenu').is_hidden())
                self.assertEqual(pg.get_attribute('#menuBtn', 'aria-expanded'), 'false')

    def test_mood_tabs(self):
        pg = self.open(1280)
        self.assertTrue(pg.locator('#panel-fav').is_visible())
        pg.click('#tab-mood-church')
        self.assertTrue(pg.locator('#mood-church').is_visible())
        self.assertTrue(pg.locator('#panel-fav').is_hidden())
        self.assertTrue(pg.locator('#mood-church a[href="twelve-lamps.html"]').is_visible())
        pg.keyboard.press('ArrowRight')
        self.assertTrue(pg.locator('#mood-quiz').is_visible())
        self.assertEqual(pg.evaluate('document.activeElement.id'), 'tab-mood-quiz')

    def test_quizzes_show_two_per_subject_then_all(self):
        pg = self.open(1280)
        visible = lambda: pg.evaluate("[...document.querySelectorAll('#sec-quiz a.qc')].filter(a => a.offsetParent).length")
        self.assertEqual(visible(), 10)
        pg.click('#sec-quiz .tb-showall')
        self.assertEqual(visible(), 25)

    def test_search_still_finds_a_tucked_away_quiz(self):
        pg = self.open(390)
        self.assertFalse(pg.locator('a.qc[href="arsenal-quiz.html"]').is_visible())
        pg.fill('#q', 'arsenal')
        self.assertTrue(pg.locator('a.qc[href="arsenal-quiz.html"]').is_visible())
        self.assertEqual(pg.inner_text('#count'), '1 game')


if __name__ == '__main__':
    unittest.main()
