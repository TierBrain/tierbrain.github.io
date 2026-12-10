"""Coldest Answer, game 74: the quiz where the right answer scores nothing.
Solo, pass and play, teams on the TV, and phones as controllers through the isolated cold_private rooms."""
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

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / 'coldest-answer.html'
PLAY = ROOT / 'coldest-play.html'
MIGRATION = ROOT / 'supabase/migrations/20261208120000_secure_cold_rooms.sql'
ROLLBACK = ROOT / 'supabase/rollback/secure_cold_rooms.sql'


def text(p):
    return p.read_text(encoding='utf-8')


SOURCE = ROOT / 'scripts/coldest-bank-source.js'


def bank(path=ROOT / 'coldest-bank.js'):
    """Load a bank with Node, the way the page does (the served one decodes itself)."""
    node = shutil.which('node')
    if not node:
        raise unittest.SkipTest('Node is not installed')
    src = "global.window={};require(%s);process.stdout.write(JSON.stringify(window.COLD_BANK));" % json.dumps(str(path))
    return json.loads(subprocess.run([node, '-e', src], check=True, capture_output=True, text=True).stdout)


class ColdestPageTests(unittest.TestCase):
    def test_published_and_listed_once(self):
        html = text(PAGE)
        self.assertIn('<link rel="canonical" href="https://tierbrain.co/coldest-answer.html">', html)
        self.assertIn('<title>Coldest Answer | The quiz where wrong wins | TierBrain</title>', html)
        self.assertNotIn('noindex', html.lower())
        self.assertIn('<loc>https://tierbrain.co/coldest-answer.html</loc>', text(ROOT / 'sitemap.xml'))
        self.assertNotIn('coldest-play.html', text(ROOT / 'sitemap.xml'))
        home = text(ROOT / 'index.html')
        self.assertEqual(home.count('<a class="tc" href="coldest-answer.html" data-cat="game multiplayer" data-title="Coldest Answer"'), 1)
        multi = home[home.index('id="sec-multi"'):]
        self.assertLess(multi.index('coldest-answer.html'), multi.index('</section>'))

    def test_phone_page_is_not_indexed(self):
        play = text(PLAY)
        self.assertIn('<meta name="robots" content="noindex">', play)
        self.assertIn('<script src="js/cold-access.js"></script>', play)

    def test_own_files_and_shared_shell(self):
        html = text(PAGE)
        for name in ('coldest-bank.js', 'coldest-scenes.js', 'tb-shell.js'):
            self.assertIn('<script src="' + name, html)
            self.assertTrue((ROOT / name).is_file(), name)

    def test_uses_the_site_sound_switch(self):
        for p in (PAGE, PLAY):
            self.assertIn('window.tbSetMuted', text(p))

    def test_one_screen_play_loads_no_connection_code(self):
        html = text(PAGE)
        self.assertNotIn('<script src="vendor/supabase.js"', html)
        self.assertIn("loadScript('vendor/supabase.js')", html)
        for marker in ('fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'document.cookie'):
            self.assertNotIn(marker, html + text(ROOT / 'coldest-bank.js') + text(ROOT / 'coldest-scenes.js'), marker)

    def test_british_english_and_no_em_dashes(self):
        for p in (PAGE, PLAY, SOURCE, ROOT / 'coldest-scenes.js'):
            self.assertNotIn('—', text(p), p.name)
        words = text(PAGE) + text(SOURCE)
        for us in (' color ', 'favorite', ' center ', 'organize'):
            self.assertNotIn(us, words)


class ColdestBankTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.qs = bank()

    def test_the_bank_is_large_and_every_level_is_well_stocked(self):
        per = {t: sum(1 for q in self.qs if q['t'] == t) for t in (1, 2, 3, 4)}
        self.assertGreaterEqual(len(self.qs), 400)
        self.assertTrue(all(n >= 100 for n in per.values()), per)
        self.assertEqual(len({q['q'] for q in self.qs}), len(self.qs))

    def test_every_question_has_one_right_answer_and_one_coldest(self):
        need = {1: 4, 2: 5, 3: 6, 4: 8}
        for q in self.qs:
            with self.subTest(q=q['q']):
                if 'o' in q:
                    chills = [o[1] for o in q['o']]
                    self.assertEqual(len(chills), need[q['t']])
                    self.assertEqual(chills.count(0), 1)
                    self.assertEqual(chills.count(10), 1)
                    self.assertTrue(all(0 <= c <= 10 for c in chills))
                    self.assertTrue(all(o[2] for o in q['o']))
                    self.assertEqual(len({o[0] for o in q['o']}), len(q['o']))
                else:
                    self.assertEqual(len(q['d']) + 1, need[q['t']])
                    self.assertNotIn(q['n'], q['d'])
                    far = [abs(v - q['n']) for v in q['d']]
                    self.assertEqual(far.count(max(far)), 1, 'the coldest decoy must be unique')

    def test_the_served_bank_is_encoded_and_matches_the_source(self):
        served = text(ROOT / 'coldest-bank.js')
        for plain in ("'Canberra'", 'Wellington', 'Absolute zero', '"o":'):
            self.assertNotIn(plain, served)
        self.assertEqual(self.qs, bank(SOURCE))

    def test_number_questions_do_not_give_the_answer_away(self):
        # No decoy one either side of the answer, and no matching pair either side of it,
        # unless the options simply count along (0, 1, 2, 3...).
        for q in self.qs:
            if 'd' not in q:
                continue
            with self.subTest(q=q['q']):
                nums = sorted(q['d'] + [q['n']])
                run = all(b - a == 1 for a, b in zip(nums, nums[1:]))
                if run:
                    continue
                if q['k'] != 'y' and isinstance(q['n'], int) and abs(q['n']) > 2:
                    self.assertFalse([v for v in q['d'] if abs(v - q['n']) <= 1], 'a neighbour points to the answer')
                self.assertFalse([v for v in q['d'] if v < q['n'] and 2 * q['n'] - v in q['d']], 'a matching pair points to the answer')

    def test_easy_answers_are_on_topic(self):
        silly = ('watermelon', 'dachshund', 'moose', 'porridge oats', 'sloth', 'snooker', 'nile', 'helium', 'iron', 'drum', 'norway', 'bumblebee bat')
        for q in self.qs:
            if q['t'] == 1 and 'o' in q:
                cold = [o[0] for o in q['o'] if o[1] == 10][0]
                self.assertNotIn(cold.lower(), silly, q['q'])

    def test_harder_levels_have_no_joke_answers(self):
        # From Medium up the coldest answer is on topic: no food, pets or cartoon jokes.
        for q in self.qs:
            if q['t'] >= 2 and 'o' in q:
                cold = [o[0] for o in q['o'] if o[1] == 10][0]
                self.assertNotIn(cold.lower(), ('banana', 'porridge oats', 'dachshund', 'jam'), q['q'])


class ColdestCopyTests(unittest.TestCase):
    def test_the_right_answer_is_named_once(self):
        html = text(PAGE)
        self.assertIn("if (c === 10) also = `<b>Right answer:</b>", html)
        self.assertEqual(html.count('also += `<b>Right answer:</b>'), 0)

    def test_ratings_are_measured_against_a_blind_guess(self):
        html = text(PAGE)
        self.assertIn('const skillOf = (score, list) =>', html)
        self.assertIn('rate(skillOf(R.score, R.list))', html)

    def test_one_point_is_singular(self):
        self.assertIn("R.score === 1 ? 'point' : 'points'", text(PAGE))
        self.assertIn("myScore() === 1 ? '' : 's'", text(PAGE.with_name('coldest-play.html')))


class ColdestRoomTests(unittest.TestCase):
    def test_migration_is_isolated_and_signed_in_only(self):
        sql = text(MIGRATION)
        self.assertIn('CREATE SCHEMA cold_private;', sql)
        self.assertIn('REVOKE ALL ON SCHEMA cold_private FROM PUBLIC,anon,authenticated;', sql)
        self.assertEqual(sql.count('SECURITY DEFINER'), 12)
        self.assertEqual(len(re.findall(r"CREATE FUNCTION public\.cold_[a-z_]+\(", sql)), 12)
        self.assertEqual(sql.count("SET search_path=''"), sql.count('CREATE FUNCTION'))
        self.assertIn("EXECUTE pg_catalog.format('GRANT EXECUTE ON FUNCTION %s TO authenticated',f.signature);", sql)
        self.assertNotIn('TO anon', sql)

    def test_temperatures_and_picks_stay_hidden_until_the_round_closes(self):
        sql = text(MIGRATION)
        self.assertIn("'chills',CASE WHEN p.closed_at IS NOT NULL THEN pg_catalog.to_jsonb(p.chills) END", sql)
        self.assertIn("'picks',CASE WHEN p.closed_at IS NOT NULL THEN", sql)

    def test_scores_come_from_the_server(self):
        sql = text(MIGRATION)
        self.assertIn('count(*) OVER (PARTITION BY k.choice)', sql)
        html = text(PAGE)
        self.assertIn('serverPts && serverPts[q.p] != null ? serverPts[q.p]', html)

    def test_rollback_keeps_data_and_removes_access(self):
        sql = text(ROLLBACK)
        self.assertIn("p.proname LIKE 'cold\\_%'", sql)
        self.assertNotIn('DROP', sql.upper())

    def test_adapter_names_only_cold_functions(self):
        js = text(ROOT / 'js/cold-access.js')
        names = set(re.findall(r"'(cold_[a-z_]+)'", js))
        self.assertEqual(names, set(re.findall(r'CREATE FUNCTION public\.(cold_[a-z_]+)\(', text(MIGRATION))))
        self.assertIn("'Phone play is not switched on for this site yet. Play on one screen for now.'", js)


try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class ColdestBrowserTests(unittest.TestCase):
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

    def open(self, w=390, h=844):
        ctx = self.browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        self.addCleanup(ctx.close)
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(self.base + 'coldest-answer.html')
        return pg, errors

    def finish(self, pg, per_question):
        while True:
            pg.wait_for_function("!document.getElementById('end').hidden || !document.getElementById('hand').hidden"
                                 " || !!document.querySelector('#opts:not(.veiled) .opt:not([disabled])')", timeout=8000)
            if pg.locator('#end:not([hidden])').count():
                return
            per_question(pg)
            pg.wait_for_selector('#nextBtn:not([hidden])', timeout=8000)
            pg.keyboard.press('Enter')
            pg.wait_for_function("document.getElementById('nextBtn').hidden || !document.getElementById('end').hidden", timeout=8000)

    def test_solo_round_by_keyboard_scores_the_chills(self):
        pg, errors = self.open(320, 640)
        pg.click('[data-mode="2"]')
        self.finish(pg, lambda p: p.keyboard.press('1'))
        R = pg.evaluate('(() => { const R = ColdGame.state(); return { score: R.score, sum: R.party[0].picks.reduce((a, b) => a + b, 0), n: R.list.length }; })()')
        self.assertEqual(R['n'], 10)
        self.assertEqual(R['score'], R['sum'])
        self.assertRegex(pg.text_content('#final'), r'^\d+$')
        self.assertLessEqual(pg.evaluate('document.documentElement.scrollWidth'), 320)
        self.assertEqual(errors, [])

    def test_pass_and_play_shares_points_on_a_shared_answer(self):
        pg, errors = self.open()
        pg.click('[data-who="pass"]')
        pg.fill('input[data-i="0"]', 'Ama'); pg.fill('input[data-i="1"]', 'Ben')

        def both_pick_first(p):
            for _ in range(2):
                p.wait_for_selector('#hand:not([hidden])'); p.click('#handBtn'); p.locator('#opts .opt').nth(0).click()
        pg.click('[data-mode="1"]')
        self.finish(pg, both_pick_first)
        R = pg.evaluate('(() => { const R = ColdGame.state(); return R.party.map(p => ({ score: p.score, picks: p.picks })); })()')
        want = sum(-(-c // 2) for c in R[0]['picks'])
        self.assertEqual(R[0]['picks'], R[1]['picks'])
        self.assertEqual([p['score'] for p in R], [want, want])
        self.assertEqual(pg.locator('#rank > div').count(), 2)
        self.assertIn('draw', pg.text_content('#rating').lower())
        self.assertEqual(errors, [])

    def test_teams_take_turns_and_thin_ice_is_used_once(self):
        pg, errors = self.open(1366, 768)
        pg.click('[data-who="teams"]')
        seen = []

        def pick(p):
            seen.append(p.text_content('#kick').split(':')[0])
            if p.locator('#thinRow:not([hidden])').count():
                p.click('#thinBtn')
            p.keyboard.press('2')
        pg.click('[data-mode="3"]')
        self.finish(pg, pick)
        self.assertEqual(len(seen), 10)
        self.assertEqual(seen[:4], ['Penguins', 'Polar Bears', 'Penguins', 'Polar Bears'])
        self.assertEqual(pg.evaluate('ColdGame.state().party.map(p => p.thin)'), [False, False])
        self.assertEqual(errors, [])

    def test_pass_and_play_names_the_best_effort_when_nobody_finds_the_coldest(self):
        pg, errors = self.open()
        pg.click('[data-who="pass"]')
        pg.click('[data-mode="1"]')
        for _ in range(2):
            pg.wait_for_selector('#hand:not([hidden])'); pg.click('#handBtn')
            k = pg.evaluate("ColdGame.state().list[0].opts.findIndex(o => o.c > 0 && o.c < 10)")
            pg.locator('#opts .opt').nth(k).click()
        pg.wait_for_selector('#nextBtn:not([hidden])')
        head = pg.text_content('#verdict strong')
        self.assertTrue(head.startswith('Nobody found the coldest answer. Best effort:'), head)
        self.assertEqual(errors, [])

    def test_the_big_freeze_says_how_many_questions(self):
        pg, errors = self.open()
        self.assertTrue(pg.text_content('#freezeLine').startswith('Twelve questions'))
        pg.click('[data-who="teams"]')
        self.assertTrue(pg.text_content('#freezeLine').startswith('Sixteen questions'))
        self.assertEqual(pg.text_content('#bestFreeze'), '16 questions')
        self.assertEqual(errors, [])

    def test_the_timer_runs_out_into_a_blank_not_a_crash(self):
        ctx = self.browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        self.addCleanup(ctx.close)
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.clock.install()
        pg.goto(self.base + 'coldest-answer.html')
        pg.click('[data-mode="1"]')
        pg.wait_for_selector('#tbar:not([hidden])')
        pg.clock.run_for(21000)
        pg.wait_for_selector('#nextBtn:not([hidden])')
        self.assertIn('Time’s up', pg.text_content('#verdict'))
        self.assertEqual(pg.evaluate('ColdGame.state().picks'), [None])
        self.assertEqual(errors, [])

    def test_on_a_phone_the_answers_come_before_the_penguin(self):
        pg, errors = self.open(390, 844)
        pg.click('[data-mode="4"]')
        pg.wait_for_selector('#opts .opt')
        last = pg.locator('#opts .opt').last.bounding_box()
        gauge = pg.locator('.gauge').bounding_box()
        self.assertLess(last['y'] + last['height'], 844, 'all eight answers fit without scrolling')
        self.assertGreater(gauge['y'], last['y'])
        sound = pg.locator('#soundBtn').bounding_box()
        self.assertLessEqual(sound['x'] + sound['width'], 390, 'all three header buttons stay on screen')
        self.assertEqual(errors, [])

    def test_phones_without_the_room_type_say_so(self):
        # Until the migration is applied, Supabase answers that the functions do not exist.
        stub = ("window.supabase={createClient(){return{auth:{async getSession(){return{data:{session:{user:{id:'u'}}},error:null}},"
                "async signInAnonymously(){return{data:{},error:null}},async getUser(){return{data:{user:{id:'u'}},error:null}}},"
                "async rpc(){return{data:null,status:404,error:{code:'PGRST202',message:'Could not find the function public.cold_create_room'}}}}}};")
        pg, errors = self.open()
        pg.route('**/vendor/supabase.js', lambda r: r.fulfill(status=200, body=stub, content_type='text/javascript'))
        pg.click('[data-who="phones"]'); pg.click('[data-mode="freeze"]')
        pg.wait_for_function("document.getElementById('lobbyMsg').textContent.includes('not switched on')", timeout=8000)
        self.assertTrue(pg.is_disabled('#beginBtn'))
        pg.click('#lobbyBack')
        self.assertTrue(pg.is_visible('#title'))
        self.assertEqual(errors, [])


if __name__ == '__main__':
    unittest.main()
