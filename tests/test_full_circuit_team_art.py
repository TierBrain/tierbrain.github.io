"""The Full Circuit Team pages show pictures on the big screen, and tonight's code is readable."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HOSTS = ("full-circuit-host.html", "full-circuit-bible-host.html")


class TeamArtTests(unittest.TestCase):
    def test_lobby_room_and_ending_have_pictures(self):
        for name in HOSTS:
            html = (ROOT / name).read_text(encoding="utf-8")
            with self.subTest(page=name):
                for el in ('id="lobbyArt"', 'id="aArt"', 'id="eArt"'):
                    self.assertEqual(html.count(el), 1, el)
                # every screen change repaints its picture
                self.assertIn("s.hidden = (s.id !== id); }); paintArt(id); }", html)
                self.assertIn("function paintArt(id){", html)
                # the lobby picture sits in its own column beside the heading, not over the panels
                lobby = html[html.index('<section class="screen" id="lobby">'):html.index('<div class="lobby">')]
                self.assertEqual(lobby.count("<div"), lobby.count("</div>"))
                self.assertIn('<div class="lobby-head">', lobby)

    def test_code_is_readable_on_its_panel(self):
        for name in HOSTS:
            html = (ROOT / name).read_text(encoding="utf-8")
            with self.subTest(page=name):
                rule = re.search(r"\.code\{[^}]*\}", html).group(0)
                self.assertIn("color:var(--glyph)", rule)
                self.assertNotIn("brass-hi", rule)

    def test_pictures_only_move_with_transform_and_opacity(self):
        for name in HOSTS:
            html = (ROOT / name).read_text(encoding="utf-8")
            with self.subTest(page=name):
                frames = re.search(r"@keyframes tvHalo\{(.*?)\}\}", html).group(1)
                self.assertNotRegex(frames, r"width|height|left|top|margin|filter")

    def test_both_team_pages_stay_in_step(self):
        a = (ROOT / HOSTS[0]).read_text(encoding="utf-8")
        b = (ROOT / HOSTS[1]).read_text(encoding="utf-8")
        for marker in ("/* the big screen's pictures", "function paintArt(id){", 'class="tv-art scene-art" id="eArt"'):
            self.assertIn(marker, a)
            self.assertIn(marker, b)


if __name__ == "__main__":
    unittest.main()
