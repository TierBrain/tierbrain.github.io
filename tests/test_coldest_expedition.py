"""Coldest Answer: Bram's Expedition, the solo adventure.
Nine regions of four short stages, snowflakes for each stage, the region twists and Cuthbert in the Ice Palace.
Also checks Bram's look (earmuffs and a striped scarf, not the old red hat) wherever the penguin is drawn."""
import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import subprocess
import threading
import unittest
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / 'coldest-answer.html'
EXP = ROOT / 'coldest-expedition.js'
SCENES = ROOT / 'coldest-scenes.js'
PLAY = ROOT / 'coldest-play.html'


def text(p):
    return p.read_text(encoding='utf-8')


def node_eval(src):
    node = shutil.which('node')
    if not node:
        raise unittest.SkipTest('Node is not installed')
    return json.loads(subprocess.run([node, '-e', src], check=True, capture_output=True, text=True).stdout)


def expedition():
    return node_eval("global.window={};require(%s);const E=window.ColdExpedition;"
                     "process.stdout.write(JSON.stringify({R:E.REGIONS,S:E.SHELVES,f:[0,.1,.35,.6,1].map(E.flakesFor),say:E.SAY}));" % json.dumps(str(EXP)))


def bank():
    return node_eval("global.window={};require(%s);process.stdout.write(JSON.stringify(window.COLD_BANK));" % json.dumps(str(ROOT / 'coldest-bank.js')))


def qhash(q):
    """The page's hash of a question's wording: 31-based over UTF-16 code units, base 36."""
    b = q.encode('utf-16-le'); x = 0
    for i in range(0, len(b), 2):
        x = (x * 31 + int.from_bytes(b[i:i + 2], 'little')) & 0xffffffff
    digits, out = '0123456789abcdefghijklmnopqrstuvwxyz', ''
    while True:
        out = digits[x % 36] + out; x //= 36
        if not x:
            return out


class ExpeditionDataTests(unittest.TestCase):
    def test_nine_regions_with_meltdown_before_absolute_zero_and_the_palace_last(self):
        E = expedition()
        names = [r['name'] for r in E['R']]
        self.assertEqual(names, ['Frost Line', 'Frozen Lake', 'Blizzard Pass', 'Glacier Library', 'Aurora Observatory',
                                 'Ice Caves', 'Meltdown', 'Absolute Zero', 'Ice Palace'])
        twists = {r['name']: r.get('twist') for r in E['R']}
        self.assertEqual(twists['Blizzard Pass'], 'snow'); self.assertEqual(twists['Aurora Observatory'], 'swap')
        self.assertEqual(twists['Meltdown'], 'melt'); self.assertEqual(twists['Glacier Library'], 'shelf')
        self.assertTrue(E['R'][-1].get('boss'))
        scenes = text(SCENES)
        for r in E['R']:
            self.assertRegex(scenes, r'\b%s: \{ D:' % r['scene'], r['name'])

    def test_snowflakes_rise_with_skill(self):
        self.assertEqual(expedition()['f'], [0, 1, 2, 3, 3])

    def test_every_library_shelf_is_real_on_topic_and_well_stocked(self):
        by_hash = {qhash(x['q']): x for x in bank()}
        for shelf in expedition()['S']:
            self.assertGreaterEqual(len(set(shelf['h'])), 12, shelf['name'])
            for h in shelf['h']:
                self.assertIn(h, by_hash, shelf['name'])
                self.assertIn(by_hash[h]['t'], (2, 3), shelf['name'])

    def test_the_expedition_file_holds_no_questions_or_answers(self):
        js = text(EXP)
        for x in bank():
            self.assertNotIn(x['q'], js)
        for marker in ('fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'document.cookie', 'localStorage'):
            self.assertNotIn(marker, js, marker)

    def test_copy_is_british_with_no_em_dashes(self):
        js = text(EXP)
        self.assertNotIn('—', js)
        for us in (' color', 'favorite', ' center', 'organize'):
            self.assertNotIn(us, js)
        self.assertIn('Cuthbert', js)
        self.assertIn('<script src="coldest-expedition.js"></script>', text(PAGE))


class ExpeditionStoryTests(unittest.TestCase):
    def test_the_story_has_its_scenes(self):
        scenes = text(SCENES)
        for kind in ('setoff', 'blizzard', 'library', 'observatory', 'interlude', 'palace', 'crowned'):
            self.assertRegex(scenes, r'\b%s: \{ D:' % kind, kind)
            self.assertRegex(text(PAGE), r'\b%s\(\)\{' % kind, 'a sound for ' + kind)

    def test_cuthbert_writes_the_letter_and_has_a_last_stand(self):
        say = expedition()['say']
        self.assertIn('Cuthbert', say['letter'])
        self.assertTrue(say['final'])
        self.assertEqual(len(say['map']), 10)


class BramsLookTests(unittest.TestCase):
    def test_bram_wears_earmuffs_and_a_striped_scarf_everywhere(self):
        for p in (PAGE, PLAY, SCENES):
            src = text(p)
            for red in ('#d63d3d', '#b92f2f'):
                self.assertNotIn(red, src, '%s still has the old red hat or scarf' % p.name)
            self.assertIn('#2b4f93', src, p.name)
            self.assertIn('#9fdcff', src, p.name)

    def test_the_penguin_is_called_bram_not_pip_in_comments(self):
        for p in (PAGE, SCENES):
            self.assertIsNone(re.search(r'\bPip\b', text(p)), p.name)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


COLDEST_KEY = "(() => { const R = ColdGame.state(), Q = R.list[R.i]; return Q.opts.findIndex(o => o.c === 10); })()"


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class ExpeditionBrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(_Quiet, directory=str(ROOT)))
        cls.base = 'http://127.0.0.1:%d/' % cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
        cls.browser = cls.pw.chromium.launch(**({'executable_path': exe} if exe else {}))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.shutdown(); cls.server.server_close()

    def open(self, w=390, h=844, clock=False, progress=None):
        ctx = self.browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        self.addCleanup(ctx.close)
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        if clock:
            pg.clock.install()
        if progress is not None:
            pg.add_init_script("localStorage.setItem('tb-cold-exp', %s)" % json.dumps(json.dumps({'f': progress})))
        pg.goto(self.base + 'coldest-answer.html')
        return pg, errors

    def pick_coldest(self, pg):
        pg.wait_for_selector('#opts .opt:not([disabled])')
        k = pg.evaluate(COLDEST_KEY)
        b = pg.locator('#opts .opt[data-k="%d"]' % k)
        if 'snowed' in (b.get_attribute('class') or ''):
            b.click()
        b.click()
        pg.wait_for_selector('#nextBtn:not([hidden])')
        pg.click('#nextBtn')

    def test_only_solo_players_see_the_expedition(self):
        pg, errors = self.open()
        self.assertTrue(pg.is_visible('#expBtn'))
        pg.click('[data-who="teams"]')
        self.assertFalse(pg.is_visible('#expBtn'))
        pg.click('[data-who="solo"]')
        self.assertEqual(pg.text_content('#expTallyBtn'), 'New')
        self.assertEqual(errors, [])

    def test_a_first_stage_earns_snowflakes_saves_them_and_opens_the_next(self):
        pg, errors = self.open()
        pg.click('#expBtn')
        pg.wait_for_selector('#exped:not([hidden])')
        self.assertEqual(pg.locator('.exnode.locked').count(), 8)
        self.assertTrue(pg.is_disabled('.exstage[data-s="1"]'))
        pg.click('.exstage[data-s="0"]')
        for _ in range(3):
            self.pick_coldest(pg)
        pg.wait_for_selector('#end:not([hidden])')
        self.assertEqual(pg.text_content('#rating'), 'Three snowflakes')
        self.assertEqual(pg.locator('#endFlakes .on').count(), 3)
        self.assertEqual(pg.text_content('#againBtn'), 'Next stage')
        self.assertEqual(pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp')).f"), {'frost-0': 3})
        pg.click('#menuBtn')
        pg.wait_for_selector('#exped:not([hidden])')
        self.assertFalse(pg.is_disabled('.exstage[data-s="1"]'))
        self.assertIn('3 of 108 snowflakes', pg.text_content('#expTally'))
        self.assertLessEqual(pg.evaluate('document.documentElement.scrollWidth'), 390)
        self.assertEqual(errors, [])

    def test_a_too_warm_stage_does_not_pass(self):
        pg, errors = self.open()
        pg.evaluate('ColdGame.exp.start(0, 0)')
        for _ in range(3):
            pg.wait_for_selector('#opts .opt:not([disabled])')
            k = pg.evaluate("ColdGame.state().list[ColdGame.state().i].opts.findIndex(o => o.c === 0)")
            pg.locator('#opts .opt[data-k="%d"]' % k).click()
            pg.wait_for_selector('#nextBtn:not([hidden])'); pg.click('#nextBtn')
        pg.wait_for_selector('#end:not([hidden])')
        self.assertEqual(pg.text_content('#rating'), 'Too warm to pass')
        self.assertEqual(pg.text_content('#againBtn'), 'Try again')
        self.assertEqual(pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp') || '{\"f\":{}}').f"), {})
        self.assertEqual(errors, [])

    def test_blizzard_pass_snow_is_brushed_off_before_a_pick(self):
        pg, errors = self.open()
        pg.evaluate('ColdGame.exp.start(2, 0)')
        pg.wait_for_selector('#opts .opt.snowed')
        n = pg.locator('#opts .opt').count()
        self.assertEqual(pg.locator('#opts .opt.snowed').count(), n)
        first = pg.locator('#opts .opt').first
        first.click()
        self.assertNotIn('snowed', first.get_attribute('class'))
        self.assertEqual(pg.evaluate('ColdGame.state().picks.length'), 0, 'brushing is not a pick')
        first.click()
        pg.wait_for_selector('#nextBtn:not([hidden])')
        self.assertEqual(pg.evaluate('ColdGame.state().picks.length'), 1)
        self.assertEqual(pg.locator('#opts .opt.snowed').count(), 0, 'the reveal clears the snow')
        self.assertEqual(errors, [])

    def test_aurora_answers_swap_and_number_keys_follow_the_screen(self):
        pg, errors = self.open(clock=True)
        pg.evaluate('ColdGame.exp.start(4, 0)')
        pg.wait_for_selector('#opts .opt')
        before = pg.eval_on_selector_all('#opts .opt', 'bs => bs.map(b => b.dataset.k)')
        pg.clock.run_for(4300)
        after = pg.eval_on_selector_all('#opts .opt', 'bs => bs.map(b => b.dataset.k)')
        self.assertNotEqual(before, after)
        self.assertEqual(sorted(before), sorted(after))
        self.assertEqual(pg.eval_on_selector_all('#opts .opt .key', 'ks => ks.map(k => k.textContent)'), [str(i + 1) for i in range(len(after))])
        pg.keyboard.press('1')
        pg.wait_for_selector('#nextBtn:not([hidden])')
        k = int(after[0])
        chosen = pg.evaluate('ColdGame.state().chosen[0]')
        self.assertEqual(chosen, pg.evaluate('ColdGame.state().list[0].opts[%d].text' % k))
        self.assertIn('mine', pg.locator('#opts .opt').first.get_attribute('class'), 'the pick is marked where it sits')
        self.assertEqual(errors, [])

    def test_meltdown_melts_the_coldest_answers_first(self):
        pg, errors = self.open(clock=True)
        pg.evaluate('ColdGame.exp.start(6, 0)')
        pg.wait_for_selector('#meltBar:not([hidden])')
        order = pg.evaluate("ColdGame.state().list[0].opts.map((o, k) => [o.c, k]).sort((a, b) => b[0] - a[0]).map(x => x[1])")
        pg.clock.run_for(6200)
        self.assertEqual(pg.eval_on_selector_all('#opts .opt.melted', 'bs => bs.map(b => +b.dataset.k)'), [order[0]])
        self.assertTrue(pg.is_disabled('#opts .opt[data-k="%d"]' % order[0]))
        pg.clock.run_for(4100)
        self.assertEqual(sorted(pg.eval_on_selector_all('#opts .opt.melted', 'bs => bs.map(b => +b.dataset.k)')), sorted(order[:2]))
        pg.clock.run_for(20000)
        self.assertLessEqual(pg.locator('#opts .opt:not(.melted)').count(), 6)
        self.assertGreaterEqual(pg.locator('#opts .opt:not(.melted)').count(), 2, 'two answers always survive')
        self.assertEqual(errors, [])

    def test_glacier_library_shelves_keep_to_their_subject(self):
        pg, errors = self.open()
        shelves = expedition()['S']
        for s in range(4):
            pg.evaluate('ColdGame.exp.start(3, %d)' % s)
            pg.wait_for_selector('#opts .opt')
            hs = pg.evaluate('ColdGame.state().list.map(q => ColdGame.exp.hash(q.q))')
            self.assertEqual(len(hs), 3)
            self.assertTrue(set(hs) <= set(shelves[s]['h']), shelves[s]['name'])
        self.assertEqual(errors, [])

    def test_the_ice_palace_sets_cuthberts_score_and_he_has_his_say(self):
        progress = {'%s-%d' % (r, s): 2 for r in ('frost', 'lake', 'blizzard', 'library', 'aurora', 'caves', 'melt', 'zero') for s in range(4)}
        pg, errors = self.open(1280, 800, progress=progress)
        pg.click('#expBtn')
        pg.click('.exnode[data-r="8"]')
        self.assertIn('Ice Palace', pg.text_content('#exPanel h3'))
        pg.click('.exstage[data-s="0"]')
        pg.wait_for_selector('#opts .opt')
        target = pg.evaluate('ColdGame.state().exp.target')
        self.assertIn('Cuthbert’s score to beat: %d' % target, pg.text_content('#kick'))
        self.pick_coldest(pg)
        pg.evaluate("(() => { const R = ColdGame.state(), Q = R.list[R.i]; document.querySelector('#opts .opt[data-k=\"' + Q.opts.findIndex(o => o.c === 10) + '\"]').click(); })()")
        pg.wait_for_selector('#verdict .cuthsay')
        self.assertIn('Cuthbert:', pg.text_content('#verdict .cuthsay'))
        pg.click('#nextBtn')
        self.pick_coldest(pg)
        pg.wait_for_selector('#end:not([hidden])')
        self.assertIn('Cuthbert’s score: %d' % target, pg.text_content('#stats'))
        self.assertIn('says Cuthbert', pg.text_content('#rline'))
        self.assertEqual(pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp')).f['palace-0']"), 3)
        self.assertEqual(errors, [])

    def test_locked_regions_explain_how_to_open_them(self):
        pg, errors = self.open()
        pg.click('#expBtn')
        pg.click('.exnode[data-r="6"]')
        self.assertIn('Clear every stage of Ice Caves', pg.text_content('#exPanel'))
        self.assertEqual(pg.locator('#exPanel .exstage[disabled]').count(), 4)
        self.assertEqual(errors, [])

    def test_the_story_scenes_are_remembered_once_seen(self):
        pg, errors = self.open()
        pg.evaluate('ColdGame.exp.start(0, 0)')
        pg.wait_for_selector('#opts .opt')
        seen = pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp')).i")
        self.assertEqual(seen, {'setoff': 1, 'frost': 1})
        self.assertEqual(errors, [])

    def test_leaving_a_stage_goes_back_to_the_map_and_saves_nothing(self):
        pg, errors = self.open()
        pg.evaluate('ColdGame.exp.start(0, 0)')
        pg.wait_for_selector('#exQuit:not([hidden])')
        pg.click('#exQuit')
        pg.wait_for_selector('#exped:not([hidden])')
        self.assertEqual(pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp')).f"), {})
        pg.click('#exBack'); pg.click('[data-mode="1"]'); pg.wait_for_selector('#opts .opt')
        self.assertTrue(pg.is_hidden('#exQuit'), 'no map button in the ordinary game')
        self.assertEqual(errors, [])

    def test_cuthberts_score_sits_by_yours_and_is_crossed_out_when_beaten(self):
        pg, errors = self.open()
        pg.evaluate('ColdGame.exp.start(8, 0)')
        pg.wait_for_selector('#cuthChip:not([hidden])')
        target = pg.evaluate('ColdGame.state().exp.target')
        self.assertIn('Cuthbert %d' % target, pg.text_content('#cuthChip'))
        for _ in range(3):
            if pg.locator('#end:not([hidden])').count():
                break
            self.pick_coldest(pg)
            if 'beaten' in (pg.get_attribute('#cuthChip', 'class') or ''):
                break
        self.assertIn('beaten', pg.get_attribute('#cuthChip', 'class'))
        self.assertEqual(errors, [])

    def test_bram_walks_to_a_newly_opened_region(self):
        ctx = self.browser.new_context(viewport={'width': 1280, 'height': 800})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        self.addCleanup(ctx.close)
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        prog = {'f': {'frost-%d' % s: 1 for s in range(4)}, 'i': {}, 'at': 0}
        pg.add_init_script("localStorage.setItem('tb-cold-exp', %s)" % json.dumps(json.dumps(prog)))
        pg.goto(self.base + 'coldest-answer.html')
        pg.click('#expBtn')
        self.assertEqual(pg.locator('.exbram.walking').count(), 1)
        self.assertEqual(pg.locator('.exart .trail.fresh').count(), 1)
        self.assertEqual(pg.locator('.exnode.fresh').get_attribute('data-r'), '1')
        self.assertEqual(pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp')).at"), 1)
        pg.click('#exBack'); pg.click('#expBtn')
        self.assertEqual(pg.locator('.exbram.walking').count(), 0, 'he only walks once')
        self.assertEqual(errors, [])

    def test_the_map_has_a_way_out_at_the_top(self):
        pg, errors = self.open()
        pg.click('#expBtn')
        box = pg.locator('#exBackTop').bounding_box()
        self.assertLess(box['y'] + box['height'], 844, 'visible without scrolling on a phone')
        pg.click('#exBackTop')
        pg.wait_for_selector('#title:not([hidden])')
        self.assertEqual(errors, [])

    def test_starting_again_takes_two_taps_and_wipes_the_snowflakes(self):
        pg, errors = self.open()
        pg.click('#expBtn')
        self.assertTrue(pg.is_hidden('#exReset'), 'nothing to wipe yet')
        pg.click('#exBack')
        pg.evaluate("localStorage.setItem('tb-cold-exp', JSON.stringify({f: {'frost-0': 3, 'frost-1': 2}, i: {setoff: 1, frost: 1}, at: 0}))")
        pg.reload(); pg.click('#expBtn')
        pg.click('#exReset')
        self.assertIn('Tap again', pg.text_content('#exReset'))
        self.assertEqual(pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp')).f"), {'frost-0': 3, 'frost-1': 2}, 'one tap wipes nothing')
        pg.click('#exReset')
        saved = pg.evaluate("JSON.parse(localStorage.getItem('tb-cold-exp'))")
        self.assertEqual(saved['f'], {}); self.assertEqual(saved['i'], {})
        self.assertIn('0 of 108 snowflakes', pg.text_content('#expTally'))
        self.assertTrue(pg.is_hidden('#exReset'))
        self.assertTrue(pg.is_disabled('.exstage[data-s="1"]'))
        self.assertEqual(errors, [])

    def test_the_end_screen_buttons_go_back_to_normal_after_the_expedition(self):
        pg, errors = self.open()
        pg.evaluate('ColdGame.exp.start(0, 0)')
        for _ in range(3):
            self.pick_coldest(pg)
        pg.wait_for_selector('#end:not([hidden])')
        pg.click('#menuBtn'); pg.click('#exBack')
        pg.click('[data-mode="1"]')
        while not pg.locator('#end:not([hidden])').count():
            pg.wait_for_selector('#opts .opt:not([disabled])'); pg.keyboard.press('1')
            pg.wait_for_selector('#nextBtn:not([hidden])'); pg.click('#nextBtn')
        self.assertEqual(pg.text_content('#againBtn'), 'Play again')
        self.assertEqual(pg.text_content('#menuBtn'), 'Choose a level')
        self.assertTrue(pg.is_hidden('#endFlakes'))
        self.assertEqual(errors, [])


if __name__ == '__main__':
    unittest.main()
