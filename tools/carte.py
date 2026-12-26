"""Fabrique la carte à imprimer (A6, 300 dpi) : les trois Gael, le QR code vers le site, la boîte."""
import os, math, qrcode
from PIL import Image, ImageDraw, ImageFont, ImageFilter
URL = 'https://maxfoutech.github.io/santa-gael/'
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
A = lambda n: Image.open(os.path.join(R, 'assets', n + '.webp')).convert('RGBA')
W, H = 1240, 1748
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
RAINBOW = ['#f0425a', '#f7c21c', '#44c552', '#3696ee']
card = Image.new('RGBA', (W, H), '#14122b')
d = ImageDraw.Draw(card)
# fond : dégradé nuit + étoiles
for y in range(H):
    t = y / H; d.line([(0, y), (W, y)], fill=(int(20 + 30 * t), int(18 + 14 * t), int(43 + 60 * t)))
import random; random.seed(7)
for _ in range(140):
    x, y, r = random.randrange(W), random.randrange(H), random.choice([2, 2, 3, 4])
    d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, random.randrange(60, 200)))

def fun_text(s, cy, size, track=0):
    f = ImageFont.truetype(FONT, size); widths = [d.textlength(c, font=f) + track for c in s]
    x = (W - sum(widths)) / 2; k = 0
    for c, w in zip(s, widths):
        if c != ' ':
            d.text((x, cy), c, font=f, fill=RAINBOW[k % 4], anchor='lm', stroke_width=max(6, size // 9), stroke_fill='#0d0b22'); k += 1
        x += w
def text(s, cy, size, fill='#ffffff'):
    f = ImageFont.truetype(FONT, size); d.text((W / 2, cy), s, font=f, fill=fill, anchor='mm', stroke_width=max(4, size // 10), stroke_fill='#0d0b22')

fun_text('LES AVENTURES', 120, 112, 4); fun_text('DE GAEL', 250, 150, 6)

def portal(cx, cy, rx, ry, bg, who, wh):
    b = A(bg); k = max(2 * rx / b.width, 2 * ry / b.height) * 1.25
    b = b.resize((int(b.width * k), int(b.height * k)), Image.LANCZOS)
    b = b.crop(((b.width - 2 * rx) // 2, (b.height - 2 * ry) // 2, (b.width - 2 * rx) // 2 + 2 * rx, (b.height - 2 * ry) // 2 + 2 * ry))
    m = Image.new('L', (2 * rx, 2 * ry), 0); ImageDraw.Draw(m).ellipse([0, 0, 2 * rx - 1, 2 * ry - 1], fill=255)
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([cx - rx - 14, cy - ry - 14, cx + rx + 14, cy + ry + 14], outline=(90, 210, 255, 255), width=34)
    card.alpha_composite(glow.filter(ImageFilter.GaussianBlur(16)))
    card.paste(b, (cx - rx, cy - ry), m)
    d.ellipse([cx - rx - 8, cy - ry - 8, cx + rx + 8, cy + ry + 8], outline='#7fe3ff', width=14)
    d.ellipse([cx - rx - 2, cy - ry - 2, cx + rx + 2, cy + ry + 2], outline='#ffffff', width=5)
    s = A(who); s = s.resize((int(s.width * wh / s.height), wh), Image.LANCZOS)
    card.alpha_composite(s, (cx - s.width // 2, cy - wh // 2 + 14))
portal(215, 560, 170, 215, 'kart_bg', 'kart_win', 300)
portal(620, 560, 170, 215, 'temple_bg', 'ex_win', 370)
portal(1025, 560, 170, 215, 'city_bg', 'hero_front', 370)

# QR code : correction d'erreur élevée, large marge blanche
qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=3, box_size=1); qr.add_data(URL); qr.make(fit=True)
n = qr.modules_count + 6; box = 560 // n; q = qr.make_image(fill_color='#14122b', back_color='white').convert('RGBA').resize((n * box, n * box), Image.NEAREST)
qx, qy = (W - q.width) // 2, 880
d.rounded_rectangle([qx - 26, qy - 26, qx + q.width + 26, qy + q.height + 26], radius=44, fill='white', outline='#f7c21c', width=10)
card.alpha_composite(q, (qx, qy))
fun_text('SCANNE-MOI !', qy + q.height + 110, 96, 3)
text('3 mini-jeux à jouer sur ton téléphone', qy + q.height + 205, 46, '#ffe14d')
for name, x, y, h, rot in [('box0', 185, 1330, 170, -12), ('box3', 1065, 1310, 200, 8)]:
    s = A(name); s = s.resize((int(s.width * h / s.height), h), Image.LANCZOS).rotate(rot, expand=True, resample=Image.BICUBIC)
    card.alpha_composite(s, (x - s.width // 2, y - s.height // 2))
text(URL.replace('https://', ''), H - 60, 34, '#b9c0ff')
out = os.path.join(R, 'carte')
card.convert('RGB').save(os.path.join(out, 'carte-qr.png'), dpi=(300, 300))
card.convert('RGB').save(os.path.join(out, 'carte-qr.pdf'), resolution=300)
qr2 = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=4, box_size=24); qr2.add_data(URL); qr2.make(fit=True)
qr2.make_image().save(os.path.join(out, 'qr-seul.png'))
