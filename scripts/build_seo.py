"""Generate static search metadata and linked data from the site's visible content."""
from pathlib import Path
from html import escape, unescape
import json
import re

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://strengthoflife.sk/'
MAP = 'https://www.google.com/maps?cid=' + str(int('317639a6cbc7cd71', 16))
PAGES = {
    'index.html': ('Tréner Rajec – Miroslav Hájek | StrengthofLife', 'Hľadáte trénera v Rajci? Miroslav Hájek zo StrengthofLife ponúka osobný a kondičný tréning, športovú prípravu detí, bežecké plány a laktátové testovanie.', 'Domov'),
    'about.html': ('Miroslav Hájek – tréner Rajec | StrengthofLife', 'Miroslav Hájek zo StrengthofLife je osobný a kondičný tréner v Rajci. Spoznajte jeho prístup k silovému tréningu, príprave detí a vytrvalostnému športu.', 'Miroslav Hájek'),
    'services.html': ('Osobný a kondičný tréning Rajec | Miroslav Hájek', 'Tréningové služby Miroslava Hájeka v Rajci: osobný silový tréning, športová príprava detí, bežecké plány, návrat k pohybu a laktátové testy.', 'Služby'),
    'contact.html': ('Tréner Rajec – kontakt | Miroslav Hájek', 'Kontaktujte Miroslava Hájeka, kondičného a osobného trénera v Rajci. Dohodnite si tréning alebo konzultáciu. Telefón, e-mail a mapa tréningového centra.', 'Kontakt'),
    'individualny-silovy-trening.html': ('Osobný tréner Rajec – silový tréning | Miroslav Hájek', 'Individuálny silový tréning v Rajci s Miroslavom Hájekom. Osobný tréner, správna technika, rozvoj sily a kondície podľa vašich cieľov.', 'Individuálny silový tréning'),
    'sportova-priprava-deti.html': ('Športová príprava detí Rajec | Miroslav Hájek', 'Športová príprava detí v Rajci s Miroslavom Hájekom. Hravý rozvoj koordinácie, kondície a pohybových návykov pre deti od 5 do 15 rokov.', 'Športová príprava detí'),
    'bezecke-plany.html': ('Bežecký plán na mieru – tréner Rajec | Miroslav Hájek', 'Bežecké plány od Miroslava Hájeka, kondičného trénera z Rajca. Individuálna príprava na 5 km, 10 km, polmaratón a maratón podľa vašich možností.', 'Bežecké plány'),
    'laktatovy-test.html': ('Laktátový test Rajec – tréningové zóny | Miroslav Hájek', 'Laktátové testovanie v Rajci s Miroslavom Hájekom. Test laktátovej krivky a nastavenie tréningových zón pre beh a vytrvalostnú prípravu.', 'Laktátový test'),
    'rehabilitacne-programy.html': ('Návrat k pohybu a kondičný tréning Rajec | Miroslav Hájek', 'Postupný návrat k pohybu v Rajci s trénerom Miroslavom Hájekom. Individuálny rozvoj sily, stability a pohybových návykov podľa vašich možností.', 'Návrat k pohybu'),
    'gallery.html': ('Galéria – pripravujeme | StrengthofLife Rajec', 'Galériu tréningov StrengthofLife v Rajci pripravujeme.', 'Galéria'),
}
SERVICES = set(PAGES) - {'index.html', 'about.html', 'contact.html', 'services.html', 'gallery.html'}


def content(source, key):
    match = re.search(r'<[^>]+data-content-key="' + re.escape(key) + r'"[^>]*>(.*?)</[^>]+>', source, re.S)
    return re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]+>', ' ', match.group(1)))).strip() if match else ''


for filename, (title, description, label) in PAGES.items():
    path = ROOT / filename
    source = path.read_text()
    source = re.sub(r'(<title\b[^>]*>).*?(</title>)', lambda m: m[1] + escape(title) + m[2], source, count=1, flags=re.S)
    for attribute, value in [('name="description"', description), ('property="og:title"', title), ('property="og:description"', description)]:
        source = re.sub(r'(<meta\b[^>]*' + attribute + r'[^>]*content=")[^"]*(")', lambda m: m[1] + escape(value, quote=True) + m[2], source, count=1)
    source = re.sub(r'\n    <meta (?:property="og:site_name"|name="twitter:card")[^>]*>', '', source)
    source = source.replace('</head>', '    <meta property="og:site_name" content="StrengthofLife">\n    <meta name="twitter:card" content="summary_large_image">\n</head>')
    url = ORIGIN + ('' if filename == 'index.html' else filename)
    business = {
        '@type': 'LocalBusiness', '@id': ORIGIN + '#business', 'name': 'Strengthoflife',
        'alternateName': ['Strength of Life', 'StrengthofLife – Miroslav Hájek'], 'url': ORIGIN,
        'description': 'Osobný a kondičný tréning s Miroslavom Hájekom v Rajci.',
        'image': ORIGIN + 'images/hero.avif', 'logo': ORIGIN + 'images/logo.svg',
        'telephone': '+421910109147', 'email': 'hello@strengthoflife.sk',
        'address': {'@type': 'PostalAddress', 'streetAddress': 'Fullova 1', 'addressLocality': 'Rajec', 'postalCode': '015 01', 'addressCountry': 'SK'},
        'geo': {'@type': 'GeoCoordinates', 'latitude': 49.0812181, 'longitude': 18.6334106},
        'hasMap': MAP, 'areaServed': {'@type': 'City', 'name': 'Rajec'},
        'sameAs': ['https://www.instagram.com/strength_of_life_/'],
    }
    person = {
        '@type': 'Person', '@id': ORIGIN + '#miroslav-hajek', 'name': 'Miroslav Hájek',
        'alternateName': 'Miroslav Hajek',
        'sameAs': ['https://www.instagram.com/miroslav_hajek_tri/'],
        'description': 'Miroslav Hájek, osobný a kondičný tréner v Rajci, pôsobiaci pod značkou StrengthofLife.',
        'url': ORIGIN + 'about.html', 'image': ORIGIN + 'images/hero.avif',
        'jobTitle': 'Kondičný a osobný tréner', 'worksFor': {'@id': business['@id']},
    }
    page = {'@type': 'ProfilePage' if filename == 'about.html' else 'ContactPage' if filename == 'contact.html' else 'CollectionPage' if filename == 'services.html' else 'WebPage',
            '@id': url + '#webpage', 'url': url, 'name': title, 'description': description, 'inLanguage': 'sk-SK',
            'isPartOf': {'@id': ORIGIN + '#website'}, 'about': {'@id': business['@id']}}
    graph = [business, person, {'@type': 'WebSite', '@id': ORIGIN + '#website', 'url': ORIGIN, 'name': 'StrengthofLife',
                              'alternateName': ['Strength of Life', 'Strengthoflife', 'Miroslav Hájek – StrengthofLife'],
                              'about': {'@id': person['@id']}, 'inLanguage': 'sk-SK', 'publisher': {'@id': business['@id']}}, page]
    if filename in ('index.html', 'about.html'):
        page['mainEntity'] = {'@id': person['@id']}
    if filename in SERVICES:
        key = {'individualny-silovy-trening.html': 'strength', 'sportova-priprava-deti.html': 'kids', 'bezecke-plany.html': 'running', 'laktatovy-test.html': 'lactate', 'rehabilitacne-programy.html': 'rehab'}[filename]
        service = {'@type': 'Service', '@id': url + '#service', 'name': label, 'url': url,
                   'description': content(source, key + '.p.0'), 'provider': {'@id': business['@id']},
                   'areaServed': {'@type': 'City', 'name': 'Rajec'}, 'mainEntityOfPage': {'@id': page['@id']}}
        page['mainEntity'] = {'@id': service['@id']}
        graph.append(service)
    if filename != 'index.html':
        items = [('Domov', ORIGIN)]
        if filename in SERVICES:
            items.append(('Služby', ORIGIN + 'services.html'))
        items.append((label, url))
        crumbs = {'@type': 'BreadcrumbList', '@id': url + '#breadcrumbs', 'itemListElement': [{'@type': 'ListItem', 'position': i, 'name': name, 'item': link} for i, (name, link) in enumerate(items, 1)]}
        page['breadcrumb'] = {'@id': crumbs['@id']}
        graph.append(crumbs)
    source = re.sub(r'\n    <script type="application/ld\+json" id="site-structured-data">.*?</script>\n?', '\n', source, flags=re.S)
    linked_data = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, indent=2).replace('<', '\\u003c')
    source = source.replace('</head>', '    <script type="application/ld+json" id="site-structured-data">\n' + linked_data + '\n    </script>\n</head>')
    if filename == 'gallery.html' and 'name="robots"' not in source:
        source = source.replace('</head>', '    <meta name="robots" content="noindex, follow">\n</head>')
    path.write_text(source)

# Noindex pages remain crawlable so search engines can actually see the directive.
(ROOT / 'robots.txt').write_text('User-agent: *\nDisallow: /index-old.html\nSitemap: ' + ORIGIN + 'sitemap.xml\n')
urls = [ORIGIN + ('' if name == 'index.html' else name) for name in PAGES if name != 'gallery.html']
urls.append(ORIGIN + 'ochrana-osobnych-udajov.html')
(ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('  <url><loc>' + url + '</loc></url>\n' for url in urls) + '</urlset>\n')

# Google supports raster favicon formats; keep an explicit square PNG after SVG.
for path in ROOT.rglob('*.html'):
    if any(part in ('.git', 'node_modules') for part in path.parts) or path.name == 'index-old.html':
        continue
    source = path.read_text()
    if '</head>' not in source or not re.search(r'<link\s+rel="icon"', source):
        continue
    prefix = '../' * (len(path.relative_to(ROOT).parts) - 1)
    icons = (f'    <link rel="icon" href="{prefix}favicon.svg" type="image/svg+xml">\n'
             f'    <link rel="icon" href="{prefix}favicon.ico" sizes="16x16 32x32 48x48 64x64" type="image/x-icon">\n'
             f'    <link rel="icon" href="{prefix}favicon.png" sizes="192x192" type="image/png">\n')
    source = re.sub(r'^[ \t]*<link rel="(?:shortcut )?icon"[^>]*>\n?', '', source, flags=re.M)
    apple = '    <link rel="apple-touch-icon"'
    source = source.replace(apple, icons + apple) if apple in source else source.replace('</head>', icons + '</head>')
    path.write_text(source)
print('Updated search metadata and structured data:', len(PAGES), 'pages')
