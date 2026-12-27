"""After Christmas: a New Year's Eve pointer to the play-together games (26 December to 1 January each year),
and the Challenge Card stays on the front page all year now that it has general knowledge and Bible questions."""
import functools
import http.server
import os
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None


class NewYearPage(unittest.TestCase):
    def test_markup(self):
        html = (ROOT / 'index.html').read_text(encoding='utf-8')
        self.assertIn('<a class="hero-new" id="newYearHero" href="#sec-multi" hidden>', html)
        self.assertIn('<b>New</b>Challenge Card</span>', html)
        self.assertNotIn('Date.UTC(2027,0,2)', html)
        self.assertNotIn('family Christmas</span>', html)
        self.assertIn('<a href="#sec-multi">Play together<span>17</span></a>', html)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class NewYearBrowser(unittest.TestCase):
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

    def page_on(self, y, m, d, hour=12, width=390):
        ctx = self.browser.new_context(viewport={'width': width, 'height': 844})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        ctx.add_init_script('(() => { const t = Date.UTC(%d, %d, %d, %d); Date.now = () => t; })();' % (y, m - 1, d, hour))
        self.addCleanup(ctx.close)
        page = ctx.new_page(); page.goto(self.url); page.wait_for_selector('.hero')
        return page

    def test_new_year_pointer_shows_from_boxing_day_to_new_years_day(self):
        for day in ((2026, 12, 26), (2026, 12, 31), (2027, 1, 1), (2027, 12, 28)):
            self.assertTrue(self.page_on(*day).is_visible('#newYearHero'), day)
        for day in ((2026, 12, 25), (2027, 1, 2), (2027, 6, 1)):
            self.assertFalse(self.page_on(*day).is_visible('#newYearHero'), day)

    def test_uses_uk_time(self):
        self.assertFalse(self.page_on(2027, 1, 2, hour=0).is_visible('#newYearHero'))   # 00:00 GMT on the 2nd
        self.assertTrue(self.page_on(2026, 12, 26, hour=0).is_visible('#newYearHero'))

    def test_its_link_reaches_the_play_together_games(self):
        page = self.page_on(2026, 12, 31)
        page.click('#newYearHero')
        page.wait_for_timeout(400)
        self.assertGreater(page.evaluate("document.querySelector('#sec-multi').getBoundingClientRect().bottom"), 0)
        self.assertEqual(page.evaluate("document.querySelectorAll('#sec-multi a.tc').length"), 17)

    def test_challenge_card_stays_all_year(self):
        for day in ((2027, 1, 3), (2027, 6, 1)):
            page = self.page_on(*day)
            self.assertTrue(page.is_visible('#challengeCardHero'), day)
            self.assertIn('Play five questions', page.inner_text('#challengeCardHero'))

    def test_fits_a_phone_screen(self):
        self.assertLessEqual(self.page_on(2026, 12, 31).evaluate('document.documentElement.scrollWidth'), 390)


if __name__ == '__main__':
    unittest.main()
