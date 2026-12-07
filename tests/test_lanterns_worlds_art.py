"""Ten Lanterns artwork, first set: the Ice Age cave's mouth is a clear night (snow, hills, pines, stars) that the
firelight no longer tints, the cave has depth behind the fire, and the mammoth sits clear of the title; the
submarine has the surface far above, a passing whale and rock spires in the distance; the galleon has a lighthouse
on a rocky point, rigging, a lit stern and spray at the bow."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def world(js, name):
    start = js.index('WORLDS.%s = () => {' % name)
    return js[start:js.index('\n};\n', start)]


class LanternWorldsArt(unittest.TestCase):
    js = (ROOT / 'ten-lanterns-worlds.js').read_text(encoding='utf-8')

    def test_cave_mouth_is_night_and_untinted(self):
        cave = world(self.js, 'cave')
        self.assertIn('<clipPath id="w-cave-mouth">', cave)
        self.assertLess(cave.index('url(#w-cave-fire)'), cave.index('w-cave-mouth'), 'the firelight must be drawn before the night outside')
        self.assertIn('translate(170 330)', cave)   # the mammoth, clear of the title

    def test_submarine_has_depth(self):
        sub = world(self.js, 'submarine')
        self.assertIn('the surface far above', sub)
        self.assertIn('a whale far off', sub)
        self.assertIn('fill="#1c4a52"', sub)

    def test_galleon_has_a_lighthouse_and_rigging(self):
        gal = world(self.js, 'galleon')
        self.assertIn('its lighthouse sweeping the storm', gal)
        self.assertIn('stroke="#3a2410" stroke-width="2"', gal)

    def test_new_art_keeps_the_house_rules(self):
        self.assertNotIn('filter', self.js)
        self.assertNotIn(chr(0x2014), self.js)
        page = (ROOT / 'ten-lanterns.html').read_text(encoding='utf-8')
        self.assertIn('ten-lanterns-worlds.js?v=6', page)
        self.assertIn('<div id="buildTag">Build 13</div>', page)


if __name__ == '__main__':
    unittest.main()
