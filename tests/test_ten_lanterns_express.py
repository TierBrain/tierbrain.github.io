"""Ten Lanterns Builds 7 and 8: the Night Express, the Lantern Tour to a timetable, with the streamliner running
between worlds into a station dressed for each one."""
import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IDS = ['rome', 'submarine', 'flight', 'railway', 'galleon', 'cave', 'balloon', 'manor', 'bigtop', 'city']


def text(name):
    return (ROOT / name).read_text(encoding='utf-8')


class TheNightExpress(unittest.TestCase):
    def assertIn(self, a, b, msg=None):
        self.assertTrue(a in b, msg or repr(a) + ' is missing')

    def test_every_world_has_a_station_and_every_journey_draws(self):
        out = subprocess.run(['node', '-e', """
            global.window = global; require('./ten-lanterns-express.js');
            const ids = %s, res = {};
            for (const to of ids) { const s = TL_EXPRESS.scene('rome', to, { due: 'DUE 19:12', status: 'ON TIME', late: 0 }); res[to] = [s.startsWith('<svg class="tlx"'), s.endsWith('</svg>'), s.includes(TL_EXPRESS.STATIONS[to].toUpperCase())]; }
            console.log(JSON.stringify({ res, names: TL_EXPRESS.STATIONS, start: TL_EXPRESS.START, ms: TL_EXPRESS.RUN_MS }));""" % json.dumps(IDS)],
            capture_output=True, text=True, timeout=60, cwd=ROOT)
        self.assertEqual(out.returncode, 0, out.stderr)
        got = json.loads(out.stdout)
        self.assertEqual(sorted(got['names']), sorted(IDS))
        for to in IDS:
            self.assertEqual(got['res'][to], [True, True, True], to)
        self.assertEqual(got['names']['city'], 'Smoke City Terminus')
        self.assertLessEqual(got['ms'], 6000)   # a journey is short

    def test_the_journey_moves_cheaply_and_holds_still_when_asked(self):
        js = text('ten-lanterns-express.js')
        frames = re.findall(r'@keyframes (tlx-[\w-]+)\{(.*?)\}\n', js)
        self.assertGreaterEqual(len(frames), 8)
        for name, body in frames:
            props = set(re.findall(r'([a-z-]+):', body))
            self.assertLessEqual(props, {'transform', 'opacity'}, name)
        self.assertIn('@media (prefers-reduced-motion:reduce){.tlx *{animation:none!important}}', js)
        for word in ('filter', 'crystal', 'zone', 'vortex', 'time machine', 'wedge', 'london', 'paris'):
            self.assertNotIn(word, js.lower(), word)

    def test_the_page_runs_the_timetable(self):
        html = text('ten-lanterns.html')
        self.assertRegex(html, r'<script src="ten-lanterns-express\.js\?v=\d+"></script>')
        self.assertIn('<button type="button" data-v="on">The Night Express</button>', html)
        self.assertIn('const LATE_MISS = 2, MAKE_UP = 3, EXPRESS = window.TL_EXPRESS;', html)
        self.assertIn("train: m === 'tour' && cfg.train === 'on', late: 0", html)
        self.assertIn('if (S.train) S.late += LATE_MISS;', html)
        self.assertIn('if (S.train) { if (taker >= 0) S.late = Math.max(0, S.late - MAKE_UP);', html)
        self.assertIn("if (S.train) { busy = true; return ride(S.pos).then(() => { busy = false; enterWorld(); }); }", html)
        self.assertIn('<button class="btn ghost small" id="expressSkip" type="button">Skip</button>', html)
        self.assertIn("gold: (album.gold || 0) + (S.train && S.late === 0 ? 1 : 0)", html)
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 7)


    def test_every_station_is_dressed_for_its_world(self):
        js = text('ten-lanterns-express.js')
        dress = js[js.index('const DRESS = {'):js.index('function station(id, poster)')]
        keys = re.findall(r"\n  ([a-z]+): \(\) =>", dress)
        self.assertEqual(sorted(keys + ['city']), sorted(IDS))
        for name in ('Arena Halt', 'Harbour Pier', 'Airfield Halt', 'Summit Junction', 'Storm Quay', 'Snowline End', 'Meadow Halt', 'Manor Road', 'Fairground Siding'):
            self.assertIn("nameBoard('%s'" % name, dress)
        self.assertIn("if (id === 'city') return cityTerminus();", js)
        self.assertIn('return DRESS[id] ? DRESS[id]() :', js)
        html = text('ten-lanterns.html')
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 8)


    def test_a_phone_held_upright_sees_the_whole_journey(self):
        html = text('ten-lanterns.html')
        self.assertIn("const tall = window.innerWidth < window.innerHeight * 1.15;", html)
        self.assertIn("svg.setAttribute('preserveAspectRatio', tall ? 'xMidYMid meet' : 'xMidYMin slice'); if (tall) svg.setAttribute('viewBox', '90 0 1420 900');", html)
        self.assertIn('<div id="express" hidden><div id="expressBoard" aria-live="polite"></div>', html)
        self.assertIn('#express.tall .tlx-board{display:none}', html)
        self.assertIn('#expressSkip{position:absolute;right:18px;bottom:18px;z-index:2;background:#0f1830}', html)
        js = text('ten-lanterns-express.js')
        self.assertIn('<clipPath id="tlx-frame"><rect width="1600" height="900"/></clipPath>', js)
        self.assertIn('preserveAspectRatio="xMidYMin slice"', js)
        build = re.search(r'<div id="buildTag">Build (\d+)</div>', html)
        self.assertTrue(build and int(build.group(1)) >= 9)


if __name__ == '__main__':
    unittest.main()
