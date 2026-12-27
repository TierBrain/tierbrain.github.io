"""Challenge Card: five questions and a score to beat, passed from person to person.

Christmas, general knowledge (four levels) or Bible (three levels) questions. The link carries only a card
design, the question set and level, names, a score, short codes for the questions and a greeting, never
questions about anyone. Cards made in December 2026 (version 1) named Christmas questions by number and
must keep working.
"""
import functools
import http.server
import json
import os
import re
import socketserver
import subprocess
import threading
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / 'challenge-card.html'
ENGINE = ROOT / 'challenge-card.js'
BIBLE_PAGE = ROOT / 'bible-challenge.html'
FRONT_NAMES = ['Robin', 'Snowy cottage', 'Bram and Cuthbert', 'Night Express', 'Stable under the star', 'Robins and a cracker',
               'Ark and rainbow', 'Lamp and scroll', 'Dove and olive leaf',
               'Bram and Cuthbert on the ice', 'Big brain', 'Robins in the ring', 'Birthday cake', 'Fireworks']
YEAR_ROUND = FRONT_NAMES[9:13]


def page_text():
    return PAGE.read_text(encoding='utf-8')


def card_script():
    return ENGINE.read_text(encoding='utf-8')


def node(code):
    return subprocess.run(['node', '-'], input=code, text=True, capture_output=True, timeout=60)


def library(with_banks=False):
    """The questions, question sets and link functions, without the page around them."""
    code = card_script()
    part = code[code.index('const BANK = ['):code.index('/* ---------- snow')]
    head = 'const ROUND=5, LIMITS={ name: 20, msg: 200 }; const FRONTS=[1,2,3,4,5,6]; const document={body:{dataset:{}}}; const window={};\n'
    if with_banks:
        for name in ('questions.js', 'bible-bank.js'):
            head += (ROOT / name).read_text(encoding='utf-8') + '\n'
    return head + part


V1_CARD = {'v': 1, 'f': 2, 'm': 'Mum', 't': 'Ella', 's': 4, 'k': [0, 5, 9, 20, 33], 'x': 'Merry Christmas!'}


class ChallengeCardPageTests(unittest.TestCase):
    def test_page_is_published_and_linked(self):
        html = page_text()
        self.assertIn('<link rel="canonical" href="https://tierbrain.co/challenge-card.html">', html)
        self.assertIn('<script src="challenge-card.js"></script>', html)
        self.assertIn('<link rel="stylesheet" href="challenge-card.css">', html)
        self.assertIn('<body data-sets="xmas,gk,bible">', html)
        self.assertIn('<loc>https://tierbrain.co/challenge-card.html</loc>', (ROOT / 'sitemap.xml').read_text(encoding='utf-8'))
        home = (ROOT / 'index.html').read_text(encoding='utf-8')
        self.assertIn('<a class="nav-link" href="challenge-card.html">Challenge Card</a>', home)
        self.assertIn('<a href="challenge-card.html">Challenge Card</a>', home)
        self.assertIn('id="challengeCardHero" href="challenge-card.html"', home)
        self.assertIn("'challengeCardHero', 'xmasOffer', 'xmasMore'", (ROOT / 'advent.js').read_text(encoding='utf-8'))

    def test_bible_page_is_published(self):
        html = BIBLE_PAGE.read_text(encoding='utf-8')
        self.assertIn('<link rel="canonical" href="https://tierbrain.co/bible-challenge.html">', html)
        self.assertIn('<body data-sets="bible" data-theme="bible">', html)
        self.assertIn('<script src="challenge-card.js"></script>', html)
        self.assertIn('<link rel="stylesheet" href="challenge-card.css">', html)
        self.assertIn('href="bible-challenge.html" id="newBtn"', html)
        self.assertNotIn('Christmas', html)
        self.assertIn('<loc>https://tierbrain.co/bible-challenge.html</loc>', (ROOT / 'sitemap.xml').read_text(encoding='utf-8'))
        self.assertIn('href="bible-challenge.html">Bible Challenge Card</a>', (ROOT / 'privacy.html').read_text(encoding='utf-8'))

    def test_card_fronts_never_move(self):
        """Cards store their front by number, so fronts are only ever added to the end."""
        names = re.findall(r"^  \{ name: '([^']+)'", card_script(), re.M)
        self.assertEqual(names[:len(FRONT_NAMES)], FRONT_NAMES)

    def test_nothing_is_sent_or_stored(self):
        code = card_script()
        for call in ('fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'supabase', 'localStorage', 'sessionStorage', 'document.cookie', 'location.search'):
            self.assertNotIn(call, code, call)
        self.assertIn("'#c=' + encodeCard(card)", code)
        # The only scripts it fetches are TierBrain's own question banks.
        self.assertEqual(re.findall(r"src: '([^']+)'", code), ['questions.js', 'bible-bank.js'])
        self.assertIn('s.src = SETS[id].src;', code)

    def test_names_and_greetings_are_only_shown_as_text(self):
        for line in card_script().splitlines():
            if 'innerHTML' in line:
                self.assertRegex(line, r"innerHTML = (art\(|round\.map|'')", line.strip())

    def test_christmas_questions_are_sound(self):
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

    def test_christmas_question_numbers_never_move(self):
        """Version 1 cards point at Christmas questions by number, so the first questions must stay where they are."""
        code = card_script()
        firsts = re.findall(r"^  \{ q: (\"[^\"]+\"|'[^']+'),", code[code.index('const BANK = ['):], re.M)
        self.assertEqual(firsts[0], "\"In the carol, what did 'my true love' send on the first day of Christmas?\"")
        self.assertEqual(firsts[15], "'Where did Mary lay the baby Jesus, “because there was no room for them in the inn”?'")
        self.assertEqual(firsts[39], "'What is the Scottish name for New Year’s Eve?'")

    def test_every_question_set_has_unique_codes_and_four_answers(self):
        result = node(library(with_banks=True) + r'''
const assert=require('node:assert/strict');
const sizes={};
for (const id of ['gk','bible']){
  const pool=poolFrom(id==='gk' ? window.TB_BANK.gk : window.TB_BIBLE);
  assert.deepEqual(Object.keys(pool), SETS[id].levels.map((_, i) => String(i+1)), id+' levels match');
  const all=[].concat(...Object.values(pool)), codes=new Set(all.map(q=>fp(q.q)));
  assert.equal(codes.size, new Set(all.map(q=>q.q.trim())).size, id+': no two questions share a code');
  for (const q of all){ assert.equal(q.a.length,4,q.q); assert.equal(new Set(q.a).size,4,q.q); assert.match(fp(q.q),/^[0-9a-z]{1,8}$/); }
  sizes[id]=all.length;
}
assert.ok(sizes.gk > 2000 && sizes.bible > 400, JSON.stringify(sizes));
''')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_old_christmas_links_still_open(self):
        result = node(library() + r'''
const assert=require('node:assert/strict');
const v1=%s;
const c=decodeCard(encodeCard(v1));
assert.equal(c.v,2); assert.equal(c.d,'xmas'); assert.equal(c.l,1); assert.equal(c.m,'Mum'); assert.equal(c.s,4); assert.equal(c.f,2);
assert.deepEqual(c.h, v1.k.map(i=>fp(BANK[i].q)));
const qs=resolveQuestions(c,{1:BANK});
assert.deepEqual(qs.map(q=>q.q), v1.k.map(i=>BANK[i].q));
for (const bad of [{...v1,k:[0,1,2,3]},{...v1,k:[0,0,1,2,3]},{...v1,k:[0,1,2,3,999]}]) assert.equal(cleanCard(bad),null);
''' % json.dumps(V1_CARD))
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_link_round_trips_and_rejects_bad_links(self):
        result = node(library() + r'''
const assert=require('node:assert/strict');
const card={v:2,d:'bible',l:3,f:2,m:'Mum 🎄',t:'Ella',s:4,h:['a1','b2','c3','d4','e5'],x:'Merry Christmas!\nBet you can\'t beat me.'};
assert.deepEqual(decodeCard(encodeCard(card)),card);
assert.match(encodeCard(card),/^[A-Za-z0-9_-]+$/);
assert.equal(decodeCard('rubbish'),null);
assert.equal(decodeCard(encodeCard(card).slice(0,20)),null);
for (const bad of [{...card,h:['a','b','c','d']},{...card,h:['a','a','b','c','d']},{...card,h:['a','b','c','d','<x>']},{...card,h:'abcde'},
                   {...card,d:'nope'},{...card,d:'__proto__'},{...card,d:'toString'},{...card,l:4},{...card,l:0},{...card,l:'2'},{...card,d:'xmas',l:2},
                   {...card,s:6},{...card,s:-1},{...card,s:2.5},{...card,m:''},{...card,v:3}])
  assert.equal(cleanCard(bad),null,JSON.stringify(bad));
assert.equal(cleanCard({...card,d:'gk',l:4}).l,4);
const odd=cleanCard({...card,f:9,m:'M'.repeat(50),x:'x'.repeat(999),extra:'ignored'});
assert.equal(odd.f,0); assert.equal(odd.m.length,20); assert.equal(odd.x.length,200); assert.equal(odd.extra,undefined);
''')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_a_removed_question_is_replaced_the_same_way_for_everyone(self):
        result = node(library(with_banks=True) + r'''
const assert=require('node:assert/strict');
const pool=poolFrom(window.TB_BANK.gk), lvl=pool[2];
const real=[lvl[0],lvl[1],lvl[2]].map(q=>fp(q.q));
const card={v:2,d:'gk',l:2,f:0,m:'A',t:'',s:1,h:[real[0],'zzzz1',real[1],'zzzz2',real[2]],x:''};
const a=resolveQuestions(card,pool).map(q=>q.q), b=resolveQuestions(card,poolFrom(window.TB_BANK.gk)).map(q=>q.q);
assert.deepEqual(a,b,'same stand-ins every time');
assert.equal(new Set(a).size,5,'no repeats');
assert.deepEqual([a[0],a[2],a[4]],[lvl[0].q,lvl[1].q,lvl[2].q],'known questions kept in place');
assert.ok(lvl.some(q=>q.q===a[1]) && lvl.some(q=>q.q===a[3]),'stand-ins come from the same level');
''')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_new_year_front_has_its_own_week(self):
        result = node(library() + r'''
const assert=require('node:assert/strict');
for (const d of ['2026-12-27','2026-12-31','2027-01-01','2027-01-06']) assert.ok(inSeason('ny',new Date(d+'T12:00:00')),d);
for (const d of ['2026-12-26','2027-01-07','2027-06-01','2026-11-30']) assert.ok(!inSeason('ny',new Date(d+'T12:00:00')),d);
''')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_christmas_is_offered_in_season_only(self):
        result = node(library() + r'''
const assert=require('node:assert/strict');
const on=['2026-11-01','2026-12-13','2026-12-31','2027-01-06'], off=['2027-01-07','2027-03-07','2027-10-31'];
for (const d of on) assert.ok(inSeason('xmas',new Date(d+'T12:00:00')),d);
for (const d of off) assert.ok(!inSeason('xmas',new Date(d+'T12:00:00')),d);
assert.ok(inSeason(undefined,new Date('2027-06-01')));
''')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_privacy_and_terms_describe_it(self):
        privacy = (ROOT / 'privacy.html').read_text(encoding='utf-8')
        terms = (ROOT / 'terms.html').read_text(encoding='utf-8')
        self.assertIn('<h2 id="challenge-card">Challenge Card</h2>', privacy)
        self.assertIn('the set of questions and difficulty you picked', privacy)
        self.assertIn('there are no questions about you', privacy)
        self.assertIn('your name and greeting don’t travel any further', privacy)
        self.assertIn('can’t be withdrawn once it has been sent', privacy)
        self.assertIn('<h2 id="challenge-card">Challenge Card</h2>', terms)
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
    IN_SEASON = '2026-12-13T10:00:00'
    OUT_OF_SEASON = '2027-05-10T10:00:00'

    @classmethod
    def setUpClass(cls):
        handler = functools.partial(_Quiet, directory=str(ROOT))
        cls.server = socketserver.ThreadingTCPServer(('127.0.0.1', 0), handler)
        cls.server.daemon_threads = True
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
        self.block = None
        def route(r):
            url = r.request.url
            if url.startswith('http://127.0.0.1:') and not (self.block and url.endswith(self.block)):
                return r.continue_()
            self.outside.append(url); return r.abort()
        self.ctx.route('**/*', route)
        self.page = self.ctx.new_page()
        self.when(self.IN_SEASON)
        self.errors = []
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))

    def when(self, iso):
        self.page.clock.set_fixed_time(iso)

    def tearDown(self):
        self.ctx.close()

    def answer_all(self, right):
        p = self.page
        for _ in range(5):
            target = p.evaluate('round[at].right') if right else p.evaluate('round[at].opts.find(o => o !== round[at].right)')
            p.locator('#opts .opt').filter(has_text=re.compile('^' + re.escape(target) + '$')).first.click()
            p.click('#nextBtn')

    def make_card(self, greeting='Merry Christmas! <b>x</b>', choose=None):
        p = self.page
        p.goto(self.base); p.wait_for_selector('#setBtns .pick')
        if choose:
            p.click('#setBtns .pick >> text="%s"' % choose[0])
            if len(choose) > 1:
                p.click('#levelBtns .pick >> text="%s"' % choose[1])
        p.fill('#fromName', 'Mum'); p.fill('#toName', 'Ella')
        p.click('#playMineBtn'); p.wait_for_selector('#qView', state='visible')
        self.answer_all(right=False)
        p.wait_for_selector('#readyView', state='visible')
        self.assertIn('You scored 0 out of 5', p.inner_text('#readyTitle'))
        p.fill('#closing', greeting)
        return p.evaluate('cardLink(readyCard())'), p.evaluate('mine')

    def take(self, link):
        p = self.page
        p.goto(link); p.wait_for_selector('#openBtn')
        p.click('#openBtn'); p.wait_for_selector('#startBtn:enabled', state='visible')
        p.click('#startBtn'); p.wait_for_selector('#qView', state='visible')

    def pass_on(self, name):
        p = self.page
        p.fill('#passName', name)
        p.evaluate('navigator.clipboard.writeText = t => { window.__copied = t; return Promise.resolve(); }; delete navigator.share')
        p.click('#passBtn')
        return p.evaluate('decodeCard(window.__copied.split("#c=")[1])')

    def test_needs_a_name_first(self):
        p = self.page; p.goto(self.base); p.click('#playMineBtn')
        self.assertIn('Add your name', p.inner_text('#makeErr'))
        self.assertTrue(p.is_visible('#makeView'))

    def test_make_send_open_beat_and_pass_on(self):
        link, mine = self.make_card()
        self.assertEqual((mine['d'], mine['l']), ('xmas', 1))
        self.assertNotIn('Mum', link)
        p = self.page
        p.goto(link); p.wait_for_selector('#openBtn')
        self.assertIn('For Ella', p.inner_text('#envName'))
        p.click('#openBtn'); p.wait_for_selector('#startBtn:enabled', state='visible')
        self.assertEqual(p.inner_text('#introTitle'), 'Mum scored 0 out of 5. Can you beat Mum?')
        self.assertEqual(p.inner_text('#introSub'), 'Five Christmas questions. The same five Mum answered.')
        p.click('#startBtn')
        self.assertEqual(p.evaluate('round.map(r => fp(r.q))'), mine['h'])
        self.answer_all(right=True)
        self.assertIn('5', p.inner_text('#score'))
        self.assertIn('You beat Mum!', p.inner_text('#endVerdict'))
        self.assertEqual(p.inner_text('#endMessage'), 'Merry Christmas! <b>x</b>')
        self.assertEqual(p.locator('#endMessage b').count(), 0)
        self.assertNotIn('#', p.url)
        passed = self.pass_on('Ella')
        self.assertEqual(passed['m'], 'Ella'); self.assertEqual(passed['s'], 5); self.assertEqual(passed['h'], mine['h'])
        self.assertEqual((passed['d'], passed['l'], passed['f']), (mine['d'], mine['l'], mine['f']))
        self.assertEqual(passed['x'], ''); self.assertEqual(passed['t'], '')
        self.assertNotIn('Mum', str(passed))
        self.assertIn('so yours goes no further', page_text())
        self.assertEqual(self.errors, [])
        self.assertFalse(any('Mum' in u or 'Ella' in u for u in self.outside), self.outside)

    def test_bible_and_general_knowledge_cards_play_at_their_level(self):
        for choose, d, l, sub in ((('Bible', 'Hard'), 'bible', 3, 'Five Bible questions, on Hard.'),
                                  (('General knowledge', 'Fiendish'), 'gk', 4, 'Five general knowledge questions, on Fiendish.')):
            with self.subTest(d=d):
                link, mine = self.make_card(greeting='', choose=choose)
                self.assertEqual((mine['d'], mine['l']), (d, l))
                pool = 'TB_BIBLE' if d == 'bible' else 'TB_BANK.gk'
                self.assertTrue(self.page.evaluate('h => h.every(c => window.%s[%d].some(q => fp(q.q) === c))' % (pool, l), mine['h']))
                self.take(link)
                p = self.page
                self.assertEqual(p.evaluate('round.map(r => fp(r.q))'), mine['h'])
                self.answer_all(right=True)
                self.assertIn('You beat Mum!', p.inner_text('#endVerdict'))
                passed = self.pass_on('Ella')
                self.assertEqual((passed['d'], passed['l'], passed['h']), (d, l, mine['h']))
        self.assertEqual(self.errors, [])

    def test_level_choice_defaults_to_medium_and_hides_for_christmas(self):
        p = self.page; p.goto(self.base); p.wait_for_selector('#setBtns .pick')
        self.assertEqual(p.inner_text('#setBtns [aria-pressed="true"]'), 'Christmas')
        self.assertFalse(p.is_visible('#levelRow'))
        p.click('#setBtns .pick >> text="Bible"')
        self.assertTrue(p.is_visible('#levelRow'))
        self.assertEqual(p.inner_text('#levelBtns [aria-pressed="true"]'), 'Medium')
        self.assertEqual(p.locator('#levelBtns .pick').count(), 3)
        p.click('#setBtns .pick >> text="General knowledge"')
        self.assertEqual(p.locator('#levelBtns .pick').count(), 4)

    def test_out_of_season_christmas_is_not_offered_but_old_cards_work(self):
        self.when(self.OUT_OF_SEASON)
        p = self.page; p.goto(self.base); p.wait_for_selector('#setBtns .pick')
        self.assertEqual(p.locator('#setBtns .pick').all_inner_texts(), ['General knowledge', 'Bible'])
        self.assertEqual(p.inner_text('#setBtns [aria-pressed="true"]'), 'General knowledge')
        self.assertEqual(self.front_names(), YEAR_ROUND)
        for i in range(len(YEAR_ROUND)):
            self.assertGreater(p.locator('#fronts button').nth(i).locator('svg *').count(), 10)
        p.click('#setBtns .pick >> text="Bible"')
        self.assertEqual(self.front_names(), ['Ark and rainbow', 'Lamp and scroll', 'Dove and olive leaf'])
        p.click('#setBtns .pick >> text="General knowledge"')
        old = self.base + '#c=' + p.evaluate('c => encodeCard(c)', V1_CARD)
        self.take(old)
        self.assertEqual(p.evaluate('round.map(r => BANK.findIndex(b => b.q === r.q))'), V1_CARD['k'])
        self.assertEqual(self.errors, [])

    def test_questions_that_fail_to_load_are_explained(self):
        link, _ = self.make_card(greeting='', choose=('Bible',))
        self.block = 'bible-bank.js'
        p = self.page
        p.goto('about:blank'); p.goto(link); p.wait_for_selector('#openBtn'); p.click('#openBtn')
        p.wait_for_selector('#loadErr', state='visible')
        self.assertTrue(p.is_disabled('#startBtn'))
        p.goto(self.base); p.wait_for_selector('#setBtns .pick')
        p.click('#setBtns .pick >> text="Bible"'); p.fill('#fromName', 'Mum'); p.click('#playMineBtn')
        p.wait_for_selector('#makeErr', state='visible')
        self.assertIn('didn\'t load', p.inner_text('#makeErr'))
        self.assertTrue(p.is_enabled('#playMineBtn'))

    def test_wrong_answer_shows_the_right_one_and_a_fact(self):
        p = self.page; p.goto(self.base); p.fill('#fromName', 'Mum'); p.click('#playMineBtn')
        p.wait_for_selector('#qView', state='visible')
        right = p.evaluate('round[0].right'); fact = p.evaluate('round[0].f')
        p.locator('#opts .opt').filter(has_not_text=right).first.click()
        self.assertIn('It was ' + right, p.inner_text('#reveal'))
        self.assertIn(fact, p.inner_text('#reveal'))

    def test_draw_and_loss_messages(self):
        link, _ = self.make_card()
        self.take(link)
        self.answer_all(right=False)
        self.assertIn('A draw! You both scored 0.', self.page.inner_text('#endVerdict'))

    def test_six_card_fronts_each_draw_and_can_be_sent(self):
        p = self.page; p.goto(self.base); p.wait_for_selector('#fronts button')
        self.assertEqual(p.locator('#fronts button').count(), 6)
        self.assertEqual(p.evaluate('FRONTS.map(f => f.name)')[:6], FRONT_NAMES[:6])
        for i in range(6):
            p.locator('#fronts button').nth(i).click()
            self.assertEqual(p.locator('#fronts button').nth(i).get_attribute('aria-pressed'), 'true')
            self.assertGreater(p.locator('#fronts button').nth(i).locator('svg *').count(), 10)
        self.assertEqual(p.evaluate('cleanCard({v:1,f:5,m:"Mum",t:"",s:3,k:[0,1,2,3,4],x:""}).f'), 5)
        self.assertEqual(self.errors, [])

    def front_names(self):
        return self.page.evaluate('[...document.querySelectorAll("#fronts button")].map(b => b.getAttribute("aria-label"))')

    def test_fronts_suit_the_question_set_at_christmas(self):
        p = self.page; p.goto(self.base); p.wait_for_selector('#fronts button')
        self.assertEqual(self.front_names(), FRONT_NAMES[:6])
        p.click('#setBtns .pick >> text="General knowledge"')
        self.assertEqual(self.front_names(), FRONT_NAMES[:6] + YEAR_ROUND)
        p.click('#setBtns .pick >> text="Bible"')
        self.assertEqual(self.front_names(), ['Stable under the star', 'Ark and rainbow', 'Lamp and scroll', 'Dove and olive leaf'])

    def test_new_year_card_leads_in_new_year_week(self):
        self.when('2026-12-31T20:00:00')
        p = self.page; p.goto(self.base); p.wait_for_selector('#fronts button')
        self.assertEqual(self.front_names(), ['Fireworks'] + FRONT_NAMES[:6])
        self.assertEqual(p.get_attribute('#fronts button:first-child', 'aria-pressed'), 'true')
        self.assertGreater(p.locator('#fronts button').first.locator('svg *').count(), 40)
        p.click('#setBtns .pick >> text="General knowledge"')
        self.assertEqual(self.front_names(), ['Fireworks'] + FRONT_NAMES[:6] + YEAR_ROUND)
        p.click('#setBtns .pick >> text="Bible"')
        self.assertNotIn('Fireworks', self.front_names())
        link, mine = self.make_card(greeting='Happy New Year!')
        self.assertEqual(mine['f'], 13)
        self.when('2027-03-01T12:00:00'); self.take(link)
        self.assertEqual(self.errors, [])
        self.when('2027-01-07T10:00:00'); p.goto(self.base); p.wait_for_selector('#fronts button')
        self.assertNotIn('Fireworks', self.front_names())

    def bible_page(self):
        return self.base.replace('challenge-card.html', 'bible-challenge.html')

    def test_bible_page_makes_and_plays_bible_cards(self):
        p = self.page; p.goto(self.bible_page()); p.wait_for_selector('#levelBtns .pick')
        self.assertFalse(p.is_visible('#setRow'))
        self.assertEqual(p.locator('#levelBtns .pick').all_inner_texts(), ['Easy', 'Medium', 'Hard'])
        self.assertEqual(p.inner_text('#levelBtns [aria-pressed="true"]'), 'Medium')
        names = p.evaluate('[...document.querySelectorAll("#fronts button")].map(b => b.getAttribute("aria-label"))')
        self.assertEqual(names, ['Stable under the star', 'Ark and rainbow', 'Lamp and scroll', 'Dove and olive leaf'])
        for i in range(4):
            self.assertGreater(p.locator('#fronts button').nth(i).locator('svg *').count(), 10)
        p.locator('#fronts button').nth(2).click()
        p.click('#levelBtns .pick >> text="Easy"'); p.fill('#fromName', 'Pastor Dave')
        p.click('#playMineBtn'); p.wait_for_selector('#qView', state='visible')
        self.assertFalse(p.is_visible('.holly'))
        self.answer_all(right=False); p.wait_for_selector('#readyView', state='visible')
        mine = p.evaluate('mine'); link = p.evaluate('cardLink(readyCard())')
        self.assertEqual((mine['d'], mine['l'], mine['f']), ('bible', 1, 7))
        self.assertIn('/bible-challenge.html#c=', link)
        self.take(link)
        self.assertEqual(p.evaluate('round.map(r => fp(r.q))'), mine['h'])
        self.answer_all(right=True)
        self.assertIn('You beat Pastor Dave!', p.inner_text('#endVerdict'))
        self.assertEqual(p.get_attribute('#newBtn', 'href'), 'bible-challenge.html')
        self.assertEqual(self.errors, [])

    def test_bible_page_out_of_season(self):
        self.when(self.OUT_OF_SEASON)
        p = self.page; p.goto(self.bible_page()); p.wait_for_selector('#fronts button')
        names = p.evaluate('[...document.querySelectorAll("#fronts button")].map(b => b.getAttribute("aria-label"))')
        self.assertEqual(names, ['Ark and rainbow', 'Lamp and scroll', 'Dove and olive leaf'])
        self.assertEqual(p.evaluate('document.getElementById("snow").width'), 300)  # never sized: no snow in May
        self.assertLessEqual(p.evaluate('document.documentElement.scrollWidth'), 390)

    def test_broken_link_is_explained(self):
        p = self.page; p.goto(self.base + '#c=abc'); p.wait_for_selector('#badView', state='visible')
        self.assertIn('incomplete', p.inner_text('#badView'))
        self.assertEqual(self.errors, [])

    def test_fits_a_phone_screen(self):
        link, _ = self.make_card(choose=('Bible', 'Hard')); p = self.page
        for view in (self.base, link):
            p.goto(view); p.wait_for_timeout(200)
            self.assertLessEqual(p.evaluate('document.documentElement.scrollWidth'), 390)


if __name__ == '__main__':
    unittest.main()
