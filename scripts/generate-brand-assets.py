"""Generate portfolio identity assets from the aubergine and heat-scale design tokens."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / 'public'
FONT = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
REGULAR = '/System/Library/Fonts/Supplemental/Arial.ttf'
PAPER, INK, ACCENT, MUTED, LINE = '#17101f', '#f6f1fb', '#ffb938', '#b9adc6', '#3b2f49'
def font(size, bold=False):
    return ImageFont.truetype(FONT if bold else REGULAR, size)

def icon(size):
    im = Image.new('RGB', (512, 512), PAPER)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((12, 12, 500, 500), radius=98, outline=LINE, width=4)
    d.text((61, 138), 'JD', font=font(228, True), fill=INK, stroke_width=1)
    d.ellipse((372, 302, 416, 346), fill=ACCENT)
    return im.resize((size, size), Image.Resampling.LANCZOS)

for size in (192, 512):
    icon(size).save(ROOT / f'icon-{size}.png')
icon(180).save(ROOT / 'apple-touch-icon.png')
icon(512).save(ROOT / 'favicon.ico', sizes=[(16,16),(32,32),(48,48),(64,64)])
# Keep the historical icon location consistent for legacy references.
icon(512).save(ROOT / 'images/favicon.ico', sizes=[(16,16),(32,32),(48,48),(64,64)])
(ROOT / 'favicon.svg').write_text('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#17101f"/><rect x="1" y="1" width="62" height="62" rx="11" fill="none" stroke="#3b2f49"/><text x="7" y="44" fill="#f6f1fb" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="34" letter-spacing="-2">JD</text><circle cx="51" cy="41" r="3" fill="#ffb938"/></svg>''')

# public/og-image.png is a 1200x630 capture of the homepage opening, so it is not generated here.
