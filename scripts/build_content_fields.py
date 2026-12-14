"""Annotate editable text while preserving the site's original HTML and layout."""
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parents[1]
pages = {
    'index.html': ('home', 'Domov'), 'about.html': ('about', 'O mne'),
    'services.html': ('services', 'Služby'), 'gallery.html': ('gallery', 'Galéria'),
    'contact.html': ('contact_page', 'Kontakt'),
    'individualny-silovy-trening.html': ('strength', 'Individuálny silový tréning'),
    'rehabilitacne-programy.html': ('rehab', 'Rehabilitačné programy'),
    'bezecke-plany.html': ('running', 'Bežecké plány'),
    'laktatovy-test.html': ('lactate', 'Laktátový test'),
    'sportova-priprava-deti.html': ('kids', 'Športová príprava detí'),
}
sections = {'hero': 'Úvod', 'services': 'Služby', 'testimonials': 'Osobný prístup', 'reviews-section': 'Recenzie Google', 'service-guide': 'Vysvetlenie služby',
            'cta-section': 'Výzva na kontakt', 'about-hero': 'O mne – úvod',
            'about-story': 'Môj príbeh', 'philosophy': 'Filozofia', 'collab': 'Spolupráca',
            'service-detail': 'Detail služby', 'parent-feedback': 'Referencie rodičov',
            'registration-section': 'Prihlásenie detí', 'contact-page-section': 'Kontakt',
            'gallery-coming-soon': 'Galéria', 'services-page': 'Prehľad služieb',
            'services-cta': 'Výzva na kontakt', 'about-cta': 'Výzva na kontakt'}
void = {'br', 'img', 'input', 'meta', 'link', 'hr', 'source', 'wbr', 'area', 'base', 'embed', 'param', 'track'}


def plain(text):
    text = re.sub(r'<br\s*/?>', '\x00', text, flags=re.I)
    text = unescape(re.sub(r'<[^>]*>', '', text))
    return '\n'.join(re.sub(r'\s+', ' ', part).strip() for part in text.split('\x00')).strip()


class Source(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.text = text
        self.lines = [0]
        for match in re.finditer('\n', text):
            self.lines.append(match.end())
        self.stack = []
        self.nodes = []
        self.feed(text)

    def source_offset(self):
        line, column = self.getpos()
        return self.lines[line - 1] + column

    def handle_starttag(self, tag, attrs):
        start = self.source_offset()
        node = {'tag': tag, 'attrs': dict(attrs), 'start': start,
                'content': start + len(self.get_starttag_text()), 'parents': list(self.stack)}
        if tag in void:
            node['end'] = node['content']
            self.nodes.append(node)
        else:
            self.stack.append(node)

    handle_startendtag = handle_starttag

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index]['tag'] == tag:
                node = self.stack[index]
                node['end'] = self.source_offset()
                self.nodes.append(node)
                del self.stack[index:]
                break


schema = [{'id': 'global', 'label': 'Spoločné kontakty a menu', 'fields': [
    {'key': 'contact.phone', 'label': 'Telefón', 'default': '+421 910 109 147', 'type': 'tel', 'max': 30},
    {'key': 'contact.email', 'label': 'Kontaktný e-mail na webe', 'default': 'hello@strengthoflife.sk', 'type': 'email', 'max': 254,
     'help': 'Zmena tejto adresy nepresmeruje správy z formulárov. Tie naďalej chodia na miroslavhajek5@gmail.com.'},
    {'key': 'contact.instagram', 'label': 'Instagram – používateľské meno', 'default': 'strength_of_life_', 'type': 'instagram', 'max': 30},
    {'key': 'contact.personal_instagram', 'label': 'Osobný Instagram Miroslava Hájeka – používateľské meno', 'default': 'miroslav_hajek_tri', 'type': 'instagram', 'max': 30},
    {'key': 'contact.address', 'label': 'Adresa tréningov', 'default': 'Fullova 1\nRajec, Slovensko', 'type': 'textarea', 'max': 500},
]}]
nav = {'index.html': ('home', 'DOMOV'), 'about.html': ('about', 'O MNE'), 'services.html': ('services', 'SLUŽBY'),
       'gallery.html': ('gallery', 'GALÉRIA'), 'contact.html': ('contact', 'KONTAKT')}
for name, (key, value) in nav.items():
    schema[0]['fields'].append({'key': 'navigation.' + key, 'label': 'Menu – ' + value, 'default': value, 'type': 'text', 'max': 40})
footer_fields = {'footer-label': ('label', 'Spodná časť webu – malý nadpis'),
                 'footer-cta h2': ('title', 'Spodná časť webu – hlavný nadpis'),
                 'footer-cta p': ('text', 'Spodná časť webu – text')}
footer_defaults = {}

for filename in [*pages, 'ochrana-osobnych-udajov.html', 'podujatie.html']:
    path = root / filename
    text = path.read_text()
    source = Source(text)
    insertions = []
    page_id, label = pages.get(filename, ('', ''))
    definition = {'id': page_id, 'label': label, 'fields': []}
    counters = {}
    for node in sorted(source.nodes, key=lambda item: item['start']):
        tag, attrs, parents = node['tag'], node['attrs'], node['parents']
        classes = attrs.get('class', '').split()
        parent_classes = ' '.join(p['attrs'].get('class', '') for p in parents).split()
        ancestor_tags = {p['tag'] for p in parents}
        inner = text[node['content']:node['end']]
        value = plain(inner)
        key = None
        field = None
        if tag == 'a' and 'nav' in ancestor_tags and attrs.get('href') in nav:
            key = 'navigation.' + nav[attrs['href']][0]
        elif 'footer' in ancestor_tags:
            identifier = 'footer-label' if 'footer-label' in classes else 'footer-cta ' + tag if 'footer-cta' in parent_classes and tag in ('h2', 'p') else None
            if identifier in footer_fields:
                suffix, name = footer_fields[identifier]
                key = 'footer.' + suffix
                footer_defaults[key] = {'key': key, 'label': name, 'default': value, 'type': 'textarea' if tag == 'p' else 'text', 'max': 1000 if tag == 'p' else 160}
        elif page_id and tag == 'meta' and attrs.get('name') == 'description':
            key = f'seo.{page_id}.description'
            field = {'key': key, 'label': 'Vyhľadávanie – krátky popis stránky', 'default': attrs['content'], 'type': 'textarea', 'max': 300, 'group': 'Vyhľadávanie a záložka'}
        elif page_id and tag == 'title':
            key = f'seo.{page_id}.title'
            field = {'key': key, 'label': 'Názov záložky prehliadača', 'default': value, 'type': 'text', 'max': 160, 'group': 'Vyhľadávanie a záložka'}
        elif page_id and not ancestor_tags.intersection({'nav', 'header', 'footer', 'form', 'script', 'style'}):
            allowed = tag in ('h1', 'h2', 'h3', 'p', 'cite', 'strong', 'summary')
            allowed = allowed or (tag == 'a' and bool(set(classes).intersection({'hero-button', 'cta-button', 'cta-primary', 'cta-secondary', 'btn-reserve', 'gallery-btn'})))
            skip = bool(set(parent_classes + classes).intersection({'info-card-item', 'map-section', 'form-container-card', 'form-status', 'form-privacy', 'service-action'}))
            if allowed and not skip and len(value) >= 3 and not re.search(r'<(?!br\b)[^>]+>', inner, re.I):
                count = counters.get(tag, 0)
                counters[tag] = count + 1
                key = attrs.get('data-content-key') or f'{page_id}.{tag}.{count}'
                section = next((p for p in reversed(parents) if p['tag'] in ('section', 'main')), None)
                group = next((sections[c] for c in section['attrs'].get('class', '').split() if c in sections), 'Texty stránky') if section else 'Texty stránky'
                names = {'h1': 'Hlavný nadpis', 'h2': 'Nadpis', 'h3': 'Podnadpis', 'p': 'Text', 'cite': 'Podpis referencie', 'strong': 'Zvýraznený text', 'a': 'Text tlačidla', 'summary': 'Otázka'}
                name = 'Cena' if 'price-tag' in parent_classes and tag == 'strong' else names[tag]
                field = {'key': key, 'label': name + ' – ' + value.replace('\n', ' ')[:65], 'default': value,
                         'type': 'textarea' if tag == 'p' or '\n' in value else 'text', 'max': 3000 if tag == 'p' else 220, 'group': group}
        if key:
            if not attrs.get('data-content-key'):
                insertions.append((node['content'] - 1, f' data-content-key="{key}"'))
            if field:
                definition['fields'].append(field)
    # Training group labels also update the value sent with the registration.
    if filename == 'sportova-priprava-deti.html':
        matches = list(re.finditer(r'(<span\b[^>]*>)([^<]*(?:Pondelok|Utorok|Streda|Štvrtok)[^<]*)(</span>)', text))
        for index, match in enumerate(matches):
            key = f'kids.group.{index}'
            if 'data-content-key' not in match.group(1):
                insertions.append((match.start() + len('<span') , f' data-content-key="{key}" data-content-option'))
            definition['fields'].append({'key': key, 'label': 'Výber skupiny v prihláške – ' + plain(match.group(2)), 'default': plain(match.group(2)), 'type': 'text', 'max': 160, 'group': 'Prihláška – názvy a časy skupín'})
    for position, addition in sorted(insertions, reverse=True):
        text = text[:position] + addition + text[position:]
    path.write_text(text)
    if page_id:
        schema.append(definition)

schema[0]['fields'].extend(footer_defaults.values())
(root / 'admin/content-fields.json').write_text(json.dumps(schema, ensure_ascii=False, indent=2) + '\n')
print('Editable fields:', sum(len(page['fields']) for page in schema))
