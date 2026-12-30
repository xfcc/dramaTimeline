import html
import re
import subprocess


def fetch(subject):
    url = f'https://m.douban.com/movie/subject/{subject}/'
    result = subprocess.run(['curl', '-sS', '--max-time', '20', '-w', '\n%{http_code}', url],
                            capture_output=True, check=True)
    body, status = result.stdout.decode().rsplit('\n', 1)
    if status not in ('302', '200'):
        raise ValueError('HTTP ' + status)
    return parse(body, url)


def parse(body, url):
    def extract(pattern):
        match = re.search(pattern, body)
        if not match:
            raise ValueError('missing ' + pattern[:36])
        return html.unescape(match[1]).strip()

    if extract(r'property="og:url" content="([^"]+)"') != url:
        raise ValueError('subject mismatch')
    title = extract(r'class="sub-title">([^<]+)<')
    year = int(extract(r'class="sub-original-title">[^<]*（(\d{4})）'))
    rating = float(extract(r'itemprop="ratingValue" content="([\d.]+)"'))
    votes = int(extract(r'itemprop="reviewCount" content="(\d+)"'))
    if not (0 < rating <= 10 and votes > 0):
        raise ValueError('invalid rating or count')
    return dict(url=url, title=title, year=year, rating=rating, votes=votes)
