"""Validate crawlability, canonical URLs and the static linked-data graph."""
from pathlib import Path
from html.parser import HTMLParser
import json
import re
import struct
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://strengthoflife.sk/'


class Head(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.meta, self.canonical, self.title, self.ld, self.icons = {}, '', '', '', []
        self.in_title = self.in_ld = False
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'meta':
            self.meta[attrs.get('name') or attrs.get('property')] = attrs.get('content', '')
        if tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')
        if tag == 'link' and attrs.get('rel') == 'icon':
            self.icons.append(attrs)
        if tag == 'title':
            self.in_title = True
        if tag == 'script' and attrs.get('type') == 'application/ld+json':
            self.in_ld = True

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'script':
            self.in_ld = False

    def handle_data(self, value):
        if self.in_title:
            self.title += value
        if self.in_ld:
            self.ld += value


urls = [node.text for node in ET.parse(ROOT / 'sitemap.xml').findall('.//{*}loc')]
assert len(urls) == len(set(urls))
titles = set()
for url in urls:
    assert url.startswith(ORIGIN) and '?' not in url
    filename = url.removeprefix(ORIGIN) or 'index.html'
    head = Head(ROOT / filename)
    assert head.canonical == url, filename
    assert 'noindex' not in head.meta.get('robots', ''), filename
    assert head.title not in titles, filename
    titles.add(head.title)
    if filename == 'ochrana-osobnych-udajov.html':
        continue
    assert 'Miroslav Hájek' in head.title and re.search(r'\bRaj(?:ec|ci|ca)\b', head.title), filename
    assert head.meta['og:title'] == head.title
    assert head.meta['description'] == head.meta['og:description']
    assert head.icons[-1]['href'] == 'favicon.png'
    assert head.icons[-1]['sizes'] == '192x192' and head.icons[-1]['type'] == 'image/png'
    graph = json.loads(head.ld)['@graph']
    ids = {node['@id'] for node in graph}
    assert len(ids) == len(graph), filename
    business = next(node for node in graph if node['@type'] == 'LocalBusiness')
    assert business['address']['addressLocality'] == 'Rajec'
    assert business['telephone'] == '+421910109147'
    assert business['hasMap'].startswith('https://www.google.com/maps?cid=')
    assert 'aggregateRating' not in business
    person = next(node for node in graph if node['@type'] == 'Person')
    assert person['name'] == 'Miroslav Hájek'
    assert person['alternateName'] == 'Miroslav Hajek'
    website = next(node for node in graph if node['@type'] == 'WebSite')
    assert website['about']['@id'] == person['@id']
    assert 'Strength of Life' in website['alternateName']
    if filename == 'about.html':
        profile = next(node for node in graph if node['@type'] == 'ProfilePage')
        assert profile['mainEntity']['@id'] == person['@id']
    for node in graph:
        for value in node.values():
            if isinstance(value, dict) and '@id' in value:
                assert value['@id'] in ids, (filename, value)

robots = (ROOT / 'robots.txt').read_text()
for filename in ('admin/index.html', 'klientsky-portal/index.html', 'success.html', 'gallery.html'):
    assert 'noindex' in Head(ROOT / filename).meta.get('robots', ''), filename
    assert not any(filename in url for url in urls), filename
for path in ('/admin/', '/klientsky-portal/', '/success.html', '/gallery.html'):
    assert 'Disallow: ' + path not in robots
icon = (ROOT / 'favicon.png').read_bytes()
assert icon[:8] == b'\x89PNG\r\n\x1a\n'
assert struct.unpack('>II', icon[16:24]) == (192, 192)
print(f'Passed SEO checks: {len(urls)} sitemap URLs, linked data, canonical URLs and noindex pages.')
