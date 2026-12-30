"""Build the private SQLite database and review CSV from local observations."""
import argparse
import csv
import json
import pathlib
import sqlite3
from contextlib import closing

ROOT = pathlib.Path(__file__).resolve().parents[2]
RULE = json.loads((ROOT / 'web/lib/selection.json').read_text())
DIRECTORY = ROOT / 'docs/knowledge/ratings'

# Verified alternate titles are scoped to individual Douban versions.
ALIASES = {'3237723': '三国', '27087788': '虎啸龙吟', '4917905': '宫', '4922787': '后宫·甄嬛传'}

SCHEMA = """
DROP VIEW IF EXISTS latest;
DROP TABLE IF EXISTS dramas;
CREATE TABLE dramas (
  subject TEXT PRIMARY KEY, id TEXT UNIQUE NOT NULL, title TEXT NOT NULL,
  release_year INTEGER NOT NULL, url TEXT UNIQUE NOT NULL, dynasty TEXT NOT NULL, scope TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS observations (
  subject TEXT NOT NULL, observed TEXT NOT NULL, source TEXT NOT NULL,
  douban_title TEXT, douban_year INTEGER,
  rating REAL CHECK (rating > 0 AND rating <= 10),
  votes INTEGER CHECK (votes > 0),
  status TEXT NOT NULL, PRIMARY KEY(subject, observed)
);
CREATE VIEW latest AS
WITH valid AS (
  SELECT *, lag(observed) OVER w AS previous_date,
         lag(rating) OVER w AS previous_rating, lag(votes) OVER w AS previous_votes
  FROM observations WHERE status IN ('历史','已核对')
  WINDOW w AS (PARTITION BY subject ORDER BY observed)
), ranked AS (
  SELECT *, row_number() OVER (PARTITION BY subject ORDER BY observed DESC) AS n
  FROM valid
)
SELECT d.*, r.observed, r.rating, r.votes,
       rank() OVER (ORDER BY r.rating DESC) AS rating_rank,
       rank() OVER (ORDER BY r.votes DESC) AS votes_rank,
       r.previous_date, round(r.rating-r.previous_rating,1) AS rating_change,
       r.votes-r.previous_votes AS votes_change,
       r.douban_title, r.douban_year, r.source
FROM dramas d LEFT JOIN ranked r ON d.subject=r.subject AND r.n=1;
"""


def scope(drama, dynasty, linked):
    if dynasty['start_year'] is None:
        return '仅存档'
    if not linked:
        return '无关联'
    votes = drama.get('douban_rating_count') or 0
    high_score = (drama.get('douban_rating') or 0) >= RULE['rating'] and votes >= RULE['minRatingVotes']
    if high_score or votes > RULE['votes']:
        return '前台'
    return '未达标'


def build(db, catalog, baseline, records):
    db.executescript('BEGIN;\n' + SCHEMA)
    dynasties = {d['id']: d for d in json.loads((ROOT / 'data/dynasties.json').read_text())}
    linked = {row['drama_id'] for name in ('drama-people', 'drama-events')
              for row in json.loads((ROOT / 'data' / (name + '.json')).read_text())}
    current = {}
    for d in catalog:
        subject = d['rating_source'].split('/')[-2]
        current[subject] = d
        dynasty = dynasties[d['dynasty_id']]
        db.execute('INSERT INTO dramas VALUES (?,?,?,?,?,?,?)',
                   (subject, d['id'], d['title'], d['release_year'], d['rating_source'],
                    dynasty['name'], scope(d, dynasty, d['id'] in linked)))
    years = {}
    for b in baseline:
        years[b['subject']] = int(b['year'])
        db.execute('INSERT OR IGNORE INTO observations VALUES (?,?,?,NULL,?,?,?,?)',
                   (b['subject'], b['date'], b['url'], b['year'], b['rating'], b['votes'], '历史'))
    for row in records:
        s = row['subject']
        d = current.get(s)
        if not d:
            continue
        url = f'https://m.douban.com/movie/subject/{s}/'
        status = row.get('error')
        if not status:
            matched = (row['url'] == url and row['title'] in (d['title'], ALIASES.get(s))
                       and row['year'] == years.get(s, d['release_year']))
            status = '已核对' if matched else '待复核'
        db.execute('INSERT OR REPLACE INTO observations VALUES (?,?,?,?,?,?,?,?)',
                   (s, row['checked'], url, row.get('title'), row.get('year'),
                    row.get('rating'), row.get('votes'), status))


def export(db, day, path):
    rows = db.execute("""
        SELECT title, release_year, rating, votes, rating_rank, votes_rank,
               observed, previous_date, rating_change, votes_change,
               CASE WHEN substr(observed,1,10)=? THEN '已核对'
                    ELSE coalesce((SELECT status FROM observations o
                      WHERE o.subject=l.subject AND substr(o.observed,1,10)=?
                      ORDER BY o.observed DESC LIMIT 1),'本轮未取得') END,
               douban_title, douban_year, subject, url, source, id, dynasty, scope
        FROM latest l ORDER BY votes DESC, title
    """, (day, day)).fetchall()
    with path.open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f)
        writer.writerow('剧名 首播年 豆瓣评分 评价人数 评分排名 人数排名 有效数据日期 上次日期 评分变化 人数变化 本轮状态 豆瓣剧名 豆瓣年份 豆瓣ID 豆瓣条目 取数页 剧集ID 时期 当前范围'.split())
        writer.writerows(rows)
    template = pathlib.Path(__file__).with_name('review.html').read_text()
    template = template.replace('RATING_TOKEN', str(RULE['rating'])).replace('VOTES_TOKEN', str(RULE['votes']))
    template = template.replace('MIN_COUNT_TOKEN', str(RULE['minRatingVotes']))
    payload = json.dumps(rows, ensure_ascii=False).replace('<', r'\u003c')
    (path.parent / '选剧试算.html').write_text(
        template.replace('DAY_TOKEN', day).replace('DATA_TOKEN', payload))
    missing = [r[0] for r in rows if r[10] != '已核对']
    print(f'{day} 核对完成 {len(rows)-len(missing)}/{len(rows)}', *missing)
    return len(missing)


def sync(db, catalog, day):
    # Only apply a complete, verified snapshot. Never backdate the public catalog.
    changes = {}
    for subject, rating, votes, observed in db.execute(
            'SELECT subject, rating, votes, observed FROM latest'):
        if not observed or observed[:10] != day:
            raise ValueError('本轮数据不完整')
        changes[subject] = (rating, votes)
    for drama in catalog:
        if drama.get('rating_date', '') > day:
            raise ValueError('已有更新的评分')
        rating, votes = changes[drama['rating_source'].split('/')[-2]]
        drama.update(douban_rating=int(rating) if rating.is_integer() else rating,
                     douban_rating_count=votes, rating_date=day)
    target = ROOT / 'data/dramas.json'
    temporary = target.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')
    temporary.replace(target)


def main(apply=False):
    catalog = json.loads((ROOT / 'data/dramas.json').read_text())
    files = sorted(DIRECTORY.glob('????-??-??.jsonl'))
    records = (json.loads(line) for file in files for line in file.read_text().splitlines())
    with closing(sqlite3.connect(DIRECTORY / 'douban.sqlite3')) as db:
        baseline = DIRECTORY / 'baseline.csv'
        with db:
            if baseline.exists():
                with baseline.open() as f:
                    build(db, catalog, csv.DictReader(f), records)
            else:
                build(db, catalog, [], records)
        day = files[-1].stem
        missing = export(db, day, DIRECTORY / '剧集豆瓣评分.csv')
        if apply and not missing:
            sync(db, catalog, day)
            return main()
        return bool(missing)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply', action='store_true', help='将完整快照同步到剧集目录')
    raise SystemExit(main(parser.parse_args().apply))
