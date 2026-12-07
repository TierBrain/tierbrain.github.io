"""The advent calendar front page: 1 to 24 December (UK time), the agreed 24 doors, and the normal page again from the 25th."""
import functools
import html as htmllib
import http.server
import json
import os
import re
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = (ROOT / 'index.html').read_text(encoding='utf-8')
ADVENT = (ROOT / 'advent.js').read_text(encoding='utf-8')

AGREED = ['Daily Ascent', 'Five Clues', 'Smudged', 'Finish Line', 'The Big Quiz', 'Chapter & Verse', 'Guess the Year',
          'Gaslight', 'Higher or Lower', 'Spines', 'Tug of War', 'Hold The Throne', 'Twelve Lamps', 'Fact or Fiction',
          'Creak & Coil', 'Odd One Out', 'The Quiet Line', 'Full Circuit: Team', 'LXX', 'Full Circuit: Bible Edition',
          'Jigsaw', 'Ruffled Feathers', 'Escape the Keep', 'Ten Lanterns']


def doors():
    return json.loads(re.search(r'var DOORS = (\[.*?\]);\n', ADVENT, re.S).group(1))


class AdventCalendarSource(unittest.TestCase):
    def test_the_agreed_24_doors_in_order(self):
        d = doors()
        self.assertEqual([x['n'] for x in d], list(range(1, 25)))
        self.assertEqual([htmllib.unescape(x['name']) for x in d], AGREED)
        self.assertEqual(len({x['href'] for x in d}), 24)

    def test_every_door_is_a_real_game_on_the_front_page(self):
        titles = {htmllib.unescape(t): h for h, t in re.findall(r'<a [^>]*href="([^"]+)"[^>]*data-title="([^"]+)"', HOME)}
        for x in doors():
            with self.subTest(door=x['n']):
                self.assertTrue((ROOT / x['href']).is_file(), x['href'])
                self.assertEqual(titles.get(htmllib.unescape(x['name'])), x['href'])
                self.assertTrue(x['art'].strip() and x['about'].strip())

    def test_doors_are_shuffled_once_and_kept(self):
        order = json.loads(re.search(r'var ORDER = (\[[^\]]*\]);', ADVENT).group(1))
        self.assertEqual(sorted(order), list(range(1, 25)))
        self.assertNotEqual(order, list(range(1, 25)))

    def test_dates_are_uk_dates_and_end_on_christmas_eve(self):
        head = re.search(r'<script>/\* advent calendar.*?</script>', HOME, re.S).group(0)
        self.assertLess(HOME.index(head), HOME.index('<body'))
        self.assertIn("timeZone:'Europe/London'", head)
        self.assertIn('new Date(Date.now())', head)  # follows the same clock as the Christmas offer
        self.assertIn('p[1]===12&&p[2]>=1&&p[2]<=24', head)

    def test_the_normal_page_is_the_default(self):
        self.assertIn('#advent{display:none;}', HOME)
        self.assertIn('html.advent .hero{display:none;}', HOME)
        self.assertNotRegex(HOME, r'(?<!html\.advent )\.hero\{display:none')
        self.assertIn('<script src="advent.js" defer></script>', HOME)
        self.assertLess(HOME.index('id="advent"'), HOME.index('<section class="hero"'))

    def test_house_style(self):
        for text in (ADVENT, HOME):
            self.assertNotIn('—', text)


try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class AdventCalendarBrowser(unittest.TestCase):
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

    def page_on(self, y, m, d, width=1280, query=''):
        ctx = self.browser.new_context(viewport={'width': width, 'height': 844})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        ctx.add_init_script('(() => { const t = Date.UTC(%d, %d, %d, 12); Date.now = () => t; })();' % (y, m - 1, d))
        self.addCleanup(ctx.close)
        page = ctx.new_page(); page.goto(self.url + query); page.wait_for_load_state('load')
        return page

    def state(self, page):
        return page.evaluate("""() => ({
          advent: document.documentElement.classList.contains('advent'),
          hero: getComputedStyle(document.querySelector('.hero')).display !== 'none',
          shown: getComputedStyle(document.getElementById('advent')).display !== 'none',
          open: document.querySelectorAll('#adventDoors a.adv-door.open').length,
          shut: document.querySelectorAll('#adventDoors .adv-door.shut').length,
          today: (document.querySelector('#adventDoors .today') || {}).getAttribute ? document.querySelector('#adventDoors .today').getAttribute('href') : null,
          feature: (document.querySelector('#adventToday a.btn') || {}).getAttribute ? document.querySelector('#adventToday a.btn').getAttribute('href') : null,
          question: !!document.querySelector('#adventQ #qotd'),
          offer: !!document.querySelector('#adventShop #xmasOffer'),
          wide: document.documentElement.scrollWidth > innerWidth })""")

    def test_normal_page_before_december(self):
        s = self.state(self.page_on(2026, 11, 30))
        self.assertFalse(s['advent']); self.assertTrue(s['hero']); self.assertFalse(s['shown'])

    def test_first_day_opens_one_door(self):
        s = self.state(self.page_on(2026, 12, 1))
        self.assertTrue(s['advent']); self.assertFalse(s['hero']); self.assertTrue(s['shown'])
        self.assertEqual((s['open'], s['shut']), (1, 23))
        self.assertEqual(s['today'], 'daily.html'); self.assertEqual(s['feature'], 'daily.html')
        self.assertTrue(s['question']); self.assertTrue(s['offer'])

    def test_seventh_and_christmas_eve(self):
        s = self.state(self.page_on(2026, 12, 7))
        self.assertEqual((s['open'], s['shut'], s['today']), (7, 17, 'guess-the-year.html'))
        s = self.state(self.page_on(2026, 12, 24))
        self.assertEqual((s['open'], s['shut'], s['today']), (24, 0, 'ten-lanterns.html'))

    def test_back_to_normal_on_christmas_day(self):
        page = self.page_on(2026, 12, 25)
        s = self.state(page)
        self.assertFalse(s['advent']); self.assertTrue(s['hero']); self.assertFalse(s['shown'])
        self.assertTrue(page.is_visible('#xmasOffer')); self.assertTrue(page.is_visible('#qotd'))

    def test_preview_a_day(self):
        s = self.state(self.page_on(2026, 11, 8, query='?advent=2026-12-10'))
        self.assertEqual((s['open'], s['today']), (10, 'spines.html'))

    def test_fits_a_phone(self):
        s = self.state(self.page_on(2026, 12, 13, width=390))
        self.assertTrue(s['advent']); self.assertFalse(s['wide'])


if __name__ == '__main__':
    unittest.main()
