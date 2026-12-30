"""Refresh the local ratings database. Successful subjects are reused for the day."""
import datetime
import json
import re
import subprocess
import time
from zoneinfo import ZoneInfo

from database import DIRECTORY, ROOT, main as rebuild
from source import fetch


def collect():
    DIRECTORY.mkdir(parents=True, exist_ok=True)
    catalog = json.loads((ROOT / 'data/dramas.json').read_text())
    tz = ZoneInfo('Asia/Shanghai')
    today = datetime.datetime.now(tz).date()
    journal = DIRECTORY / f'{today}.jsonl'
    done = set()
    if journal.exists():
        with journal.open() as stream:
            done = {r['subject'] for r in map(json.loads, stream) if 'rating' in r}
    errors = 0
    for drama in catalog:
        subject = re.fullmatch(r'https://movie.douban.com/subject/(\d+)/', drama['rating_source'])[1]
        if subject in done:
            continue
        if datetime.datetime.now(tz).date() != today:
            break
        record = dict(subject=subject)
        try:
            record.update(fetch(subject))
            errors = 0
        except (ValueError, subprocess.CalledProcessError) as exc:
            record['error'] = str(exc)
            errors += 1
        record['checked'] = datetime.datetime.now(tz).isoformat(timespec='seconds')
        with journal.open('a') as out:
            print(json.dumps(record, ensure_ascii=False), file=out)
        if errors >= 3 or record.get('error') in ('HTTP 429', 'HTTP 403'):
            break
        time.sleep(1.6)


if __name__ == '__main__':
    collect()
    raise SystemExit(rebuild())
