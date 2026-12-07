"""LXX on a wide screen: the scene and the question sit side by side, with or without the TV button."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "lxx.html").read_text(encoding="utf-8")


def block(opening):
    start = HTML.index(opening)
    depth, i = 0, HTML.index("{", start)
    while True:
        if HTML[i] == "{": depth += 1
        elif HTML[i] == "}":
            depth -= 1
            if depth == 0: return HTML[start:i + 1]
        i += 1


TV = block("@media (min-width:1000px){")
WIDE = block("@media (min-width:1000px) and (min-aspect-ratio:4/3) and (min-height:560px){")


class LxxWideLayoutTests(unittest.TestCase):
    def test_wide_screens_get_the_side_by_side_level_without_the_tv_button(self):
        self.assertIn("html:not(.tv) #vLevel{", WIDE)
        self.assertIn('"stage turn" "stage q"', WIDE)
        self.assertNotIn("zoom", WIDE)  # normal size: only the TV button scales the page up

    def test_both_layouts_place_the_same_areas(self):
        areas = lambda css: sorted(re.findall(r"#(\w+)(?: \.\w+)?\{grid-area:(\w+)", css))
        self.assertEqual(areas(TV), areas(WIDE))
        self.assertEqual(re.search(r"grid-template-areas:[^;]*", TV).group(0), re.search(r"grid-template-areas:[^;]*", WIDE).group(0))

    def test_senate_fits_the_narrower_column_in_both(self):
        for pre, css in (("html.tv", TV), ("html:not(.tv)", WIDE)):
            with self.subTest(layout=pre):
                self.assertIn(pre + " #qBox .claim .q{padding-right:0}", css)
                self.assertIn(pre + " #qBox .seal-stamp{position:static", css)
                self.assertIn(pre + " #qBox .votes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))", css)
                self.assertIn(pre + " #qBox .votes .thumb{font-size:0", css)

    def test_icon_only_vote_buttons_keep_their_spoken_labels(self):
        row = re.search(r'class="vrow".*?</div>', HTML).group(0)
        self.assertEqual(row.count('aria-label="${esc(s.name)}: Aye, true"'), 1)
        self.assertEqual(row.count('aria-label="${esc(s.name)}: Nay, false"'), 1)


if __name__ == "__main__":
    unittest.main()
