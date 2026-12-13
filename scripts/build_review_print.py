"""Build branded, vector QR artwork and A4/A5 reception posters.

Run with the bundled Python runtime (reportlab + Pillow). The destination is
shared with the website in data/google-reviews.json and was verified in Google.
"""
from pathlib import Path
import json
import subprocess
import tempfile
from xml.sax.saxutils import escape

from PIL import Image, ImageDraw
from reportlab.graphics.barcode import qrencoder
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4, A5
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
config = json.loads((ROOT / 'data/google-reviews.json').read_text())
target = config['reviewUrl']
qr = qrencoder.QRCode(None, qrencoder.QRErrorCorrectLevel.H)
qr.addData(target)
qr.make()
matrix = qr.modules
count = len(matrix)
quiet = 4
size = count + quiet * 2
ink, red = '#111111', '#c82217'


def color_at(row, col):
    finder = (row < 7 and col < 7) or (row < 7 and col >= count - 7) or (row >= count - 7 and col < 7)
    return red if finder else ink


# Four clear modules on all sides; no logo covers the machine-readable pattern.
paths = []
for row in range(count):
    for col in range(count):
        if matrix[row][col]:
            paths.append(f'<path fill="{color_at(row, col)}" d="M{col + quiet} {row + quiet}h1v1h-1z"/>')
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="570" height="570" viewBox="0 0 {size} {size}" shape-rendering="crispEdges">'
       f'<title>Google recenzia StrengthofLife Rajec</title><desc>{escape(target)}</desc>'
       f'<path fill="#fff" d="M0 0h{size}v{size}H0z"/>' + ''.join(paths) + '</svg>\n')
(ROOT / 'images/recenzia-qr.svg').write_text(svg)

scale = 60
image = Image.new('RGB', (size * scale, size * scale), 'white')
draw = ImageDraw.Draw(image)
for row in range(count):
    for col in range(count):
        if matrix[row][col]:
            x, y = (col + quiet) * scale, (row + quiet) * scale
            draw.rectangle((x, y, x + scale - 1, y + scale - 1), fill=color_at(row, col))
(ROOT / 'output/images').mkdir(parents=True, exist_ok=True)
image.save(ROOT / 'output/images/strengthoflife-google-recenzia-qr.png', dpi=(600, 600))

fonts = Path('/System/Library/Fonts/Supplemental')
for name, filename in [('Body', 'Arial.ttf'), ('Bold', 'Arial Bold.ttf'), ('Display', 'Arial Black.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(fonts / filename)))


def centered(pdf, text, y, font='Body', font_size=11, color='#111111'):
    pdf.setFillColor(HexColor(color)); pdf.setFont(font, font_size)
    pdf.drawCentredString(A4[0] / 2, y * mm, text)


def poster(filename, page_size):
    pdf = canvas.Canvas(str(filename), pagesize=page_size)
    pdf.setTitle('StrengthofLife - Napiste nam Google recenziu')
    pdf.setAuthor('StrengthofLife')
    ratio = page_size[0] / A4[0]
    pdf.scale(ratio, ratio)
    pdf.setFillColor(HexColor('#f0efed')); pdf.rect(0, 0, *A4, fill=1, stroke=0)
    pdf.setFillColor(HexColor('#101010')); pdf.rect(12 * mm, 236 * mm, 186 * mm, 49 * mm, fill=1, stroke=0)
    # Existing brand logo, cropped from the website's original SVG, at print resolution.
    with tempfile.TemporaryDirectory(prefix='strength-review-') as temporary:
        logo = Path(temporary) / 'logo.png'
        subprocess.run(['magick', '-background', 'none', '-density', '300', str(ROOT / 'images/logo.svg'),
                        '-trim', '+repage', str(logo)], check=True)
        pdf.drawImage(str(logo), 30 * mm, 245 * mm, 150 * mm, 35.7 * mm, preserveAspectRatio=True, anchor='c', mask='auto')
    pdf.setFillColor(HexColor('#ff2a1a')); pdf.rect(12 * mm, 236 * mm, 186 * mm, 2 * mm, fill=1, stroke=0)
    centered(pdf, 'VAŠA SKÚSENOSŤ MÁ VÁHU.', 226, 'Bold', 9)
    centered(pdf, 'AKO SA VÁM', 213, 'Display', 25)
    centered(pdf, 'U NÁS TRÉNUJE?', 201, 'Display', 25)
    centered(pdf, 'Podeľte sa o svoju skúsenosť na Google.', 190, font_size=11, color='#494949')
    centered(pdf, 'Naskenujte QR kód a napíšte recenziu.', 183, font_size=11, color='#494949')

    qr_mm = 112
    unit = qr_mm * mm / size
    left, bottom = (210 - qr_mm) / 2 * mm, 65 * mm
    pdf.setFillColor(HexColor('#ffffff')); pdf.rect(left, bottom, qr_mm * mm, qr_mm * mm, fill=1, stroke=0)
    for row in range(count):
        for col in range(count):
            if matrix[row][col]:
                pdf.setFillColor(HexColor(color_at(row, col)))
                pdf.rect(left + (col + quiet) * unit, bottom + (size - quiet - row - 1) * unit,
                         unit, unit, fill=1, stroke=0)
    pdf.linkURL(target, (left, bottom, left + qr_mm * mm, bottom + qr_mm * mm), relative=1, thickness=0)
    centered(pdf, 'Váš názor pomáha ďalším.', 56, 'Bold', 12)
    centered(pdf, 'Ďakujeme za váš čas a úprimnú spätnú väzbu.', 48, font_size=10)
    centered(pdf, 'Na pridanie recenzie je potrebné prihlásenie do Google účtu.', 39, font_size=8, color='#595959')
    pdf.setStrokeColor(HexColor('#c8c8c8')); pdf.line(25 * mm, 31 * mm, 185 * mm, 31 * mm)
    centered(pdf, 'MIROSLAV HÁJEK / OSOBNÝ A KONDIČNÝ TRÉNER', 24, 'Bold', 8)
    centered(pdf, 'Fullova 1, Rajec  |  strengthoflife.sk', 17, font_size=9)
    pdf.showPage(); pdf.save()


(ROOT / 'output/pdf').mkdir(parents=True, exist_ok=True)
poster(ROOT / 'output/pdf/strengthoflife-google-recenzia-A4.pdf', A4)
poster(ROOT / 'output/pdf/strengthoflife-google-recenzia-A5.pdf', A5)
print(f'Built QR ({count} modules, level H, 4-module quiet zone) and A4/A5 posters.')
print('Destination:', target)
