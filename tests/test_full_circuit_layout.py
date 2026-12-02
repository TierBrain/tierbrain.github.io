"""Full Circuit (both editions, solo and team phones): the hallway grows with its doors, so the last door and
the machine never run under the site footer on a phone, and each new screen starts at its top."""
import functools
import http.server
import os
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = ('full-circuit.html', 'full-circuit-bible.html')

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class FullCircuitLayoutFiles(unittest.TestCase):
    def test_rules_present(self):
        for page in PAGES:
            html = (ROOT / page).read_text(encoding='utf-8')
            self.assertIn('.app:has(> .screen.hall:not([hidden])),.app:has(> .screen.card:not([hidden])){height:auto;min-height:100%;}', html, page)
            self.assertIn("if((!was || was.id !== id) && window.scrollY) window.scrollTo(0, 0);", html, page)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class FullCircuitLayoutBrowser(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(_Quiet, directory=str(ROOT))
        cls.server = socketserver.TCPServer(('127.0.0.1', 0), handler)
        cls.base = 'http://127.0.0.1:%d/' % cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
        cls.browser = cls.pw.chromium.launch(**({'executable_path': exe} if exe else {}))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.shutdown(); cls.server.server_close()

    def hall(self, page, width, height):
        ctx = self.browser.new_context(viewport={'width': width, 'height': height})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(self.base) else r.abort())
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(self.base + page)
        pg.locator('#enterBtn').click()
        for _ in range(60):
            if pg.locator('#hall').is_visible() and not pg.locator('.story').count():
                break
            pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
        pg.wait_for_timeout(300)
        return ctx, pg, errors

    def test_the_last_doors_sit_above_the_footer(self):
        for page in PAGES:
            for width, height in ((390, 844), (1280, 720)):
                with self.subTest(page=page, width=width):
                    ctx, pg, errors = self.hall(page, width, height)
                    gap = pg.evaluate("document.querySelector('#tb-shell').getBoundingClientRect().top - document.querySelector('#doors').getBoundingClientRect().bottom")
                    self.assertGreaterEqual(gap, 0, 'the doors run under the footer')
                    self.assertEqual(errors, [])
                    ctx.close()

    def test_a_room_opened_from_low_in_the_hallway_starts_at_its_top(self):
        for page in PAGES:
            with self.subTest(page=page):
                ctx, pg, errors = self.hall(page, 390, 844)
                door = pg.locator('#doors > button').nth(4)
                door.scroll_into_view_if_needed()
                self.assertGreater(pg.evaluate('scrollY'), 0)
                door.click()
                pg.wait_for_function("document.getElementById('hall').hidden")
                pg.wait_for_timeout(300)
                self.assertEqual(pg.evaluate('scrollY'), 0)
                self.assertEqual(errors, [])
                ctx.close()


if __name__ == '__main__':
    unittest.main()
