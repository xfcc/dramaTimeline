import sqlite3
import unittest

from database import build, scope
from candidates import parse_page
from source import parse

URL = 'https://m.douban.com/movie/subject/123/'
PAGE = f"""
<meta property="og:url" content="{URL}">
<div class="sub-title">样例</div>
<div class="sub-original-title">样例（2002）</div>
<meta itemprop="reviewCount" content="1200">
<meta itemprop="ratingValue" content="8.5">
"""


class RatingsTest(unittest.TestCase):
    def test_source(self):
        record = parse(PAGE, URL)
        self.assertEqual((record['rating'], record['votes']), (8.5, 1200))
        for invalid in ('', PAGE.replace('1200', '1.2万'), PAGE.replace('8.5', '11'),
                        PAGE.replace('123/', '456/')):
            with self.assertRaises(ValueError):
                parse(invalid, URL)

    def test_selection(self):
        for rating, votes, label in [
            (9.8, None, '未达标'), (9.8, 4999, '未达标'), (7.5, 5000, '前台'),
            (7.4, 50000, '未达标'), (7.4, 50001, '前台'),
        ]:
            self.assertEqual(scope(dict(douban_rating=rating, douban_rating_count=votes),
                                   dict(start_year=1900), True), label)
        self.assertEqual(scope(dict(douban_rating=9, douban_rating_count=90000),
                               dict(start_year=1900), False), '无人物关联')

    def test_list_page(self):
        page = parse_page("""
          <title>样例</title>
          <div class="doulist-item"><div class="title">
          <a href="https://movie.douban.com/subject/123/"><img src="a"/>第一版</a></div>
          <span class="rating_nums">7.5</span><span>(10000人评价)</span></div>
          <div class="doulist-item">无权限</div>
          <link rel="next" href="https://www.douban.com/doulist/2/?start=25&amp;sort=time"/>
        """)
        self.assertEqual(page['gaps'], 1)
        self.assertTrue(page['next'].endswith('25&sort=time'))
        self.assertEqual(page['items'][0]['votes'], 10000)
        self.assertEqual(page['items'][0]['title'], '第一版')
        with self.assertRaises(ValueError):
            parse_page('<title>请求失败</title>')

    def test_history(self):
        catalog = [dict(id='test', dynasty_id='unassigned', title='样例', release_year=2003,
                        rating_source='https://movie.douban.com/subject/123/')]
        seed = [dict(subject='123', date='2026-12-17', year=2002, rating=8.4,
                     votes=1150, url='sample')]
        new = dict(parse(PAGE, URL), subject='123', checked='2026-12-30T11:00:00+08:00')
        records = [new, dict(new, checked='2026-12-31', year=2001, votes=9999),
                   dict(subject='123', checked='2027-01-01', error='HTTP 429')]
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        for _ in range(2):
            with db:
                build(db, catalog, seed, records)
        self.assertEqual(db.execute('select count(*) from observations').fetchone(), (4,))
        self.assertEqual(db.execute('select rating, votes, rating_change, votes_change from latest')
                         .fetchone(), (8.5, 1200, 0.1, 50))
        self.assertEqual(db.execute("select count(*) from observations where status='待复核'")
                         .fetchone(), (1,))


if __name__ == '__main__':
    unittest.main()
