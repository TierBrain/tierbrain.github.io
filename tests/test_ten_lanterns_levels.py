"""Ten Lanterns Build 3: a level for every player (Kids, Easy, Medium, Hard or Mixed) and the ten worlds' own
children's questions."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORLDS = ['rome', 'submarine', 'flight', 'railway', 'galleon', 'cave', 'balloon', 'manor', 'circus', 'city']


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


def node(script):
    return subprocess.run(['node', '-e', script], capture_output=True, text=True, timeout=60, cwd=ROOT)


def question_code():
    """The page's question-picking functions, lifted out so they can be run on their own."""
    html = text('ten-lanterns.html')
    start = html.index('function bankFor(topic)')
    end = html.index('let cfg =', start)
    chunk = html[start:end]
    keep = []
    for name in ('function bankFor', 'function okQ', 'function tiersFor', 'const LEVELS', 'const lev =', 'function poolFor', 'const riseTiers', 'function takeRising'):
        i = chunk.index(name)
        j = chunk.index('\n', i)
        # take following lines that are continuations (indented)
        while chunk[j + 1:j + 3] == '  ':
            j = chunk.index('\n', j + 1)
        keep.append(chunk[i:j])
    return '\n'.join(keep)


class TenLanternsLevels(unittest.TestCase):
    def assertIn(self, a, b, msg=None):
        self.assertTrue(a in b, msg or repr(a) + ' is missing')

    def test_page_loads_the_childrens_questions_and_shows_its_build(self):
        html = text('ten-lanterns.html')
        self.assertIn('<script src="ruffled-topics.js?v=2"></script>\n<script src="ten-lanterns-kids.js?v=1"></script>', html)
        rounds = re.search(r'<script src="ten-lanterns-rounds\.js\?v=(\d+)"></script>', html)
        self.assertTrue(rounds and int(rounds.group(1)) >= 3)
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 3)

    def test_difficulty_offers_kids(self):
        html = text('ten-lanterns.html')
        self.assertIn('<button type="button" data-v="k">Kids</button><button type="button" data-v="e">Easy</button><button type="button" data-v="m">Medium</button><button type="button" data-v="h">Hard</button><button type="button" data-v="mix">Mixed</button>', html)

    def test_each_level_draws_from_its_own_tier(self):
        code = question_code()
        out = node("global.window = global; require('./questions.js'); require('./ruffled-topics.js'); require('./ten-lanterns-kids.js');" + code + """
            const tiers = d => [...new Set(poolFor('gk', d).map(q => q.tier))].sort();
            const kids = poolFor('gk', 'k');
            console.log(JSON.stringify({ k: tiers('k'), e: tiers('e'), m: tiers('m'), h: tiers('h'), mix: tiers('mix'),
              kidsHasWorlds: kids.filter(q => q.w).length, mixHasWorlds: poolFor('gk', 'mix').filter(q => q.w).length,
              oldEasy: lev('1'), oldMedium: lev('2'), oldHard: lev('3'), junk: lev('zzz'), sciK: [...new Set(poolFor('science', 'k').map(q => q.tier))] }));""")
        self.assertEqual(out.returncode, 0, out.stderr)
        got = json.loads(out.stdout)
        self.assertEqual(got['k'], [1]); self.assertEqual(got['e'], [2]); self.assertEqual(got['m'], [3]); self.assertEqual(got['h'], [4])
        self.assertEqual(got['mix'], [2, 3, 4])
        self.assertEqual(got['kidsHasWorlds'], 100)
        self.assertEqual(got['mixHasWorlds'], 0)
        self.assertEqual([got['oldEasy'], got['oldMedium'], got['oldHard'], got['junk']], ['e', 'm', 'h', 'mix'])

    def test_every_player_and_team_can_have_a_level(self):
        html = text('ten-lanterns.html')
        self.assertIn("levelPick(levelOf(cfg.levels, i), 'data-l=\"' + i + '\"'", html)
        self.assertIn("levelPick(levelOf(cfg.teamLevels, i), 'data-tl=\"' + i + '\"'", html)
        self.assertIn("cfg.levels.splice(+b.dataset.rm, 1)", html)
        self.assertIn("'Each at their own level'", html)
        self.assertIn("lev: m === 'daily' ? 'mix' : lv || cfg.diff", html)

    def test_questions_are_drawn_for_whoever_answers(self):
        html = text('ten-lanterns.html')
        self.assertIn("drawQ(){ return { lazy: true }; },", html)
        self.assertIn("if (q && q.lazy) { const d = drawFor(o); q = d.q; o = d.o; }", html)
        # players at different levels take turns rather than race for one question
        self.assertIn("return { q: drawQ(levOf(k)), o: Object.assign({}, o, { open: false, who: k, steal: false }) }; }", html)
        # a harder player cannot steal a gentler player's question
        self.assertIn("RANK[levOf(k)] <= RANK[R.q.lev || 'mix']", html)
        self.assertIn("get turns(){ return multiMode() && levelsDiffer(S.players.map((p, k) => k)); }", html)

    def test_open_rounds_explain_taking_turns(self):
        rounds = text('ten-lanterns-rounds.js')
        self.assertEqual(rounds.count('c.turns ?'), 3)
        self.assertIn('so the questions go round in turn', rounds)

    def test_the_childrens_questions(self):
        out = node("global.window = global; require('./ten-lanterns-kids.js'); console.log(JSON.stringify(TL_KIDS));")
        self.assertEqual(out.returncode, 0, out.stderr)
        qs = json.loads(out.stdout)
        self.assertEqual(len(qs), 100)
        self.assertEqual(len({q['q'] for q in qs}), 100)
        for w in WORLDS:
            self.assertEqual(sum(q['w'] == w for q in qs), 10, w)
        for q in qs:
            self.assertEqual(len(q['wrong']), 3, q['q'])
            self.assertEqual(len({q['correct'], *q['wrong']}), 4, q['q'])
            self.assertTrue(q['q'].endswith('?'), q['q'])
        self.assertNotIn(chr(0x2014), text('ten-lanterns-kids.js'))


if __name__ == '__main__':
    unittest.main()
