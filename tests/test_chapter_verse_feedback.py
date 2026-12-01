"""Chapter & Verse, the Bible edition of The Big Quiz, brought level with The Big Quiz's December fixes.

Questions on phones by default with a countdown; the show moves on between rounds by itself; a stale saved
room opens a fresh one; New room asks on the page; one browser cannot quietly become two players; the end
screen always gives a team total; the buzzer gives a verdict; the rules get their reading time after each
round's cutscene; the desk's gear keeps clear of the team boards.

The browser checks serve tests/fixtures/big-quiz-fake-server.js as js/show-access.js, an offline stand-in for
the room server, so nothing here reaches the real backend.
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


class ChapterVerseFeedbackFiles(unittest.TestCase):
    def assertIn(self, member, container, msg=None):
        if member not in container:
            self.fail(msg or '%r not found' % (member,))

    def assertNotIn(self, member, container, msg=None):
        if member in container:
            self.fail(msg or '%r should not be there' % (member,))

    def test_host_changes(self):
        host = text('show.html')
        for part in ("let LIVE=localStorage.getItem(LIVE_KEY)!=='0';", 'Questions on phones</label>', 'ROUND_BREAK=15000',
                     "else if(G.phase==='round_scores'&&G.nextAt){ if(now>=G.nextAt) goNextRound(); else renderBreak(now); }",
                     "$('nextRoundBtn').addEventListener('click', goNextRound);", '<div id="sure" hidden role="dialog"',
                     "if(!(e&&(e.code==='42501'||e.status===403)))throw e;", 'function rulesTime(rules)',
                     "CVStudy.roundBreak(meta.title, ptr, function(){ if(G.ptr===ptr&&G.phase==='round_intro') G.introUntil=Date.now()+rulesTime(meta.rules); });",
                     "roundBreak: function(title, ptr, done){ playScene('break', { round:'Chapter ' + (ptr + 1), name:title }, done); }",
                     '#opsToggle{display:none; position:fixed; top:14px; right:14px;', "if($('fcAns')) $('fcAns').textContent='0';",
                     '5 points on the first clue, one less with each new clue.'):
            self.assertIn(part, host)
        self.assertNotIn('Living-room', host)
        self.assertNotIn("'ADULT / PARENT'", text('play.html'))
        self.assertNotIn("confirm('Start a brand-new room?", host)
        lines = re.findall(r"'([^']*)'", host[host.index('const CLOSE_LINES=['):].split('];', 1)[0])
        foot = re.search(r'<div class="closefoot">([^<]*)</div>', host).group(1).lower()
        for line in lines:
            self.assertNotIn(line.rstrip('.!').lower(), foot, 'the host line must not echo the closing footer')

    def test_phone_changes(self):
        phone = text('play.html')
        for part in ('function questionClock(wrap,hint)', 'function sameBrowser(code,member)', 'const already=await access.membership(code);',
                     "else if(_solo){ team=", "else if(record&&record.choice!==c){ v.className='pa-bad';",
                     "badge.textContent = (TEAM_NAMES[me.tag]||(me.tag==='youth'?'Team A':'Team B')).toUpperCase();"):
            self.assertIn(part, phone)

    def test_house_style(self):
        self.assertNotIn(chr(0x2014), text('tests/test_chapter_verse_feedback.py'))


try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


HOST_INIT = ("localStorage.setItem('cv_qpr','2');localStorage.setItem('cv_rounds','4');"
             "localStorage.setItem('cv_pick','random');localStorage.setItem('tb-cutscenes-verse','0');")


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class ChapterVerseFeedbackBrowser(unittest.TestCase):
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
            if url.split('?')[0].endswith('/js/show-access.js'):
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
        h = self.page('show.html', init)
        h.wait_for_function("typeof room!=='undefined'&&room&&G.lobbyRoomId===room.id&&!access.busy()")
        return h

    def join(self, code, name, tag, extra=''):
        p = self.page('play.html?c=' + code + extra, phone=True)
        p.locator('#name').fill(name)
        p.locator('.team-btn[data-tag="%s"]' % tag).click()
        return p

    def test_a_stale_saved_room_opens_a_fresh_one(self):
        h = self.page('show.html', HOST_INIT + "localStorage.setItem('tb_show_host_room_v1','GONE1');")
        h.wait_for_function("typeof room!=='undefined'&&room&&room.code!=='GONE1'")
        self.assertIn('Your last room had expired', h.inner_text('#banner'))
        self.assertTrue(h.inner_text('#statusText').startswith('Live'))
        self.assertEqual(h.evaluate("localStorage.getItem('tb_show_host_room_v1')"), h.evaluate('room.code'))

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
        b = self.page('play.html?c=' + code + '&fakeuid=one-browser', phone=True)
        b.evaluate("localStorage.removeItem('tb_show_player_room_v1')"); b.reload()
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
        h = self.host(HOST_INIT.replace("localStorage.setItem('tb-cutscenes-verse','0');", "localStorage.setItem('tb-cutscenes-verse','1');"))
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
