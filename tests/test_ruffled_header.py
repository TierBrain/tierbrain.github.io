"""Ruffled Feathers: the header's buttons stay on one line on a phone ("Sound on" used to wrap)."""
import functools
import http.server
import os
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class RuffledHeaderFile(unittest.TestCase):
    def test_header_buttons_do_not_wrap(self):
        html = (ROOT / 'ruffled-feathers.html').read_text(encoding='utf-8')
        self.assertIn('.iconbtn{white-space:nowrap}', html)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class RuffledHeaderBrowser(unittest.TestCase):
    def test_sound_button_is_one_line_on_small_phones(self):
        handler = functools.partial(_Quiet, directory=str(ROOT))
        server = socketserver.TCPServer(('127.0.0.1', 0), handler)
        base = 'http://127.0.0.1:%d/' % server.server_address[1]
        threading.Thread(target=server.serve_forever, daemon=True).start()
        pw = sync_playwright().start()
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
        browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}))
        try:
            for width in (360, 390):
                ctx = browser.new_context(viewport={'width': width, 'height': 800})
                ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
                pg = ctx.new_page()
                pg.goto(base + 'ruffled-feathers.html')
                pg.wait_for_function('window.__rf')
                pg.click('[data-v="ark"]')   # The Ark adds its name beside the logo, the widest header
                pg.locator('#plist input').nth(0).fill('Ann')
                pg.click('#beginBtn')
                pg.wait_for_selector('#boutBtn')
                pg.click('#boutBtn')
                pg.wait_for_selector('#soundBtn', state='visible')
                box = pg.locator('#soundBtn').bounding_box()
                lines = pg.evaluate("(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('#soundBtn'));"
                                    "return new Set([...r.getClientRects()].map(x=>Math.round(x.top))).size})()")
                self.assertEqual(lines, 1, 'Sound on wraps at %dpx' % width)
                self.assertLessEqual(box['x'] + box['width'], width)
                self.assertLessEqual(pg.evaluate('document.documentElement.scrollWidth'), width)
                ctx.close()
        finally:
            browser.close(); pw.stop(); server.shutdown(); server.server_close()


if __name__ == '__main__':
    unittest.main()
