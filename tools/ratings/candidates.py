"""Import public Douban lists, preserving dated evidence separately from the site."""
import argparse
import csv
import datetime
import html
import json
import re
import sqlite3
import subprocess
import time
from contextlib import closing
from zoneinfo import ZoneInfo

from database import DIRECTORY, ROOT, RULE

BASE = DIRECTORY / 'candidates'
TZ = ZoneInfo('Asia/Shanghai')


def plain(value):
    return ' '.join(html.unescape(re.sub('<[^>]+>', ' ', value)).split())


def parse_page(body):
    title = re.search(r'<title>(.*?)</title>', body, re.S)
    chunks = body.split('class="doulist-item"')[1:]
    if not title or not chunks:
        raise ValueError('未取得公开片单内容')
    rows = []
    for chunk in chunks:
        link = re.search(r'<div class="title">.*?movie.douban.com/subject/(\d+)/"[^>]*>(.*?)</a>', chunk, re.S)
        if not link:
            continue
        year = re.search(r'年份:\s*(\d{4})', chunk)
        score = re.search(r'class="rating_nums">([\d.]+)<', chunk)
        votes = re.search(r'\((\d+)人评价\)', chunk)
        meta = re.search(r'class="abstract">(.*?)</div>', chunk, re.S)
        rows.append(dict(subject=link[1], title=plain(link[2]), year=int(year[1]) if year else None,
                         rating=float(score[1]) if score else None, votes=int(votes[1]) if votes else None,
                         info=plain(meta[1]) if meta else ''))
    nxt = re.search(r'rel="next" href="([^"]+)"', body)
    return dict(name=plain(title[1]), items=rows, gaps=len(chunks)-len(rows),
                next=html.unescape(nxt[1]) if nxt else None)


def scan(url):
    match = re.fullmatch(r'https://www.douban.com/doulist/(\d+)/?(?:\?.*)?', url)
    if not match:
        raise ValueError('请提供豆瓣公开豆列链接')
    list_id = match[1]
    root = f'https://www.douban.com/doulist/{list_id}/'
    url = root
    seen = set()
    while url:
        if not url.startswith(root) or url in seen or len(seen) >= 100:
            raise ValueError('请核对分页地址')
        seen.add(url)
        time.sleep(2)
        body = subprocess.check_output(['curl', '-fsS', '--max-time', '25', url], text=True)
        checked = datetime.datetime.now(TZ)
        page = parse_page(body)
        page.update(url=url, checked=checked.isoformat(timespec='seconds'))
        path = BASE / f'{checked.date()}-{list_id}-{len(seen):03}.json'
        path.write_text(json.dumps(page, ensure_ascii=False, indent=2))
        url = page['next']


def rebuild():
    pages = [json.loads(p.read_text()) for p in sorted(BASE.glob('*.json'))]
    reviews = BASE / 'reviews.csv'
    decisions = {}
    if reviews.exists():
        with reviews.open(encoding='utf-8-sig') as f:
            decisions = {r['subject']:(r['decision'], r['reason']) for r in csv.DictReader(f)}
    catalog = {d['rating_source'].split('/')[-2]:d['id'] for d in json.loads((ROOT/'data/dramas.json').read_text()) if d.get('rating_source')}
    with closing(sqlite3.connect(DIRECTORY/'douban.sqlite3')) as db, db:
        db.executescript("""
          BEGIN;
          DROP VIEW IF EXISTS candidates;
          DROP TABLE IF EXISTS list_entries;
          DROP TABLE IF EXISTS list_pages;
          DROP TABLE IF EXISTS candidate_review;
          CREATE TABLE list_pages(url TEXT, checked TEXT, name TEXT, gaps INTEGER, PRIMARY KEY(url,checked));
          CREATE TABLE list_entries(subject TEXT, title TEXT, year INTEGER, rating REAL, votes INTEGER,
            info TEXT, url TEXT, checked TEXT, PRIMARY KEY(subject,url,checked));
          CREATE TABLE candidate_review(subject TEXT PRIMARY KEY, drama_id TEXT, decision TEXT, reason TEXT);
        """)
        subjects = set()
        for page in pages:
            db.execute('INSERT INTO list_pages VALUES (:url,:checked,:name,:gaps)',page)
            for row in page['items']:
                subjects.add(row['subject'])
                db.execute('INSERT OR IGNORE INTO list_entries VALUES (:subject,:title,:year,:rating,:votes,:info,:url,:checked)',
                           dict(row,url=page['url'],checked=page['checked']))
        for subject in subjects:
            action,reason=decisions.get(subject,('待核',''))
            db.execute('INSERT INTO candidate_review VALUES (?,?,?,?)',(subject,catalog.get(subject),action,reason))
        db.execute(f"""
          CREATE VIEW candidates AS WITH ranked AS (
            SELECT *,row_number() OVER (PARTITION BY subject ORDER BY checked DESC,url) AS n
            FROM list_entries
          )
          SELECT subject,title,year,rating,votes,CASE
            WHEN drama_id IN (SELECT id FROM dramas WHERE scope='无关联') THEN '无关联'
            WHEN drama_id IN (SELECT id FROM dramas WHERE scope='仅存档') THEN '仅存档'
            WHEN drama_id IS NOT NULL THEN '已收录'
            WHEN decision='排除' THEN '不收录'
            WHEN (rating >= {float(RULE['rating'])} AND votes >= {int(RULE['minRatingVotes'])})
                 OR votes > {int(RULE['votes'])}
                THEN CASE WHEN decision='历史题材' THEN '达标待补录' ELSE '达标待核题材' END
            WHEN rating IS NULL OR votes IS NULL THEN '待出分或核数'
            ELSE '未达标' END AS status,decision,reason,info,checked,url,drama_id
          FROM ranked JOIN candidate_review USING(subject) WHERE n=1
        """)
        rows = db.execute("""SELECT title,year,rating,votes,status,decision,reason,subject,
                 'https://movie.douban.com/subject/'||subject||'/',info,checked,url,drama_id
                 FROM candidates ORDER BY CASE status WHEN '达标待补录' THEN 1 WHEN '达标待核题材' THEN 2
                   WHEN '未达标' THEN 3 WHEN '待出分或核数' THEN 4 WHEN '不收录' THEN 5 ELSE 6 END,
                   votes DESC,rating DESC""").fetchall()
        def write_csv(filename, values):
            with (DIRECTORY / filename).open('w', encoding='utf-8-sig', newline='') as f:
                out = csv.writer(f)
                out.writerow('剧名 年份 评分 评价人数 状态 题材初筛 备注 豆瓣ID 豆瓣条目 片单资料 读取时间 取数页 已收录ID'.split())
                out.writerows(values)

        write_csv('候选剧集.csv', rows)
        write_csv('达标待补录.csv', (r for r in rows if r[4] == '达标待补录'))
        print('pages, gaps, entries, unique', len(pages),sum(p['gaps'] for p in pages),
              db.execute('select count(*) from list_entries').fetchone()[0],len(rows))
        print(db.execute('select status,count(*) from candidates group by status').fetchall())


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('urls',nargs='*')
    parser.add_argument('--refresh', action='store_true', help='重新读取已登记的全部豆列')
    args=parser.parse_args()
    BASE.mkdir(parents=True, exist_ok=True)
    urls = set(args.urls)
    if args.refresh:
        urls.update(json.loads(p.read_text())['url'] for p in BASE.glob('*-001.json'))
    for url in sorted(urls):
        scan(url)
    rebuild()
