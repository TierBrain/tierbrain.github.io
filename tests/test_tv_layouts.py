"""Creak & Coil: on a television or wide laptop the board fills the screen's height with the controls beside it, and on
every screen its ladders and snakes are laid out so none sit on top of another. Full Circuit (both editions): the
opening card shows the picture the story opens with."""
import functools
import http.server
import os
import json
import re
import shutil
import socketserver
import subprocess
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

BOARD_CHECK = r"""
const src = require('fs').readFileSync(process.argv[1], 'utf8');
const m = src.match(/function genBoard\(\)\{[\s\S]*?\n\}\n/);
const genBoard = new Function("const COLS=10, ROWS=10, TOP=100; function rint(a,b){return a+Math.floor(Math.random()*(b-a+1));}\n" + m[0] + "return genBoard;")();
function gp(n){ const i = n - 1, row = Math.floor(i / 10), k = i % 10; return [(row % 2 === 0 ? k : 9 - k) + .5, row + .5]; }
function crosses(a, b, c, d){ const cr = (p, q, r) => (q[0]-p[0])*(r[1]-p[1]) - (q[1]-p[1])*(r[0]-p[0]);
  const d1 = cr(a,b,c), d2 = cr(a,b,d), d3 = cr(c,d,a), d4 = cr(c,d,b); return ((d1>0&&d2<0)||(d1<0&&d2>0)) && ((d3>0&&d4<0)||(d3<0&&d4>0)); }
let crossings = 0, short = 0, wide = 0;
for (let k = 0; k < 400; k++) { const b = genBoard(); if (b.ladders.length < 9 || b.snakes.length < 9) short++;
  const all = b.ladders.concat(b.snakes);
  for (const L of b.ladders) if (Math.abs(gp(L.to)[0] - gp(L.from)[0]) > 3.5) wide++;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++)
    if (crosses(gp(all[i].from), gp(all[i].to), gp(all[j].from), gp(all[j].to))) crossings++; }
console.log(JSON.stringify({ crossings, short, wide }));
"""


class CreakBoardLayout(unittest.TestCase):
    @unittest.skipIf(shutil.which('node') is None, 'Node is not installed')
    def test_boards_keep_every_piece_clear_and_full(self):
        out = subprocess.run(['node', '-e', BOARD_CHECK, str(ROOT / 'creak.html')], capture_output=True, text=True, check=True).stdout
        res = json.loads(out)
        # the old layout crossed pieces about eleven times on every board; now a rare crowded board may still allow one
        self.assertEqual(res['short'], 0, 'a board came out with fewer ladders or snakes than before')
        self.assertLessEqual(res['crossings'], 40, 'pieces cross each other across 400 boards: %r' % res)
        self.assertLessEqual(res['wide'], 40, 'ladders lie nearly flat across 400 boards: %r' % res)

    def test_wide_screen_layout_is_present(self):
        html = (ROOT / 'creak.html').read_text(encoding='utf-8')
        self.assertIn('@media (min-width:1000px) and (min-aspect-ratio:4/3) and (min-height:560px){', html)
        self.assertIn('Math.min(cv.parentElement.clientWidth, 1100)', html)


class FullCircuitOpening(unittest.TestCase):
    def test_both_editions_have_opening_art(self):
        for page in ('full-circuit.html', 'full-circuit-bible.html'):
            html = (ROOT / page).read_text(encoding='utf-8')
            self.assertIn('<div class="intro-art" id="introArt" aria-hidden="true"></div>', html, page)
            self.assertIn("a.innerHTML = HOUSE_SVG", html, page)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class TvLayoutBrowser(unittest.TestCase):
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

    def open(self, page, w, h):
        ctx = self.browser.new_context(viewport={'width': w, 'height': h})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(self.base) else r.abort())
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(self.base + page); pg.wait_for_timeout(500)
        return ctx, pg, errors

    def test_creak_board_fills_a_tv_and_still_fits_a_phone(self):
        for w, h, least in ((1280, 720, 520), (1920, 1080, 800), (390, 844, 340)):
            with self.subTest(size='%dx%d' % (w, h)):
                ctx, pg, errors = self.open('creak.html', w, h)
                box = pg.locator('#board').bounding_box(); roll = pg.locator('#roll').bounding_box()
                self.assertGreaterEqual(box['width'], least)
                self.assertLessEqual(box['x'] + box['width'], w)
                self.assertLessEqual(roll['x'] + roll['width'], w)
                if w >= 1000:
                    self.assertLessEqual(box['y'] + box['height'], h, 'the board runs off the bottom of a %dx%d screen' % (w, h))
                    self.assertGreater(roll['x'], box['x'] + box['width'], 'the controls should sit beside the board')
                self.assertEqual(errors, [])
                ctx.close()

    def test_full_circuit_opening_shows_its_picture(self):
        for page in ('full-circuit.html', 'full-circuit-bible.html'):
            with self.subTest(page=page):
                ctx, pg, errors = self.open(page, 390, 844)
                self.assertEqual(pg.locator('#introArt svg').count(), 1)
                self.assertEqual(errors, [])
                ctx.close()


if __name__ == '__main__':
    unittest.main()
