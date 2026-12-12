"""Christmas Challenge Card: five Christmas questions and a score to beat, passed from person to person.

The link carries only a card design, names, a score, question numbers and a greeting, never questions about anyone.
"""
import functools
import http.server
import os
import re
import socketserver
import subprocess
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / 'challenge-card.html'


def page_text():
    return PAGE.read_text(encoding='utf-8')


def card_script():
    scripts = [m.group(2) for m in re.finditer(r'<script(\s[^>]*)?>(.*?)</script>', page_text(), re.S) if m.group(2).strip()]
    return max(scripts, key=len)


def node(code):
    return subprocess.run(['node', '-'], input=code, text=True, capture_output=True, timeout=20)


def library():
    """The question bank and link functions, without the page around them."""
    code = card_script()
    bank = code[code.index('const BANK = ['):code.index('/* ---------- the link')]
    link = code[code.index('function clip('):code.index('function cardLink(')]
    return 'const ROUND=5, LIMITS={ name: 20, msg: 200 }; const FRONTS=[1,2,3];\n' + bank + link


class ChallengeCardPageTests(unittest.TestCase):
    def test_page_is_published_and_linked(self):
        html = page_text()
        self.assertIn('<link rel="canonical" href="https://tierbrain.co/challenge-card.html">', html)
        self.assertIn('<loc>https://tierbrain.co/challenge-card.html</loc>', (ROOT / 'sitemap.xml').read_text(encoding='utf-8'))
        home = (ROOT / 'index.html').read_text(encoding='utf-8')
        self.assertIn('<a class="nav-link" href="challenge-card.html">Challenge Card</a>', home)
        self.assertIn('<a href="challenge-card.html">Christmas Challenge Card</a>', home)
        self.assertIn('id="challengeCardHero" href="challenge-card.html"', home)
        self.assertIn("'challengeCardHero', 'xmasOffer', 'xmasMore'", (ROOT / 'advent.js').read_text(encoding='utf-8'))

    def test_nothing_is_sent_or_stored(self):
        code = card_script()
        for call in ('fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'supabase', 'localStorage', 'sessionStorage', 'document.cookie', 'location.search'):
            self.assertNotIn(call, code, call)
        self.assertIn("'#c=' + encodeCard(card)", code)

    def test_names_and_greetings_are_only_shown_as_text(self):
        for line in card_script().splitlines():
            if 'innerHTML' in line:
                self.assertRegex(line, r"innerHTML = (art\(|round\.map|'')", line.strip())

    def test_question_bank_is_sound(self):
        result = node(library() + r'''
const assert=require('node:assert/strict');
assert.ok(BANK.length >= 30, 'at least 30 questions');
const seen=new Set();
for (const b of BANK){
  assert.ok(b.q && !seen.has(b.q), 'unique question: '+b.q); seen.add(b.q);
  assert.equal(b.a.length, 4, b.q);
  assert.equal(new Set(b.a.map(x=>x.toLowerCase())).size, 4, 'four different answers: '+b.q);
  assert.ok(b.f && b.f.length < 120, 'short fact: '+b.q);
  assert.ok(!/—/.test(b.q+b.a.join('')+b.f), 'no em dashes: '+b.q);
}
''')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_question_numbers_never_move(self):
        """Cards already sent point at questions by number, so the first questions must stay where they are."""
        code = card_script()
        firsts = re.findall(r"^  \{ q: (\"[^\"]+\"|'[^']+'),", code[code.index('const BANK = ['):], re.M)
        self.assertEqual(firsts[0], "\"In the carol, what did 'my true love' send on the first day of Christmas?\"")
        self.assertEqual(firsts[15], "'Where did Mary lay the baby Jesus, “because there was no room for them in the inn”?'")
        self.assertEqual(firsts[39], "'What is the Scottish name for New Year’s Eve?'")

    def test_link_round_trips_and_rejects_bad_links(self):
        result = node(library() + r'''
const assert=require('node:assert/strict');
const card={v:1,f:2,m:'Mum 🎄',t:'Ella',s:4,k:[0,5,9,20,33],x:'Merry Christmas!\nBet you can\'t beat me.'};
assert.deepEqual(decodeCard(encodeCard(card)),card);
assert.match(encodeCard(card),/^[A-Za-z0-9_-]+$/);
assert.equal(decodeCard('rubbish'),null);
assert.equal(decodeCard(encodeCard(card).slice(0,20)),null);
for (const bad of [{...card,k:[0,1,2,3]},{...card,k:[0,0,1,2,3]},{...card,k:[0,1,2,3,999]},{...card,s:6},{...card,s:-1},{...card,s:2.5},{...card,m:''},{...card,v:2}])
  assert.equal(cleanCard(bad),null,JSON.stringify(bad));
const odd=cleanCard({...card,f:9,m:'M'.repeat(50),x:'x'.repeat(999),extra:'ignored'});
assert.equal(odd.f,0); assert.equal(odd.m.length,20); assert.equal(odd.x.length,200); assert.equal(odd.extra,undefined);
''')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_privacy_and_terms_describe_it(self):
        privacy = (ROOT / 'privacy.html').read_text(encoding='utf-8')
        terms = (ROOT / 'terms.html').read_text(encoding='utf-8')
        self.assertIn('<h2 id="challenge-card">Christmas Challenge Card</h2>', privacy)
        self.assertIn('there are no questions about you', privacy)
        self.assertIn('your name and greeting don’t travel any further', privacy)
        self.assertIn('can’t be withdrawn once it has been sent', privacy)
        self.assertIn('<h2 id="challenge-card">Christmas Challenge Card</h2>', terms)
        self.assertIn('href="privacy.html#challenge-card"', page_text())


try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sync_playwright = None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@unittest.skipIf(sync_playwright is None, 'Playwright is not installed')
class ChallengeCardBrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        handler = functools.partial(_Quiet, directory=str(ROOT))
        cls.server = socketserver.TCPServer(('127.0.0.1', 0), handler)
        cls.base = 'http://127.0.0.1:%d/challenge-card.html' % cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
        cls.browser = cls.pw.chromium.launch(**({'executable_path': exe} if exe else {}))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close(); cls.pw.stop(); cls.server.shutdown(); cls.server.server_close()

    def setUp(self):
        self.ctx = self.browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
        self.outside = []
        def route(r):
            if r.request.url.startswith('http://127.0.0.1:'):
                return r.continue_()
            self.outside.append(r.request.url); return r.abort()
        self.ctx.route('**/*', route)
        self.page = self.ctx.new_page()
        self.errors = []
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))

    def tearDown(self):
        self.ctx.close()

    def answer_all(self, right):
        p = self.page
        for _ in range(5):
            target = p.evaluate('round[at].right') if right else p.evaluate('round[at].opts.find(o => o !== round[at].right)')
            p.locator('#opts .opt', has_text=target).first.click()
            p.click('#nextBtn')

    def make_card(self, greeting='Merry Christmas! <b>x</b>'):
        p = self.page
        p.goto(self.base); p.wait_for_selector('#playMineBtn')
        p.fill('#fromName', 'Mum'); p.fill('#toName', 'Ella')
        p.click('#playMineBtn'); p.wait_for_selector('#qView', state='visible')
        self.answer_all(right=False)
        p.wait_for_selector('#readyView', state='visible')
        self.assertIn('You scored 0 out of 5', p.inner_text('#readyTitle'))
        p.fill('#closing', greeting)
        return p.evaluate('cardLink(readyCard())'), p.evaluate('mine.k')

    def test_needs_a_name_first(self):
        p = self.page; p.goto(self.base); p.click('#playMineBtn')
        self.assertIn('Add your name', p.inner_text('#makeErr'))
        self.assertTrue(p.is_visible('#makeView'))

    def test_make_send_open_beat_and_pass_on(self):
        link, ids = self.make_card()
        self.assertNotIn('Mum', link)
        p = self.page
        p.goto(link); p.wait_for_selector('#openBtn')
        self.assertIn('For Ella', p.inner_text('#envName'))
        p.click('#openBtn'); p.wait_for_selector('#startBtn', state='visible')
        self.assertEqual(p.inner_text('#introTitle'), 'Mum scored 0 out of 5. Can you beat Mum?')
        p.click('#startBtn')
        self.assertEqual(sorted(p.evaluate('round.map(r => BANK.findIndex(b => b.q === r.q))')), sorted(ids))
        self.answer_all(right=True)
        self.assertIn('5', p.inner_text('#score'))
        self.assertIn('You beat Mum!', p.inner_text('#endVerdict'))
        self.assertEqual(p.inner_text('#endMessage'), 'Merry Christmas! <b>x</b>')
        self.assertEqual(p.locator('#endMessage b').count(), 0)
        self.assertNotIn('#', p.url)
        p.fill('#passName', 'Ella')
        p.evaluate('navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }; delete navigator.share')
        p.click('#passBtn')
        passed = p.evaluate('decodeCard(window.__copied.split("#c=")[1])')
        self.assertEqual(passed['m'], 'Ella'); self.assertEqual(passed['s'], 5); self.assertEqual(passed['k'], ids)
        self.assertEqual(passed['x'], ''); self.assertEqual(passed['t'], '')
        self.assertNotIn('Mum', str(passed))
        self.assertIn('so yours goes no further', page_text())
        self.assertEqual(self.errors, [])
        self.assertFalse(any('Mum' in u or 'Ella' in u for u in self.outside), self.outside)

    def test_wrong_answer_shows_the_right_one_and_a_fact(self):
        p = self.page; p.goto(self.base); p.fill('#fromName', 'Mum'); p.click('#playMineBtn')
        right = p.evaluate('round[0].right'); fact = p.evaluate('round[0].f')
        p.locator('#opts .opt').filter(has_not_text=right).first.click()
        self.assertIn('It was ' + right, p.inner_text('#reveal'))
        self.assertIn(fact, p.inner_text('#reveal'))

    def test_draw_and_loss_messages(self):
        link, _ = self.make_card(); p = self.page
        p.goto(link); p.click('#openBtn'); p.click('#startBtn')
        self.answer_all(right=False)
        self.assertIn('A draw! You both scored 0.', p.inner_text('#endVerdict'))

    def test_six_card_fronts_each_draw_and_can_be_sent(self):
        p = self.page; p.goto(self.base); p.wait_for_selector('#fronts button')
        self.assertEqual(p.locator('#fronts button').count(), 6)
        self.assertEqual(p.evaluate('FRONTS.map(f => f.name)')[:3], ['Robin', 'Snowy cottage', 'Bram and Cuthbert'])
        for i in range(6):
            p.locator('#fronts button').nth(i).click()
            self.assertEqual(p.locator('#fronts button').nth(i).get_attribute('aria-pressed'), 'true')
            self.assertGreater(p.locator('#fronts button').nth(i).locator('svg *').count(), 10)
        self.assertEqual(p.evaluate('cleanCard({v:1,f:5,m:"Mum",t:"",s:3,k:[0,1,2,3,4],x:""}).f'), 5)
        self.assertEqual(self.errors, [])

    def test_broken_link_is_explained(self):
        p = self.page; p.goto(self.base + '#c=abc'); p.wait_for_selector('#badView', state='visible')
        self.assertIn('incomplete', p.inner_text('#badView'))
        self.assertEqual(self.errors, [])

    def test_fits_a_phone_screen(self):
        link, _ = self.make_card(); p = self.page
        for view in (self.base, link):
            p.goto(view); p.wait_for_timeout(200)
            self.assertLessEqual(p.evaluate('document.documentElement.scrollWidth'), 390)


if __name__ == '__main__':
    unittest.main()
