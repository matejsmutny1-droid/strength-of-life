"""Check links and release-critical markup without contacting external services."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re

root = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.links = []
        self.ids = []
        self.forms = []
        self.inputs = []
        self.feed(path.read_text())

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if 'id' in values:
            self.ids.append(values['id'])
        if tag in ('a', 'link', 'script', 'img', 'source'):
            url = values.get('href') or values.get('src')
            if url:
                self.links.append(url)
        if tag == 'form':
            self.forms.append(values)
        if tag == 'input':
            self.inputs.append(values)


pages = [Page(path) for path in root.rglob('*.html')
         if path.name != 'index-old.html' and '.git' not in path.parts and 'node_modules' not in path.parts
         and not re.fullmatch(r'google[0-9a-f]{16}\.html', path.name)]
errors = []
for page in pages:
    name = page.path.relative_to(root)
    if len(page.ids) != len(set(page.ids)):
        errors.append(f'{name}: duplicate IDs')
    if not any('favicon.svg' in url for url in page.links):
        errors.append(f'{name}: missing favicon')
    for url in page.links:
        parts = urlsplit(url)
        if parts.scheme or parts.netloc:
            continue
        target = page.path.parent / unquote(parts.path) if parts.path else page.path
        if not target.exists():
            errors.append(f'{name}: missing target {url}')
        elif parts.fragment and target.suffix == '.html' and parts.fragment not in Page(target).ids:
            errors.append(f'{name}: missing anchor {url}')
    if page.path.name in ('contact.html', 'sportova-priprava-deti.html'):
        if not page.forms or not re.fullmatch(r'https://formspree.io/f/[a-z]+', page.forms[0].get('action', '')):
            errors.append(f'{name}: invalid form endpoint')
        if not any(field.get('name') == 'email' for field in page.inputs):
            errors.append(f'{name}: missing email field for Reply-To')

for name in ('index.html', 'services.html'):
    if 'href="letny-kemp.html"' in (root / name).read_text():
        errors.append(f'{name}: old camp is still linked directly')

print(f'Checked {len(pages)} pages, local links, anchors, icons and forms.')
print('\n'.join(errors) if errors else 'All site checks passed.')
raise SystemExit(bool(errors))
