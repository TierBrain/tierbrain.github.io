"""Ten Lanterns Build 2: the tester list. The airship, the lift race wording, the galleon and submarine targets on
the double-points spin, the result card, questions that rise through the night, accents and the continents questions."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


def node(script):
    return subprocess.run(['node', '-e', script], capture_output=True, text=True, timeout=60, cwd=ROOT)


class TenLanternsFixes(unittest.TestCase):
    def assertIn(self, a, b, msg=None):
        self.assertTrue(a in b, msg or repr(a) + ' is missing')

    def assertNotIn(self, a, b, msg=None):
        self.assertFalse(a in b, msg or repr(a) + ' should be gone')

    def test_page_loads_the_new_copies_and_shows_its_build(self):
        html = text('ten-lanterns.html')
        for name, at_least in (('questions.js', 9), ('ruffled-topics.js', 2), ('ten-lanterns-worlds.js', 2), ('ten-lanterns-rounds.js', 2)):
            v = re.search('<script src="' + re.escape(name) + r'\?v=(\d+)"></script>', html)
            self.assertTrue(v and int(v.group(1)) >= at_least, name)
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 2)

    def test_the_airship_stays_clear_of_the_text(self):
        worlds = text('ten-lanterns-worlds.js')
        city = worlds[worlds.index('WORLDS.city'):]
        city = city[:city.index('WORLDS.', 20)] if 'WORLDS.' in city[20:] else city
        ship = re.search(r"<g class=\"vb\" transform=\"translate\((\d+) (\d+)\) scale\(([.\d]+)\)\"><g' \+ an\('bob'", city)
        self.assertIsNotNone(ship, 'the airship should be moored, bobbing, not crossing the screen')
        x, y, s = int(ship.group(1)), int(ship.group(2)), float(ship.group(3))
        self.assertGreaterEqual(x - 270 * s, 1300, 'the airship should sit in the right-hand band, outside the round card')
        self.assertNotIn("an('cross'", city)
        self.assertIn('.tlw .vb{transform-box:view-box}', worlds)

    def test_the_lift_only_goes_down_when_it_can(self):
        rounds = text('ten-lanterns-rounds.js')
        self.assertNotIn("'Going down.'", rounds)
        self.assertIn("'Still on the ground floor.'", rounds)
        self.assertIn("' stayed on the ground floor.'", rounds)
        self.assertIn("'Down a floor.'", rounds)

    def test_targets_double_with_the_points_on_the_last_spin(self):
        rounds = text('ten-lanterns-rounds.js')
        self.assertIn("const need = 'bring home ' + 20 * c.mult + ' or more to light it';", rounds)
        self.assertNotIn("need: 'bring home 20 or more to light it'", rounds)
        self.assertIn("need: 'surface with ' + 18 * c.mult + ' or more to light it'", rounds)
        self.assertIn("In the hold: <b>' + pot * m + '</b>", rounds)
        self.assertIn('too little to light the lantern', rounds)

    def test_the_result_card_hides_the_scene_behind_it(self):
        html = text('ten-lanterns.html')
        card = re.search(r'#roundEnd\{width:[^}]*\}', html).group(0)
        alpha = float(re.search(r'background:rgba\(10,12,34,([.\d]+)\)', card).group(1))
        self.assertGreaterEqual(alpha, .94)
        self.assertIn('backdrop-filter:blur(', card)

    def test_mixed_leaves_out_the_easiest_tier_and_rises(self):
        html = text('ten-lanterns.html')
        rise = re.search(r'const riseTiers = [^\n]*\n', html).group(0)
        take = re.search(r'function takeRising\([^\n]*\n', html).group(0)
        tiers = re.search(r'function tiersFor\(topic, diff\)\{[^\n]*\n[^\n]*\n', html).group(0)
        out = node('const TIER = { k: 1, e: 2, m: 3, h: 4 }; const bankFor = () => ({1: [1], 2: [1], 3: [1], 4: [1]});' + rise + take + tiers + """
            const pool = [1, 2, 3, 4, 2, 3, 4, 2, 3, 4].map((t, i) => ({ tier: t, q: 'q' + i }));
            const early = takeRising(pool.slice(), 0).tier, late = takeRising(pool.slice(), .9).tier;
            console.log(JSON.stringify({ mix: tiersFor('gk', 'mix'), easy: tiersFor('gk', 'k'), r0: riseTiers(0), r1: riseTiers(.5), r2: riseTiers(.9), early, late }));""")
        self.assertEqual(out.returncode, 0, out.stderr)
        got = json.loads(out.stdout)
        self.assertEqual(got['mix'], ['2', '3', '4'])
        self.assertEqual(got['easy'], ['1'])
        self.assertEqual(got['r0'], [2, 3]); self.assertEqual(got['r1'], [2, 3, 4]); self.assertEqual(got['r2'], [3, 4])
        self.assertEqual(got['early'], 2); self.assertEqual(got['late'], 3)
        self.assertIn("lv === 'mix' ? takeRising(list, S.spins ? S.spin / S.spins : 0) : list.shift()", html)
        self.assertIn('takeRising(mixed, Math.floor(j / 12) / 5)', html)

    def test_names_keep_their_accents(self):
        banks = text('questions.js') + text('ruffled-topics.js') + text('ten-lanterns-rounds.js')
        bare = ['Bogota', 'Brasilia', 'Reykjavik', 'Sao Paulo', 'Asuncion', 'Pele"', 'Beyonce', 'Dvorak', 'Durer', 'Bronte',
                'Saint-Saens', 'Schrodinger', 'Rene Descartes', 'Rene Magritte', 'Gabriel Garcia Marquez', 'Les Miserables',
                'Frederic Chopin', 'Hernan Cortes', 'Paul Cezanne', 'Emile Zola', 'El Nino', 'deja vu', 'Dail Eireann']
        for word in bare:
            self.assertIsNone(re.search(r'(?<![\wÀ-ɏ])' + re.escape(word) + r'(?![\wÀ-ɏ])', banks), word)
        for word in ('Bogotá', 'Brasília', 'Reykjavík', 'São Paulo', 'Pelé', 'Dvořák', 'Brontë', 'René Descartes', 'Les Misérables'):
            self.assertIn(word, banks)

    def test_the_continents_questions_are_safe(self):
        q = text('questions.js')
        self.assertNotIn('How many continents are there on Earth?', q)
        self.assertNotIn('the only country that occupies an entire continent', q)
        self.assertIn('{q:"Which country is often called the island continent?", correct:"Australia"', q)
        self.assertNotIn('only country that covers a whole continent', text('ten-lanterns-rounds.js'))

    def test_question_banks_still_load(self):
        out = node("global.window = global; require('./questions.js'); require('./ruffled-topics.js');"
                   "const banks = Object.assign({ gk: TB.bank('gk') }, window.RF_BANK); let n = 0, bad = 0;"
                   "for (const t in banks) for (const k in banks[t]) for (const q of banks[t][k]) { n++; if (new Set([q.correct].concat(q.wrong.slice(0, 3))).size !== 4) bad++; }"
                   "console.log(JSON.stringify({ n, bad }));")
        self.assertEqual(out.returncode, 0, out.stderr)
        got = json.loads(out.stdout)
        self.assertGreater(got['n'], 4000)
        self.assertEqual(got['bad'], 0)


if __name__ == '__main__':
    unittest.main()
