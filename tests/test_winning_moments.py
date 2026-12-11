"""Winning moments: The Big Quiz, Chapter & Verse and Hold The Throne crown their winners with a full-screen scene and drawn
trophies, medals and crowns (no emoji, which look different on every television); LXX shows a laurel badge at the end of
each trial; Creak & Coil draws its icons and confetti."""
import functools
import http.server
import os
import re
import socketserver
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None

AWARD_EMOJI = re.compile('[\U0001F3C6\U0001F947\U0001F948\U0001F949\U0001F3C5\U0001F451\U0001F4F8]')   # trophy, medals, crown, camera
CLIMB_EMOJI = re.compile('[\U0001FA9C\U0001F40D\U0001FAA8\U0001F329\U0001F985\U0001F9D7\U0001F3D4\U0001F389✨⭐]')


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


class WinningMomentFiles(unittest.TestCase):
    def test_shared_scenes_have_champions_and_drawn_awards(self):
        js = read('tb-scenes.js')
        for show in ('quiz', 'verse', 'throne'):
            self.assertIn('SCENES.%s.champions' % show, js)
        self.assertIn('icon: iconSvg, medal: medalSvg', js)

    def test_shows_load_the_scenes_and_use_no_award_emoji(self):
        for page in ('show-gen.html', 'show.html', 'throne.html', 'throne-bible.html'):
            html = read(page)
            self.assertIn('src="tb-scenes.js"', html, page)
            self.assertIsNone(AWARD_EMOJI.search(html), page + ' still shows an award emoji')
        for page in ('show-gen.html', 'show.html'):
            html = read(page)
            self.assertIn('champLine(fin)', html)
            self.assertIn("TBScenes.medal(i+1", html)
        for page in ('throne.html', 'throne-bible.html'):
            html = read(page)
            self.assertIn('ThroneHall.champions(crowned)', html)
            self.assertIn('.hofrow.legend .nm, .hofrow .sc, .hofrow .fl{color:#8a5a10!important;}', html)

    def test_lxx_trial_end_has_a_badge(self):
        html = read('lxx.html')
        self.assertIn('id="leBadge"', html)
        self.assertIn("$('leArt').innerHTML = ART[L.key]", html)

    def test_creak_draws_its_icons(self):
        html = read('creak.html')
        self.assertIsNone(CLIMB_EMOJI.search(html), 'Creak & Coil still uses a climb emoji')
        self.assertIn("$('ovBig').innerHTML = ICO.summit", html)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


FIN = ("({youth:{top:[{name:'Priya',score:133},{name:'Dad',score:53}],total:186,count:2},"
       "adult:{top:[{name:'Kemi',score:143},{name:'Tom',score:54},{name:'Ama',score:12}],total:209,count:3},teamWin:'adult'})")


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class WinningMomentBrowser(unittest.TestCase):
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

    def open(self, page, width=1280, height=720, motion='reduce'):
        ctx = self.browser.new_context(viewport={'width': width, 'height': height}, reduced_motion=motion)
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(self.base) else r.abort())
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('dialog', lambda d: d.dismiss())
        pg.goto(self.base + page)
        pg.wait_for_function('window.TBScenes && TBScenes.medal')
        return ctx, pg, errors

    def test_final_scores_draw_medals_and_mark_the_winners(self):
        for page in ('show-gen.html', 'show.html'):
            with self.subTest(page=page):
                ctx, pg, errors = self.open(page)
                pg.evaluate("() => { showPanel('final'); renderFinale(%s); }" % FIN)
                self.assertEqual(pg.locator('#finTrophy svg').count(), 1)
                self.assertEqual(pg.locator('#finYouthList .medal svg').count(), 2)
                self.assertEqual(pg.locator('#finAdultList .medal svg').count(), 3)
                self.assertTrue(pg.evaluate("document.getElementById('finAdultCard').classList.contains('win')"))
                self.assertFalse(pg.evaluate("document.getElementById('finYouthCard').classList.contains('win')"))
                self.assertEqual(pg.locator('#finAdultCard .wintag').count(), 1)
                line = pg.evaluate("champLine(%s)" % FIN)
                self.assertTrue(line['title'].endswith('win it!'))
                self.assertEqual(line['sub'], '209 to 186')
                self.assertIsNone(AWARD_EMOJI.search(pg.inner_text('#finalePanel')))
                self.assertEqual(errors, [])
                ctx.close()

    def test_champions_scenes_play_and_finish(self):
        ctx, pg, errors = self.open('show-gen.html')
        for show in ('quiz', 'verse', 'throne'):
            done = pg.evaluate("""(show) => new Promise(res => { const st = document.createElement('div'); st.style.cssText = 'position:fixed;inset:0';
              document.body.appendChild(st); const h = TBScenes.play(st, show, 'champions', { title:'Team B win it!', sub:'209 to 186', name:'Kemi holds the throne!', muted:true,
              onEnd(){ st.remove(); res(true); } }); if (!h) res(false); })""", show)
            self.assertTrue(done, show)
        self.assertEqual(errors, [])
        ctx.close()

    def test_throne_banners_and_hall_of_fame_are_drawn(self):
        for page in ('throne.html', 'throne-bible.html'):
            with self.subTest(page=page):
                ctx, pg, errors = self.open(page)
                pg.evaluate("""() => { renderLegends([{name:'Kemi',streak:9,flawless:true},{name:'Priya',streak:7},{name:'Dad',streak:5},{name:'Tom',streak:3},{name:'Ann',streak:1}]);
                  document.getElementById('lobby').style.display='none'; document.getElementById('arena').style.display='block';
                  G.phase='gameover'; G.winner={id:'k',name:'Kemi'}; G.summary={recorded:true, streakKing:{name:'Priya',s:5}, flawless:true}; render(); }""")
                self.assertEqual(pg.locator('#hofList .em svg').count(), 5)
                self.assertGreaterEqual(pg.locator('#banner .bico svg').count(), 2)
                self.assertIn('Kemi holds the throne!', pg.inner_text('#banner'))
                self.assertIsNone(AWARD_EMOJI.search(pg.inner_text('#banner') + pg.inner_text('#hofList')))
                ctx.close()

    def test_show_titles_fit_the_screen_on_an_upright_phone(self):
        # The Big Quiz sign and the Hold The Throne banner shrink their lettering to fit a narrow screen
        for page, show, title in (('show-gen.html', 'quiz', 'The Big Quiz'), ('throne.html', 'throne', 'Hold The Throne')):
            with self.subTest(show=show):
                ctx, pg, errors = self.open(page, 390, 844, motion='no-preference')
                pg.evaluate("""(title) => { window.__fit = []; const f = CanvasRenderingContext2D.prototype.fillText;
                  CanvasRenderingContext2D.prototype.fillText = function (t, x, y) {
                    if (t === title) { const m = this.getTransform(), w = this.measureText(t).width * m.a, cx = x * m.a + m.e;
                      window.__fit.push([cx - w / 2, cx + w / 2, this.canvas.width]); }
                    return f.apply(this, arguments); };
                  const st = document.createElement('div'); st.style.cssText = 'position:fixed;inset:0;z-index:99999';
                  document.body.appendChild(st); TBScenes.play(st, %r, 'opening', { muted:true }); }""" % show, title)
                pg.wait_for_function('window.__fit.length > 20', timeout=15000)
                left, right, width = pg.evaluate('window.__fit[window.__fit.length - 1]')
                self.assertGreaterEqual(left, 0, title)
                self.assertLessEqual(right, width, title)
                self.assertEqual(errors, [])
                ctx.close()

    def test_creak_summit_uses_drawn_icons(self):
        ctx, pg, errors = self.open('creak.html', 390, 844)
        pg.evaluate("() => { try { localStorage.setItem('tb-cutscenes-guide', '0'); } catch (e) {} win(); }")
        pg.wait_for_selector('#overlay', state='visible')
        self.assertEqual(pg.locator('#ovBig svg').count(), 1)
        self.assertGreater(pg.locator('#confetti span').count(), 20)
        self.assertIsNone(CLIMB_EMOJI.search(pg.inner_text('#overlay')))
        self.assertEqual(errors, [])
        ctx.close()


if __name__ == '__main__':
    unittest.main()
