"""Tester refinements, December: the Big Top shows the new plate count straight after each answer; Galilee says
what the storm risks before you choose; Carry the Light goes "Back to the lamps", not to a dial it does not have."""
import functools
import http.server
import os
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


class RefinementFiles(unittest.TestCase):
    def test_galilee_says_what_the_storm_risks(self):
        games = text('twelve-lamps-games.js')
        self.assertIn('Ride out the storm? One question: right doubles the catch, wrong loses half. Or make for shore and keep it.', games)
        self.assertIn('right doubles the catch, wrong loses half. Or make for shore and keep it.', games)

    def test_carry_goes_back_to_the_lamps(self):
        self.assertIn("(S.carry ? 'Back to the lamps' : 'Back to the dial')", text('twelve-lamps.html'))

    def test_big_top_updates_the_count(self):
        rounds = text('ten-lanterns-rounds.js')
        self.assertIn("const badge = document.getElementById('rPts'); if (badge) badge.textContent = plural(plates, 'plate') + ' spinning';", rounds)

    def test_versions(self):
        self.assertIn('ten-lanterns-rounds.js?v=6', text('ten-lanterns.html'))
        self.assertIn('twelve-lamps-games.js?v=15', text('twelve-lamps.html'))


try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class BigTopBrowser(unittest.TestCase):
    def test_the_badge_and_message_show_the_new_count_before_moving_on(self):
        handler = functools.partial(_Quiet, directory=str(ROOT))
        server = socketserver.TCPServer(('127.0.0.1', 0), handler)
        base = 'http://127.0.0.1:%d/' % server.server_address[1]
        threading.Thread(target=server.serve_forever, daemon=True).start()
        pw = sync_playwright().start()
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
        browser = pw.chromium.launch(**({'executable_path': exe} if exe else {}))
        try:
            ctx = browser.new_context(viewport={'width': 1366, 'height': 768}, reduced_motion='reduce')
            ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
            pg = ctx.new_page(); errors = []
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.goto(base + 'ten-lanterns.html'); pg.wait_for_function('window.__tl && window.TL_ROUNDS')
            pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__tl && window.TL_ROUNDS')
            pg.click('#mode button[data-v="solo"]')
            if pg.locator('#settings').is_hidden():
                pg.click('#setBtn')
            pg.click('#style button[data-v="worlds"]'); pg.click('#auto button[data-v="tap"]'); pg.click('#timed button[data-v="relaxed"]')
            pg.click('#beginBtn'); pg.wait_for_selector('#spinBtn:not([disabled])')
            pg.evaluate("__tl.force(__tl.D.findIndex(d => d.id === 'bigtop'))")
            pg.click('#spinBtn'); pg.wait_for_selector('#goBtn:visible'); pg.click('#goBtn')
            pg.wait_for_function("__tl.R && __tl.R.phase === 'intro'"); pg.click('#round')
            pg.wait_for_function("__tl.R.phase === 'ask'")
            self.assertEqual(pg.inner_text('#rPts'), '2 plates spinning')
            pg.locator('#opts .opt').nth(pg.evaluate('__tl.R.q.opts.indexOf(__tl.R.q.correct)')).click()
            pg.wait_for_function("__tl.R.phase === 'next'")
            self.assertEqual(pg.inner_text('#rPts'), '3 plates spinning')
            self.assertIn('Another plate up: 3 plates spinning.', pg.inner_text('#rmsg'))
            self.assertEqual(errors, [])
            ctx.close()
        finally:
            browser.close(); pw.stop(); server.shutdown(); server.server_close()


if __name__ == '__main__':
    unittest.main()
