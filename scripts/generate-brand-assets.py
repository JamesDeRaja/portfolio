"""Generate portfolio identity assets from the charcoal, ivory and sage design tokens."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / 'public'
FONT = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
REGULAR = '/System/Library/Fonts/Supplemental/Arial.ttf'
PAPER, INK, ACCENT, MUTED, LINE = '#161817', '#f0f0e9', '#b7cfb5', '#aeb6ad', '#363d36'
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
(ROOT / 'favicon.svg').write_text('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#161817"/><rect x="1" y="1" width="62" height="62" rx="11" fill="none" stroke="#363d36"/><text x="7" y="44" fill="#f0f0e9" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="34" letter-spacing="-2">JD</text><circle cx="51" cy="41" r="3" fill="#b7cfb5"/></svg>''')

im = Image.new('RGB', (1200,630), PAPER)
d = ImageDraw.Draw(im)
d.text((64,42), 'JD', font=font(32,True), fill=INK)
d.ellipse((109,65,116,72),fill=ACCENT)
d.text((142,51), 'JAMES DE RAJA', font=font(15,True), fill=MUTED)
d.text((887,51), 'UNITY / XR / PERFORMANCE', font=font(14,True), fill=ACCENT)
d.line((64,101,1136,101),fill=LINE,width=1)
d.text((60,150),'Games that ship.',font=font(76,True),fill=INK)
d.text((60,238),'Frames that hold up.',font=font(76,True),fill=ACCENT)
d.text((64,347),'Unity & C#  /  XR rendering  /  CPU & GPU profiling',font=font(24),fill=MUTED)
d.line((64,419,1136,419),fill=LINE,width=1)
for x,value,label in [(64,'100+','released mobile titles'),(450,'500K+','total game downloads'),(835,'Since 2013','building games')]:
    d.text((x,450),value,font=font(34,True),fill=INK)
    d.text((x,498),label,font=font(17),fill=MUTED)
d.text((64,576),'james.alphaden.club',font=font(17),fill=ACCENT)
im.save(ROOT / 'og-image.png', optimize=True)
