"""Buying is easy to find: the plans page is free games plus a clear shop panel, the Quiz Maker shows its paid options
on arrival, and every footer sends shoppers to Etsy first, with Payhip as the second option."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ETSY = 'https://www.etsy.com/uk/shop/TierBrain'
PAYHIP = 'https://payhip.com/TierBrain'
PLANS = (ROOT / 'packs.html').read_text(encoding='utf-8')
MAKER = (ROOT / 'quiz-maker.html').read_text(encoding='utf-8')
SHELL = (ROOT / 'tb-shell.js').read_text(encoding='utf-8')


class ShopClarity(unittest.TestCase):
    def test_plans_page_is_named_for_what_it_is(self):
        self.assertIn('<title>Game Night, Sorted | TierBrain Game Night Plans</title>', PLANS)
        self.assertIn('<p class="kick">Game Night Plans</p>', PLANS)
        self.assertNotIn('nobody has to buy', PLANS)
        self.assertNotIn('nobody has to pay', PLANS)
        self.assertNotRegex(PLANS, r'<h2>[^<]* Pack</h2>')

    def test_plans_page_has_a_shop_panel_with_prices(self):
        shop = PLANS[PLANS.index('<section class="shop" id="shop"'):]
        shop = shop[:shop.index('</section>')]
        self.assertLess(PLANS.index('id="shop"'), PLANS.index('id="party"'))
        for price in ('&pound;7.19', '&pound;15.59', '&pound;23.99'):
            self.assertIn(price, shop)
        go = re.search(r'<p class="shop-go">.*?</p>', shop, re.S).group(0)
        self.assertLess(go.index(ETSY), go.index(PAYHIP))
        for link in re.findall(r'<a [^>]*href="https://[^"]+"[^>]*>', shop):
            self.assertIn('target="_blank"', link)
            self.assertIn('rel="noopener"', link)
        self.assertIn('Date.UTC(2026,11,26)', shop)  # the Christmas items step aside after Boxing Day

    def test_quiz_maker_shows_paid_options_on_arrival(self):
        strip = MAKER[MAKER.index('<p class="mfy">'):MAKER.index('<div class="privacy" id="privacyBox">')]
        self.assertIn('&pound;15.59', strip)
        self.assertIn('&pound;23.99', strip)
        self.assertLess(MAKER.index('<p class="mfy">'), MAKER.index('id="occT"'))

    def test_game_page_footers_send_shoppers_to_etsy_first(self):
        shop = re.search(r'<p class="tb-shop">.*?</p>', SHELL).group(0)
        self.assertLess(shop.index(ETSY), shop.index(PAYHIP))
        self.assertIn('<a href="%s" target="_blank" rel="noopener">Shop</a>' % ETSY, SHELL)


if __name__ == '__main__':
    unittest.main()
