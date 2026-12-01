"""Twelve Lamps graphics pass: the twelve scenes, the dial's gate paintings, the lamp shelf and the in-round art."""
import functools
import http.server
import os
import re
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IDS = ['redsea', 'jonah', 'paul', 'joseph', 'galilee', 'scroll', 'ark', 'lamps', 'nehemiah', 'jacob', 'sinai', 'daniel']


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


class TwelveLampsArtFiles(unittest.TestCase):
    def test_every_world_has_a_scene_and_a_gate_painting(self):
        s = text('twelve-lamps-scenes.js')
        self.assertEqual(sorted(re.findall(r'^S\.([a-z]+)=\(\)=>\{', s, re.M)), sorted(IDS))
        self.assertEqual(sorted(re.findall(r'^MINI\.([a-z]+)=p=>', s, re.M)), sorted(IDS))
        self.assertIn('window.TL_BIBLE_MINIS=MINI', s)
        self.assertIn("A.mini=(id,p)=>(MINI[id]?MINI[id](p||'tl'):null)||still(id,p)", text('twelve-lamps-worlds.js'))

    def test_scenes_hold_still_for_reduced_motion(self):
        s = text('twelve-lamps-scenes.js')
        self.assertIn('@media (prefers-reduced-motion:reduce){.tlw *{animation:none!important}.tlw .fx{display:none}}', s)
        self.assertIn('.tlw .vb{transform-box:view-box}', s)
        for f in ('twelve-lamps-games.js', 'twelve-lamps-carry.js', 'twelve-lamps-worlds.js'):
            self.assertIn('prefers-reduced-motion:reduce', text(f), f)

    def test_each_lamp_on_the_shelf_has_its_own_shape(self):
        c = text('twelve-lamps-carry.js')
        block = c[c.index('const SHAPE={'):c.index('/* a clay lamp in brass, shaped for its world')]
        self.assertEqual(sorted(re.findall(r'\n ([a-z]+):\{d:', block)), sorted(IDS))
        bodies = re.findall(r":\{d:'([^']+)'", block)
        self.assertEqual(len(set(bodies)), len(bodies) - 1, 'only the ten lamps and the lions’ den share the classic body')

    def test_new_text_follows_house_style(self):
        dash = chr(0x2014)
        for f in ('twelve-lamps-scenes.js', 'tests/test_twelve_lamps_art.py'):
            self.assertNotIn(dash, text(f), f)

    def test_scripts_are_versioned(self):
        html = text('twelve-lamps.html')
        for name, v in (('scenes', 4), ('worlds', 9), ('games', 14), ('carry', 17)):
            self.assertIn('twelve-lamps-%s.js?v=%d' % (name, v), html)
        self.assertIn('<div id="buildTag">Build 23</div>', html)


try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class TwelveLampsArtBrowser(unittest.TestCase):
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

    def open(self, w=1600, h=900, motion='no-preference'):
        self.ctx = self.browser.new_context(viewport={'width': w, 'height': h}, reduced_motion=motion)
        self.ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        pg = self.ctx.new_page()
        self.errors = []
        pg.on('pageerror', lambda e: self.errors.append(str(e)))
        pg.add_init_script('window.__noConfirm = true')
        pg.goto(self.base + 'twelve-lamps.html')
        pg.wait_for_function('window.TL_WORLDS && window.TL_BIBLE_MINIS')
        return pg

    def tearDown(self):
        self.assertEqual(self.errors, [])
        self.ctx.close()

    def show(self, pg, wid):
        pg.evaluate("""id => { let d = document.getElementById('artcheck'); if (!d) { d = document.createElement('div'); d.id = 'artcheck';
            d.style.cssText = 'position:fixed;inset:0;z-index:99999'; document.body.appendChild(d); }
            d.innerHTML = TL_WORLDS.scene(id); const s = d.querySelector('svg'); s.style.width = '100%'; s.style.height = '100%'; }""", wid)

    def test_each_scene_draws_moves_and_keeps_its_groups_in_place(self):
        pg = self.open()
        for wid in IDS:
            with self.subTest(world=wid):
                self.show(pg, wid)
                info = pg.evaluate("""() => { const s = document.querySelector('#artcheck svg');
                    return { cls: s.getAttribute('class'), n: s.querySelectorAll('*').length,
                      moving: s.getAnimations({subtree: true}).filter(a => a.playState === 'running').length,
                      loose: s.querySelectorAll('g[transform]:not(.vb)').length,
                      box: s.getBoundingClientRect().width }; }""")
                self.assertIn('tlw-' + wid, info['cls'])
                self.assertLess(info['n'], 1000, 'kept light enough for a television')
                self.assertGreater(info['moving'], 3)
                self.assertEqual(info['loose'], 0, 'every placed group keeps its own origin')
                self.assertEqual(info['box'], 1600)

    def test_scenes_hold_still_with_reduced_motion(self):
        pg = self.open(motion='reduce')
        for wid in ('redsea', 'galilee', 'jacob'):
            self.show(pg, wid)
            moving = pg.evaluate("() => document.querySelector('#artcheck svg').getAnimations({subtree: true}).filter(a => a.playState === 'running').length")
            self.assertEqual(moving, 0, wid)

    def test_the_dial_shows_a_painting_for_each_gate(self):
        pg = self.open()
        for wid in IDS:
            art = pg.evaluate("id => TL_ART.mini(id, 'chk')", wid)
            self.assertIn('<rect x="-60" y="-60" width="120" height="120"', art, wid)
            self.assertNotIn('animation:', art, wid)
            self.assertNotIn('scale(.1333)', art, 'not a frozen crop of the scene')
        # the dial itself, in a game
        pg.click('#mode [data-v="versus"]')
        ins = pg.locator('#plist input')
        for i, n in enumerate(['Grandad', 'Ella', 'Priya'][:ins.count()]):
            ins.nth(i).fill(n)
        pg.click('#beginBtn')
        pg.wait_for_function("document.querySelectorAll('#dial [clip-path]').length >= 12")
        self.assertEqual(pg.evaluate("document.querySelectorAll('#dial rect[width=\"120\"][height=\"120\"]').length"), 12)

    def test_the_lamp_shelf_lights_its_niches_with_their_worlds(self):
        pg = self.open()
        pg.click('#mode [data-v="carry"]')
        ins = pg.locator('#plist input')
        for i, n in enumerate(['Grandad', 'Ella', 'Priya'][:ins.count()]):
            ins.nth(i).fill(n)
        pg.click('#beginBtn')
        pg.wait_for_function('window.__tl && __tl.S && __tl.S.carry')
        pg.evaluate("""() => { const S = __tl.S, c = S.carry; c.targets = [0, 3, 6, 10]; S.owner[0] = 0; S.owner[6] = 1;
            c.bearers = {0: 'Grandad', 6: 'Ella'}; c.current = 3; c.bearer = 'Priya'; TL_CARRY.shelf(S); }""")
        shelf = pg.evaluate("document.getElementById('carryShelf').innerHTML")
        self.assertEqual(shelf.count('<rect x="-60" y="-60" width="120" height="120"'), 2, 'two lit niches show their worlds')
        self.assertEqual(shelf.count('url(#sf-spill)'), 2, 'each lit lamp warms the wall around it')
        self.assertIn('a painted frieze of vine leaves', text('twelve-lamps-carry.js'))
        self.assertIn('M-18 0L-30 14H30L18 0Z', shelf, 'Joseph’s lamp stands on a foot')
        self.assertIn('M-46 -44L-24 -62H18L36 -44Z', shelf, 'the ark’s lamp has a roof')
        for w in (390, 320):
            pg.set_viewport_size({'width': w, 'height': 800})
            self.assertLessEqual(pg.evaluate('document.documentElement.scrollWidth'), w)

    def enter(self, pg, index):
        pg.click('#mode [data-v="versus"]')
        ins = pg.locator('#plist input')
        for i, n in enumerate(['Grandad', 'Ella', 'Priya'][:ins.count()]):
            ins.nth(i).fill(n)
        pg.click('#beginBtn')
        pg.wait_for_function("document.getElementById('spinBtn') && !document.getElementById('spinBtn').disabled && document.getElementById('spinBtn').offsetParent")
        pg.evaluate('__tl.force(%d)' % index)
        pg.click('#spinBtn')
        pg.wait_for_function("document.getElementById('goBtn') && document.getElementById('goBtn').offsetParent", timeout=15000)
        pg.click('#goBtn')

    def test_in_round_art(self):
        checks = {
            'ark': ('.rs-land.ark .rs-thing svg', lambda pg: pg.evaluate("document.querySelectorAll('.rs-land.ark .ak-leg').length") > 8),
            'nehemiah': ('svg.nw3-a', lambda pg: pg.locator('svg.nw3-a').count() == 3),
            'galilee': ('.gc svg', lambda pg: 'url(#gc-m)' in pg.inner_html('.gc')),
            'joseph': ('.rs-card svg', lambda pg: pg.evaluate("[...document.querySelectorAll('.rs-card svg')].every(s => s.querySelectorAll('g,path[stroke=\"#6a4426\"]').length > 0)")),
            'daniel': ('.dn-l svg', lambda pg: pg.locator('.dn-l svg').count() == 3),
        }
        for wid, (sel, ok) in checks.items():
            with self.subTest(world=wid):
                pg = self.open(1600, 900, motion='reduce')
                self.enter(pg, IDS.index(wid))
                pg.wait_for_selector(sel, timeout=20000)
                self.assertTrue(ok(pg), wid)
                pg.set_viewport_size({'width': 390, 'height': 844})
                self.assertLessEqual(pg.evaluate('document.documentElement.scrollWidth'), 390, wid)
                self.assertEqual(self.errors, [])
                self.ctx.close()
                self.ctx = self.browser.new_context()


if __name__ == '__main__':
    unittest.main()
