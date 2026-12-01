"""Tester feedback, December: fixes shared by Ten Lanterns and Twelve Lamps.

The result card's "+N" includes the lantern or lamp bonus; leaving or restarting asks on the page, not in a
browser pop-up; a status line after a miss keeps the right answer; Twelve Lamps intros wait for a tap and its
second chance says what it is; the big top's bunting and Rome's birds keep clear of the title; three questions
no longer give their answers away.
"""
import functools
import http.server
import os
import re
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = ('ten-lanterns.html', 'twelve-lamps.html')


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


class FeedbackFiles(unittest.TestCase):
    def assertIn(self, member, container, msg=None):
        if member not in container:
            self.fail(msg or '%r not found' % (member,))

    def assertNotIn(self, member, container, msg=None):
        if member in container:
            self.fail(msg or '%r should not be there' % (member,))

    def test_no_browser_pop_ups_and_the_card_comes_before_the_script(self):
        for page in PAGES:
            html = text(page)
            self.assertNotIn('window.confirm', html, page)
            self.assertNotIn('confirmLeave(', html, page)
            self.assertIn('function askFirst(head, text, yes, no, go)', html, page)
            card, script = html.index('<div id="sure" hidden role="dialog"'), html.index("function askFirst(")
            self.assertLess(card, script, page + ': the card must exist before the script looks for it')

    def test_the_result_card_counts_the_bonus(self):
        for page, word in (('ten-lanterns.html', 'lantern'), ('twelve-lamps.html', 'lamp')):
            html = text(page)
            self.assertIn('if (bonus) tally[taker] = (tally[taker] || 0) + bonus;', html, page)
            self.assertIn("' <small>with ' + bonus + ' for the %s</small>'" % word, html, page)

    def test_a_status_after_a_miss_keeps_the_answer(self):
        for page in PAGES:
            self.assertIn("m.indexOf('The answer: ')", text(page), page)

    def test_leaving_a_round_closes_at_once(self):
        for page in PAGES:
            self.assertIn("{ duration: open ? 1050 : 650, easing: open ? 'cubic-bezier(.65,0,.25,1)' : 'cubic-bezier(.3,0,.25,1)' }", text(page), page)

    def test_shared_scores_are_said_plainly(self):
        self.assertIn('The whole party shares one score; for separate scores, choose Versus.', text('ten-lanterns.html'))
        self.assertIn('The whole room shares one score; for separate scores, choose Versus.', text('twelve-lamps.html'))

    def test_ten_lanterns_tour_length_and_the_manor_scores(self):
        html, rounds = text('ten-lanterns.html'), text('ten-lanterns-rounds.js')
        self.assertIn("'All ten worlds, about 15 min'", html)
        self.assertNotIn('about 20 min', html)
        self.assertIn('5 points for each right answer', rounds)
        self.assertIn("' for the answers, ' + 15 * c.mult + ' for the flame'", rounds)

    def test_ten_lanterns_scenery_keeps_clear_of_the_title(self):
        html, worlds = text('ten-lanterns.html'), text('ten-lanterns-worlds.js')
        self.assertIn('#round:not(.intro) .tlw-bigtop .bunting{opacity:.12}', html)
        rome = worlds[worlds.index('WORLDS.rome'):worlds.index('WORLDS.submarine')]
        ys = [float(y) for y in re.findall(r"flier\(\d+, (\d+)", rome)]
        self.assertEqual(len(ys), 3)
        self.assertTrue(all(y >= 240 for y in ys), 'the birds fly below the title and the rule')

    def test_the_cave_line_goes_once_the_question_is_lit(self):
        html = text('ten-lanterns.html')
        self.assertIn("$('rStage').classList.toggle('lit', w.shown >= w.n)", html)
        self.assertIn('#rStage.lit .rs-torch small{opacity:0}', html)

    def test_three_questions_no_longer_give_themselves_away(self):
        q = text('questions.js')
        self.assertNotIn("Which famous cube puzzle was invented by Erno Rubik?", q)
        self.assertNotIn("Which English city is famous for its Roman baths?", q)
        bulb = re.search(r'\{q:"Which inventor is famous for the practical electric light bulb\?"[^}]*\}', q).group(0)
        self.assertNotIn('Swan', bulb, 'Joseph Swan has a fair claim in Britain, so he cannot be a wrong answer')
        for line in q.splitlines():
            m = re.search(r'\{q:"([^"]*)", correct:"([^"]*)"', line)
            if m and m.group(2) in ('Erno Rubik', 'Bath') and ('Rubik' in m.group(1) or 'Somerset' in m.group(1)):
                self.assertNotIn(m.group(2).lower(), m.group(1).lower(), line)

    def test_twelve_lamps_intros_and_second_chance(self):
        html, games = text('twelve-lamps.html'), text('twelve-lamps-games.js')
        self.assertIn('if (S.auto) introT = setTimeout(endIntro, STILL ? 1500 : first ? 11000 : 3500);', html)
        self.assertIn('#round.intro.first #rTale{max-width:calc(30ch + 2.6em)', html)
        self.assertIn('#rStage svg text{paint-order:stroke', html)
        self.assertIn('<b>Second chance.</b> Three easier questions, one at a time. Two right answers light the lamp.', games)

    def test_versions_move_on(self):
        tl, lamps = text('ten-lanterns.html'), text('twelve-lamps.html')
        for name, v in (('questions.js', 10), ('ten-lanterns-worlds.js', 5), ('ten-lanterns-rounds.js', 5)):
            got = int(re.search(re.escape(name) + r'\?v=(\d+)', tl).group(1))
            self.assertGreaterEqual(got, v, name)
        self.assertGreaterEqual(int(re.search(r'twelve-lamps-games\.js\?v=(\d+)', lamps).group(1)), 14)
        self.assertGreaterEqual(int(re.search(r'<div id="buildTag">Build (\d+)</div>', tl).group(1)), 10)
        self.assertGreaterEqual(int(re.search(r'<div id="buildTag">Build (\d+)</div>', lamps).group(1)), 23)

    def test_house_style(self):
        dash = chr(0x2014)
        for f in ('tests/test_lamps_lanterns_feedback.py',):
            self.assertNotIn(dash, text(f), f)


try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class FeedbackBrowser(unittest.TestCase):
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

    def open(self, page, motion='reduce'):
        self.ctx = self.browser.new_context(viewport={'width': 1366, 'height': 768}, reduced_motion=motion)
        self.ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
        pg = self.ctx.new_page()
        self.errors, self.dialogs = [], []
        pg.on('pageerror', lambda e: self.errors.append(str(e)))
        pg.on('dialog', lambda d: (self.dialogs.append(d.message), d.dismiss()))
        pg.goto(self.base + page)
        pg.wait_for_function('window.__tl && window.TL_ROUNDS')
        pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_function('window.__tl && window.TL_ROUNDS')
        self.page = pg
        return pg

    def tearDown(self):
        if getattr(self, 'ctx', None) is None:
            return
        ctx, self.ctx = self.ctx, None
        ctx.close()
        self.assertEqual(self.errors, [])
        self.assertEqual(self.dialogs, [], 'no browser pop-ups')

    def S(self, expr):
        return self.page.evaluate('(() => { const S = __tl.S, R = __tl.R; return ' + expr + '; })()')

    def begin_solo(self, auto='tap'):
        pg = self.page
        pg.click('#mode button[data-v="solo"]')
        if pg.locator('#settings').is_hidden():
            pg.click('#setBtn')
        pg.click('#style button[data-v="simple"]'); pg.click('#auto button[data-v="%s"]' % auto); pg.click('#timed button[data-v="relaxed"]')
        pg.click('#beginBtn')
        pg.wait_for_selector('#spinBtn:not([disabled])')

    def go_in(self, world):
        pg = self.page
        pg.evaluate('__tl.force(%d)' % world)
        pg.click('#spinBtn'); pg.wait_for_selector('#goBtn:visible'); pg.click('#goBtn')
        pg.wait_for_function("__tl.R && __tl.R.phase === 'intro'")

    def play_right(self):
        pg = self.page
        for _ in range(300):
            if pg.locator('#roundEnd').is_visible():
                return
            ph = self.S('R && R.phase')
            if ph == 'intro':
                pg.click('#round')
            elif ph == 'ask':
                pg.locator('#opts .opt').nth(self.S('R.q.opts.indexOf(R.q.correct)')).click()
            elif ph == 'next':
                pg.click('#nextBtn')
            else:
                pg.wait_for_timeout(40)
        raise AssertionError('the round did not finish')

    def test_the_result_card_adds_up(self):
        for page, word in (('ten-lanterns.html', 'lantern'), ('twelve-lamps.html', 'lamp')):
            with self.subTest(page=page):
                pg = self.open(page)
                self.begin_solo()
                self.go_in(1)
                self.play_right()
                pts = self.S('S.players[0].pts')
                tally = pg.inner_text('#roundTally')
                self.assertEqual(pts, 50, 'three right at 10, and 20 for lighting it')
                self.assertIn(': +50', tally)
                self.assertIn('with 20 for the ' + word, tally)
                self.tearDown()

    def test_quit_asks_on_the_page(self):
        for page in PAGES:
            with self.subTest(page=page):
                pg = self.open(page)
                self.begin_solo()
                pg.click('#quitBtn')
                self.assertTrue(pg.locator('#sure').is_visible())
                self.assertEqual(pg.inner_text('#sureHead'), 'Leave this game?')
                pg.click('#sureNo')
                self.assertTrue(pg.locator('#sure').is_hidden())
                self.assertTrue(pg.locator('#play').is_visible())
                pg.click('#quitBtn'); pg.keyboard.press('Escape')
                self.assertTrue(pg.locator('#sure').is_hidden())
                pg.click('#quitBtn'); pg.click('#sureYes')
                self.assertTrue(pg.locator('#setup').is_visible())
                # a saved game: Begin asks before starting over, on the page
                self.assertTrue(pg.locator('#resumeBox').is_visible())
                pg.click('#beginBtn')
                self.assertEqual(pg.inner_text('#sureHead'), 'Start a new game?')
                pg.click('#sureNo')
                self.assertTrue(pg.locator('#setup').is_visible())
                pg.click('#beginBtn'); pg.click('#sureYes')
                pg.wait_for_selector('#spinBtn:not([disabled])')
                self.tearDown()

    def test_twelve_lamps_intro_waits_for_a_tap(self):
        pg = self.open('twelve-lamps.html', motion='no-preference')
        self.begin_solo(auto='tap')
        self.go_in(2)
        pg.wait_for_timeout(6500)
        self.assertEqual(self.S('R.phase'), 'intro', 'the intro waits when the game moves on by tap')
        pg.click('#introHint')
        pg.wait_for_function("__tl.R.phase !== 'intro'")


if __name__ == '__main__':
    unittest.main()
