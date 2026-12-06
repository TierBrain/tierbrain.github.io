"""The two Bible game pages (the hidden bible-games.html and the public youth.html) list every Bible game,
describe First Finger: Bible as it plays now, and keep their game counts in step with their cards."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

WORDS = {9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen'}

# Every Bible game and the link that opens it.
GAMES = {
    'Chapter & Verse': 'show.html',
    'Twelve Lamps': 'twelve-lamps.html',
    'Hold The Throne: Bible': 'throne-bible.html',
    'Full Circuit: Bible Edition, together': 'full-circuit-bible-host.html',
    'First Finger: Bible': 'first-finger-bible.html',
    'Spines: Bible Edition': 'spines-bible.html',
    'Ruffled Feathers: The Ark': 'ruffled-feathers.html?scene=ark',
    'Full Circuit: Bible Edition': 'full-circuit-bible.html',
    'Smudged: Bible Edition': 'smudged-bible.html',
    'Five Clues: Bible': 'five-clues-bible.html',
    'The Bible Quiz': 'bible-quiz.html',
}

# Pages with "bible" in the name that are helpers, not games of their own.
HELPERS = {'bible-games.html', 'throne-bible-play.html', 'throne-bible-rules.html', 'full-circuit-bible-rules.html'}


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def hrefs(html):
    return set(re.findall(r'href="([^"#]+)"', html))


class BibleGamesPage(unittest.TestCase):
    html = read('bible-games.html')

    def test_lists_every_bible_game(self):
        links = hrefs(self.html)
        for title, href in GAMES.items():
            self.assertIn(href, links, title)
            self.assertIn('<h3>%s</h3>' % title.replace('&', '&amp;'), self.html, title)

    def test_every_bible_game_page_is_listed(self):
        """A new *-bible page should be added to this page too."""
        listed = {h.split('?')[0] for h in hrefs(self.html)}
        for path in ROOT.glob('*bible*.html'):
            if path.name not in HELPERS:
                self.assertIn(path.name, listed, path.name + ' is a Bible game but bible-games.html does not link to it')

    def test_count_matches_the_cards(self):
        n = len(re.findall(r'<article class="game', self.html))
        self.assertEqual(n, len(GAMES))
        word = WORDS[n]
        self.assertIn('<p class="lead">%s free games' % word.capitalize(), self.html)
        self.assertIn('content="%s free Bible games' % word.capitalize(), self.html)
        self.assertNotRegex(self.html, r'\bNine free\b')

    def test_first_finger_is_described_as_it_plays_now(self):
        i = self.html.index('<h3>First Finger: Bible</h3>')
        card = self.html[self.html.rindex('<article', 0, i):self.html.index('</article>', i)]
        self.assertIn('answers come first', card)
        self.assertNotIn('wrong buzz', card)
        self.assertNotIn('buzzer race', card)

    def test_stays_out_of_search_engines(self):
        self.assertIn('<meta name="robots" content="noindex, nofollow">', self.html)

    def test_local_links_exist(self):
        for h in hrefs(self.html):
            if h.startswith(('http', 'mailto:', '/')) or not h.split('?')[0].endswith('.html'):
                continue
            self.assertTrue((ROOT / h.split('?')[0]).exists(), h)


class YouthPage(unittest.TestCase):
    html = read('youth.html')

    def test_lists_every_bible_game(self):
        links = hrefs(self.html)
        for title, href in GAMES.items():
            base = href.split('?')[0]
            self.assertTrue(any(h.split('?')[0] == base for h in links), title)
            self.assertIn('<h3>%s</h3>' % title.replace('&', '&amp;'), self.html, title)

    def test_count_matches_the_cards(self):
        n = self.html.count('<a class="g"')
        self.assertEqual(n, len(GAMES))
        word = WORDS[n]
        self.assertIn('<h2>The %s Bible games</h2>' % word, self.html)
        self.assertIn('content="%s free Bible games' % word.capitalize(), self.html)
        self.assertNotIn('five Bible games', self.html)

    def test_first_finger_is_described_as_it_plays_now(self):
        i = self.html.index('<h3>First Finger: Bible</h3>')
        card = self.html[self.html.rindex('<a class="g"', 0, i):self.html.index('</a>', i)]
        self.assertIn('answers come first', card)
        self.assertNotIn('wrong buzz', card)

    def test_ark_link_opens_the_ark(self):
        self.assertIn('href="ruffled-feathers.html?scene=ark"', self.html)
        self.assertIn("get('scene')", read('ruffled-feathers.html'))

    def test_local_links_exist(self):
        for h in hrefs(self.html):
            if h.startswith(('http', 'mailto:', '/')) or not h.split('?')[0].endswith('.html'):
                continue
            self.assertTrue((ROOT / h.split('?')[0]).exists(), h)


if __name__ == '__main__':
    unittest.main()
