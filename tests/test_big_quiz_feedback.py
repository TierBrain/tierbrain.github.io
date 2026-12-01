"""Tester feedback on The Big Quiz, December.

Questions show on phones by default with a countdown; the show moves on between rounds by itself; a stale
saved room opens a fresh one; New room asks on the page; one browser cannot quietly become two players; the
end screen always gives a team total; the buzzer gives a verdict; Five Clues explains its points; the round
once called Fill the Gap is honestly named Gaps and Riddles; loose questions are tightened.

The browser checks use tests/fixtures/big-quiz-fake-server.js, an offline stand-in for the room server, so
nothing here reaches the real backend.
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
FAKE = ROOT / 'tests' / 'fixtures' / 'big-quiz-fake-server.js'


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


class BigQuizFeedbackFiles(unittest.TestCase):
    def assertIn(self, member, container, msg=None):
        if member not in container:
            self.fail(msg or '%r not found' % (member,))

    def assertNotIn(self, member, container, msg=None):
        if member in container:
            self.fail(msg or '%r should not be there' % (member,))

    def test_questions_show_on_phones_unless_the_host_turns_them_off(self):
        host = text('show-gen.html')
        self.assertIn("let LIVE=localStorage.getItem(LIVE_KEY)!=='0';", host)
        self.assertIn('Questions on phones</label>', host)
        self.assertNotIn('Living-room', host)

    def test_the_show_moves_on_between_rounds(self):
        host = text('show-gen.html')
        self.assertIn('ROUND_BREAK=15000', host)
        self.assertIn("else if(G.phase==='round_scores'&&G.nextAt){ if(now>=G.nextAt) goNextRound(); else renderBreak(now); }", host)
        self.assertIn("$('nextRoundBtn').addEventListener('click', goNextRound);", host)
        self.assertIn("function goNextRound(){ if(access.busy()||G.phase!=='round_scores')return;", host)

    def test_new_room_and_stale_rooms(self):
        host = text('show-gen.html')
        self.assertNotIn("confirm('Start a brand-new room?", host)
        self.assertIn('<div id="sure" hidden role="dialog"', host)
        self.assertIn("if(!(e&&(e.code==='42501'||e.status===403)))throw e;", host)
        self.assertIn('Your last room had expired, so here is a new one.', host)

    def test_rounds_rules_and_closing_words(self):
        host = text('show-gen.html')
        self.assertIn("verse:{title:'Gaps and Riddles'", host)
        self.assertNotIn('Fill the Gap', host)
        self.assertIn('5 points on the first clue, one less with each new clue. Early clues can fit more than one answer.', host)
        self.assertIn("if($('fcAns')) $('fcAns').textContent='0';", host)
        closers = re.findall(r"text:'([^']*)'\}", host[host.index('const CLOSERS={'):host.index('const CLOSE_LINES')])
        lines = re.findall(r"'([^']*)'", host[host.index('const CLOSE_LINES=['):].split('];', 1)[0])
        footer = 'Thanks for coming. See you next time!'
        self.assertIn(footer, host)
        for c in closers:
            self.assertNotIn('see you next time', c.lower(), 'the closing words must not repeat the footer')
        for line in lines:
            self.assertNotIn(line, closers)
            self.assertNotIn('see you next time', line.lower())

    def test_the_rules_get_their_full_reading_time_after_the_cutscene(self):
        host = text('show-gen.html')
        self.assertIn("function rulesTime(rules){ return Math.max(INTRO, Math.round(String(rules||'').split(/\\s+/).length*180)); }", host)
        self.assertIn("BQStage.roundBreak(meta.title, ptr, function(){ if(G.ptr===ptr&&G.phase==='round_intro') G.introUntil=Date.now()+rulesTime(meta.rules); });", host)
        self.assertIn("roundBreak: function(title, ptr, done){ playScene('break', { round:'Round ' + (ptr + 1), name:title }, done); }", host)
        self.assertIn('#opsToggle{display:none; position:fixed; top:14px; right:14px;', host)

    def test_loose_questions(self):
        host, q = text('show-gen.html'), text('questions.js')
        self.assertIn("text:'When in Rome, do as the {b} do.', answer:'Romans', wrong:['Greeks','kings','wise']", host)
        olympics = re.search(r"\{answer:'The Olympics'[^}]*\}", host).group(0)
        self.assertIn("clues:['I am one of the world’s biggest sporting events.','I happen every four years.'", olympics)
        self.assertNotIn('has no sugar', q)
        self.assertNotIn('How do fairy tales often end?', q)
        self.assertIn('questions.js?v=11', host)

    def test_listings_use_the_new_round_name(self):
        for name in ('index.html', 'packs.html', 'apply-metadata.py'):
            body = text(name)
            self.assertIn('Rapid-Fire, Gaps and Riddles, Five Clues', body, name)

    def test_phone_changes(self):
        phone = text('play-gen.html')
        self.assertIn('function questionClock(wrap,hint)', phone)
        self.assertIn('function sameBrowser(code,member)', phone)
        self.assertIn('const already=await access.membership(code);', phone)
        self.assertIn("else if(_solo){ team=", phone)
        self.assertIn("else if(record&&record.choice!==c){ v.className='pa-bad';", phone)

    def test_house_style(self):
        dash = chr(0x2014)
        for name in ('tests/test_big_quiz_feedback.py', 'tests/fixtures/big-quiz-fake-server.js'):
            self.assertNotIn(dash, text(name), name)
        diffable = text('show-gen.html') + text('play-gen.html')
        for phrase in ('Questions on phones', 'Gaps and Riddles', 'This browser is already in this game as'):
            self.assertIn(phrase, diffable)


try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


HOST_INIT = ("localStorage.setItem('cv_qpr_gen','2');localStorage.setItem('cv_rounds_gen','4');"
             "localStorage.setItem('cv_pick_gen','random');localStorage.setItem('tb-cutscenes-quiz','0');")


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class BigQuizFeedbackBrowser(unittest.TestCase):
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

    def setUp(self):
        self.ctx = self.browser.new_context(viewport={'width': 1366, 'height': 768})
        fake = FAKE.read_text(encoding='utf-8')

        def route(r):
            url = r.request.url
            if not url.startswith(self.base):
                return r.abort()
            if url.split('?')[0].endswith('/js/big-quiz-access.js'):
                return r.fulfill(status=200, body=fake, content_type='text/javascript')
            return r.continue_()
        self.ctx.route('**/*', route)
        self.errors, self.dialogs = [], []

    def tearDown(self):
        self.ctx.close()
        self.assertEqual(self.errors, [])
        self.assertEqual(self.dialogs, [], 'no browser pop-ups')

    def page(self, path, init='', phone=False):
        pg = self.ctx.new_page()
        if phone:
            pg.set_viewport_size({'width': 390, 'height': 844})
        pg.on('pageerror', lambda e: self.errors.append('%s: %s' % (path, e)))
        pg.on('dialog', lambda d: (self.dialogs.append(d.message), d.dismiss()))
        if init:
            pg.add_init_script(init)
        pg.goto(self.base + path)
        return pg

    def host(self, init=HOST_INIT):
        h = self.page('show-gen.html', init)
        h.wait_for_function("typeof room!=='undefined'&&room&&G.lobbyRoomId===room.id&&!access.busy()")
        return h

    def join(self, code, name, tag, extra=''):
        p = self.page('play-gen.html?c=' + code + extra, phone=True)
        p.locator('#name').fill(name)
        p.locator('.team-btn[data-tag="%s"]' % tag).click()
        return p

    def test_a_stale_saved_room_opens_a_fresh_one(self):
        h = self.page('show-gen.html', HOST_INIT + "localStorage.setItem('tb_bigquiz_host_room_v1','GONE1');")
        h.wait_for_function("typeof room!=='undefined'&&room&&room.code!=='GONE1'")
        self.assertIn('Your last room had expired', h.inner_text('#banner'))
        self.assertTrue(h.inner_text('#statusText').startswith('Live'))
        self.assertEqual(h.evaluate("localStorage.getItem('tb_bigquiz_host_room_v1')"), h.evaluate('room.code'))

    def test_new_room_asks_on_the_page(self):
        h = self.host()
        first = h.evaluate('room.code')
        h.locator('#newBtn').click()
        self.assertTrue(h.locator('#sure').is_visible())
        h.locator('#sureNo').click()
        self.assertTrue(h.locator('#sure').is_hidden())
        self.assertEqual(h.evaluate('room.code'), first)
        h.locator('#newBtn').click(); h.locator('#sureYes').click()
        h.wait_for_function("x=>room&&room.code!==x", arg=first)

    def test_one_browser_cannot_quietly_be_two_players(self):
        h = self.host(); code = h.evaluate('room.code')
        a = self.join(code, 'Tempo', 'youth', '&fakeuid=one-browser')
        a.wait_for_function('me&&latestRoom')
        b = self.page('play-gen.html?c=' + code + '&fakeuid=one-browser', phone=True)
        b.evaluate("localStorage.removeItem('tb_bigquiz_player_room_v1')"); b.reload()
        b.locator('#name').fill('Producer'); b.locator('.team-btn[data-tag="adult"]').click()
        b.wait_for_selector('#err .as')
        self.assertIn('already in this game as Tempo', b.inner_text('#err'))
        self.assertTrue(b.evaluate('me===null'))
        h.wait_for_function("document.querySelector('#count').textContent==='1'")
        b.locator('#err .as').click()
        b.wait_for_function("me&&me.name==='Tempo'")

    def test_phones_show_the_question_and_the_show_moves_on_by_itself(self):
        h = self.host(); code = h.evaluate('room.code')
        p = self.join(code, 'Tips', 'youth'); p.wait_for_function('me&&latestRoom')
        h.wait_for_function("document.querySelector('#count').textContent==='1'")
        h.evaluate("SHOW_ORDER=null"); h.locator('#startShow').click()
        h.wait_for_function("G.phase==='round_intro'&&!access.busy()")
        h.evaluate("SHOW_ORDER.splice(0,SHOW_ORDER.length,'rapidfire','verse')")
        h.evaluate("startRoundByPtr()")
        h.wait_for_function("G.phase==='round_intro'&&G.type==='rapidfire'&&!access.busy()")
        h.evaluate("G.introUntil=Date.now()")
        for _ in range(2):
            h.wait_for_function("G.phase==='question'&&!access.busy()")
            qid, text_ = h.evaluate("[G.curId,G.questions[G.qi].q]")
            p.wait_for_function("x=>latestRoom&&latestRoom.phase==='question'&&latestRoom.q_id===x", arg=qid)
            self.assertIn(text_, p.inner_text('#playArea'), 'the question shows on the phone')
            self.assertEqual(p.locator('#playArea .qcd').count(), 1, 'with a countdown')
            h.evaluate("G.deadline=Date.now()-1")
            h.wait_for_function("G.phase==='reveal'&&!access.busy()")
            p.wait_for_function("latestRoom.phase==='reveal'")
            self.assertIn('The answer is', p.inner_text('#playArea'))
            h.evaluate("G.revealUntil=Date.now()")
        h.wait_for_function("G.phase==='round_scores'&&!access.busy()")
        self.assertTrue(h.locator('#breakGo').is_visible(), 'a start-now button on the stage')
        self.assertIn('starts in', h.inner_text('#breakCount'))
        h.evaluate("G.nextAt=Date.now()+400")
        h.wait_for_function("G.phase==='round_intro'&&G.type==='verse'", timeout=5000)
        self.assertEqual(h.evaluate("G.nextAt"), 0)

    def test_round_rules_stay_up_after_the_cutscene(self):
        h = self.host(HOST_INIT.replace("localStorage.setItem('tb-cutscenes-quiz','0');", "localStorage.setItem('tb-cutscenes-quiz','1');"))
        code = h.evaluate('room.code')
        p = self.join(code, 'Tips', 'youth'); p.wait_for_function('me&&latestRoom')
        h.wait_for_function("document.querySelector('#count').textContent==='1'")
        h.evaluate("SHOW_ORDER=null"); h.locator('#startShow').click()
        h.wait_for_function("G.phase==='round_intro'&&!access.busy()")
        h.evaluate("G.qi=G.questions.length; endRound()")
        h.wait_for_function("G.phase==='round_scores'&&!access.busy()")
        h.evaluate("window.__marks={};goNextRound();(function watch(){const s=!!document.querySelector('.tb-scene-stage');"
                   "if(s&&!__marks.on)__marks.on=performance.now();if(!s&&__marks.on&&!__marks.off)__marks.off=performance.now();"
                   "if(G.phase!=='round_intro'){__marks.end=performance.now();return;}requestAnimationFrame(watch);})()")
        h.wait_for_function("window.__marks.end", timeout=25000)
        m = h.evaluate('__marks')
        self.assertIn('on', m, 'the round cutscene played')
        self.assertGreaterEqual(m['end'] - m['off'], 5000, 'the rules stay up for about five seconds after the cutscene')

    def test_the_end_screen_gives_a_team_total_with_one_team(self):
        h = self.host(); code = h.evaluate('room.code')
        p = self.join(code, 'Tips', 'youth'); p.wait_for_function('me&&latestRoom')
        h.wait_for_function("document.querySelector('#count').textContent==='1'")
        h.evaluate("SHOW_ORDER=null"); h.locator('#startShow').click()
        h.wait_for_function("G.phase==='round_intro'&&!access.busy()")
        h.evaluate("G.ptr=SHOW_ORDER.length-1; finaleShow()")
        p.wait_for_function("latestRoom&&latestRoom.phase==='final'")
        p.wait_for_function("document.querySelector('#playArea').textContent.includes('Team A: 0 points')")


if __name__ == '__main__':
    unittest.main()
