"""Ten Lanterns Build 6: the Lantern Tour, the game's own way to play. Ten worlds, each once; a passport for
the night and an album kept on the device."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


class TheLanternTour(unittest.TestCase):
    def assertIn(self, a, b, msg=None):
        self.assertTrue(a in b, msg or repr(a) + ' is missing')

    def test_the_tour_is_the_first_card(self):
        html = text('ten-lanterns.html')
        cards = re.findall(r'<button type="button" data-v="([a-z]+)"[^>]*>', html[html.index('id="mode"'):html.index('</div>', html.index('id="mode"'))])
        self.assertEqual(cards, ['tour', 'solo', 'daily', 'team', 'versus', 'coop'])
        self.assertIn('The Lantern Tour<small>All ten worlds in one night; collect their posters</small>', html)
        self.assertIn(".modes{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}", html)
        self.assertIn("tour: 'Ten worlds, each visited once.", html)
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 6)

    def test_a_tour_is_the_ten_worlds_without_nudges(self):
        html = text('ten-lanterns.html')
        self.assertIn("m === 'tour' ? N : LENGTHS[cfg.length].spins", html)
        self.assertIn("const canNudge = S.mode !== 'daily' && S.mode !== 'tour' && !S.nudged,", html)
        self.assertIn("if (cfg.mode === 'tour') $('lengthField').hidden = true;", html)
        self.assertIn("head = S.mode === 'tour' ? 'Poster stamped'", html)

    def test_the_passport_and_the_album(self):
        html = text('ten-lanterns.html')
        self.assertIn('<ol id="passport" class="stamps" aria-label="Passport"></ol>', html)
        self.assertIn('<ol id="album" class="stamps" aria-label="Your album"></ol>', html)
        self.assertIn("const ALBUM = 'tb-ten-lanterns-album';", html)
        # only real worlds are kept, and every poster ever collected stays
        self.assertIn("album.posters.filter(id => D.some(d => d.id === id))", html)
        self.assertIn("D.map(d => d.id).filter(id => had.includes(id) || got.includes(id))", html)
        self.assertIn(", tour: 'The Lantern Tour' }[g.mode]", html)

    def test_the_simple_round_no_longer_repeats_its_title(self):
        rounds = text('ten-lanterns-rounds.js')
        self.assertNotIn("'Three questions. Two right lights the lantern.'", rounds)
        self.assertIn("'Two right answers light the lantern.'", rounds)


if __name__ == '__main__':
    unittest.main()
