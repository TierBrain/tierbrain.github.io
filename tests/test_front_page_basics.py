"""The front page says what TierBrain is, shows where to buy, and lists Twelve Lamps for church groups."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOME = (ROOT / 'index.html').read_text(encoding='utf-8')
ADVENT = (ROOT / 'advent.js').read_text(encoding='utf-8')
SHOP = 'https://www.etsy.com/uk/shop/TierBrain'


class FrontPageBasics(unittest.TestCase):
    def test_both_tops_say_what_the_site_is(self):
        hero = HOME[HOME.index('<section class="hero"'):HOME.index('<h1 id="heroTitle">')]
        self.assertIn('<p class="hero-kick">Free quiz and party games</p>', hero)
        intro = HOME[HOME.index('id="advent"'):HOME.index('id="adventQ"')]
        self.assertIn('Free quiz and party games for your phone and the big screen', intro)

    def test_the_shop_is_in_the_header_and_up_top_in_december(self):
        header = HOME[HOME.index('<header class="top">'):HOME.index('</header>')]
        self.assertIn('<a href="%s" target="_blank" rel="noopener">Shop</a>' % SHOP, header)
        self.assertIn('<a href="#tray">All games</a>', header)
        intro = HOME[HOME.index('id="advent"'):HOME.index('id="adventQ"')]
        self.assertIn('href="%s" target="_blank" rel="noopener">Buy the Christmas packs</a>' % SHOP, intro)
        self.assertIn('<div id="adventShop"></div>', intro)
        self.assertIn("shop = document.getElementById('adventShop')", ADVENT)

    def test_chips_are_easy_to_tap(self):
        rule = re.search(r'\.tn-chip\{[^}]*\}', HOME).group(0)
        self.assertIn('min-height:44px', rule)

    def test_twelve_lamps_for_church_groups(self):
        church = HOME[HOME.index('<h3>Church or small group</h3>'):]
        church = church[:church.index('</article>')]
        self.assertIn('<a class="tn-chip" href="twelve-lamps.html">Twelve Lamps</a>', church)
        packs = (ROOT / 'packs.html').read_text(encoding='utf-8')
        bible = packs[packs.index('<h2>Bible Game Night</h2>'):]
        bible = bible[:bible.index('</section>')]
        self.assertIn('href="twelve-lamps.html"', bible)
        self.assertIn('Six ways through Scripture', bible)
        self.assertIn('<loc>https://tierbrain.co/twelve-lamps.html</loc>', (ROOT / 'sitemap.xml').read_text(encoding='utf-8'))


if __name__ == '__main__':
    unittest.main()
