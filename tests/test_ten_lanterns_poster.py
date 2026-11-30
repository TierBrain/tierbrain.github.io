"""Ten Lanterns Builds 4 and 5: the vintage travel-poster look on the start screen, the dial and all ten worlds."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PALETTE = ['#1b2440', '#d6452c', '#f2a93b', '#2f7f7a', '#f3e6c8']


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


class TenLanternsPosterLook(unittest.TestCase):
    def assertIn(self, a, b, msg=None):
        self.assertTrue(a in b, msg or repr(a) + ' is missing')

    def test_page_loads_the_poster_fonts_and_fresh_art(self):
        html = text('ten-lanterns.html')
        self.assertIn('family=Bebas+Neue&family=Oswald:wght@400;500;600;700', html)
        for page in ('ten-lanterns.html', 'ten-lanterns-play.html'):
            v = re.search(r'ten-lanterns-art\.js\?v=(\d+)"', text(page))
            self.assertTrue(v and int(v.group(1)) >= 2, page)
        v = re.search(r'ten-lanterns-worlds\.js\?v=(\d+)"', html)
        self.assertTrue(v and int(v.group(1)) >= 3)
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 4)

    def test_the_skin_uses_the_poster_palette(self):
        html = text('ten-lanterns.html')
        skin = html[html.index('the travel-poster look (Build 4)'):html.index('</style>')]
        for colour in PALETTE:
            self.assertIn(colour, skin)
        self.assertIn("--poster:'Bebas Neue'", skin)
        self.assertIn('.panel{background:var(--cream);color:var(--navy)', skin)
        self.assertIn('box-shadow:10px 10px 0 var(--red)', skin)
        self.assertIn('#turnBox,#landBox{background:var(--cream)', skin)
        # Bebas Neue is capitals only; nothing is forced into capitals, so the page text stays as written
        self.assertNotIn('text-transform:uppercase}', skin.replace('letter-spacing:.32em;text-transform:uppercase;color:var(--saffron)}', ''))
        self.assertIn('<span class="kicker">A quiz adventure in ten worlds</span>', html)

    def test_the_dial_is_a_poster_compass(self):
        html = text('ten-lanterns.html')
        dial = html[html.index('function dialSvg('):html.index("$('heroDial').innerHTML")]
        self.assertIn('<circle r="482" fill="none" stroke="#f3e6c8" stroke-width="18"/>', dial)
        self.assertIn('<circle r="460" fill="#d6452c"', dial)
        self.assertIn('font-family="Oswald,Arial Narrow,sans-serif"', dial)
        self.assertNotIn('font-family="Fraunces', dial)
        self.assertIn('stroke-dasharray="2.5 6"', dial)  # each window is a perforated stamp
        self.assertIn('fill="#222e57"', dial)            # the sunburst on the face

    def test_smoke_city_is_flat_colour(self):
        worlds = text('ten-lanterns-worlds.js')
        city = worlds[worlds.index('WORLDS.city = () => {'):worlds.index('/* ===================================================================== the motion */')]
        self.assertNotIn('url(#w-city', city)
        self.assertNotIn('grad(', city)
        for colour in ("'#1b2440'", "'#d6452c'", "'#f2a93b'", "'#2f7f7a'", "'#f3e6c8'"):
            self.assertIn(colour, city)
        art = text('ten-lanterns-art.js')
        mini = art[art.index('  city: p =>'):art.index('function mini(')]
        self.assertNotIn("sky(p, 'city')", mini)
        self.assertIn('fill="#1b2440"', mini)


    def test_all_ten_worlds_wear_the_poster_colours(self):
        worlds = text('ten-lanterns-worlds.js')
        self.assertIn('const rays = (cx, cy, colour, n) =>', worlds)
        for name in ('rome', 'flight', 'railway', 'balloon', 'manor', 'bigtop'):
            body = worlds[worlds.index('WORLDS.%s = () => {' % name):]
            body = body[:body.index('\n};\n')]
            self.assertIn('rays(', body, name)
        # every sky is one flat colour, or flat bands with hard edges
        for sky in re.findall(r"grad\('w-[a-z]+-sky', (\[\[.*?\]\])\)", worlds):
            stops = re.findall(r"\[([.\d]+), '(#[0-9a-f]{6})'", sky)
            for (o1, c1), (o2, c2) in zip(stops, stops[1:]):
                self.assertTrue(c1 == c2 or o1 == o2, sky)
        # stars are cream, never plain white
        self.assertEqual(re.findall(r"stars\(\d+, \d+, \d+\)", worlds), [])
        # the submarine is red, not yellow
        sub = worlds[worlds.index('WORLDS.submarine = () => {'):]
        self.assertIn("grad('w-sub-hull', [[0, '#d6452c']", sub)
        art = text('ten-lanterns-art.js')
        for sky in re.findall(r"sky: \['(#[0-9a-f]{6})', '(#[0-9a-f]{6})'\]", art)[:9]:
            self.assertEqual(sky[0], sky[1])
        html = text('ten-lanterns.html')
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 5)
        for page in ('ten-lanterns.html', 'ten-lanterns-play.html'):
            v = re.search(r'ten-lanterns-art\.js\?v=(\d+)"', text(page))
            self.assertTrue(v and int(v.group(1)) >= 3, page)
        v = re.search(r'ten-lanterns-worlds\.js\?v=(\d+)"', html)
        self.assertTrue(v and int(v.group(1)) >= 4)


if __name__ == '__main__':
    unittest.main()
