"""Cartes A5 noir et blanc : illustration générée + QR code posé dans le carré blanc réservé + titre."""
import os, sys, numpy as np, qrcode
from PIL import Image, ImageDraw, ImageFont
URL = 'https://maxfoutech.github.io/santa-gael/'
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'carte', 'nb')
W, H = 1748, 2480                      # A5 à 300 dpi
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
def white_square(im):
    """Plus grand carré entièrement blanc (le cadre réservé au QR code)."""
    s = 4; a = np.asarray(im.convert('L').resize((im.width // s, im.height // s), Image.LANCZOS)) > 235
    h, w = a.shape; dp = np.zeros((h + 1, w + 1), np.int32)
    for y in range(h):
        row = a[y]
        for x in range(w):
            if row[x]: dp[y + 1, x + 1] = 1 + min(dp[y, x], dp[y, x + 1], dp[y + 1, x])
    y, x = np.unravel_index(dp.argmax(), dp.shape); n = dp[y, x]
    return (x - n) * s, (y - n) * s, n * s
for name in sys.argv[1:] or ['bw1', 'bw2', 'bw3', 'bw4', 'bw5', 'bw6']:
    art = Image.open(os.path.join(R, 'src', name + '.webp')).convert('L')
    dark = np.asarray(art).mean() < 110          # illustration à fond noir
    bg, fg = (0, 255) if dark else (255, 0)
    x, y, n = white_square(art)
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=1, box_size=1); qr.add_data(URL); qr.make(fit=True)
    m = qr.modules_count + 2; inner = int(n * .94); box = inner // m
    q = qr.make_image().convert('L').resize((m * box, m * box), Image.NEAREST)
    art.paste(q, (x + (n - q.width) // 2, y + (n - q.height) // 2))
    ih = 2060; iw = round(art.width * ih / art.height); art = art.resize((iw, ih), Image.LANCZOS)
    card = Image.new('L', (W, H), bg); card.paste(art, ((W - iw) // 2, 250)); d = ImageDraw.Draw(card)
    def fit(t, size, cy):                 # réduit la police jusqu'à tenir dans la largeur
        while True:
            f = ImageFont.truetype(FONT, size)
            if d.textlength(t, font=f) <= W - 180: break
            size -= 4
        d.text((W / 2, cy), t, font=f, fill=fg, anchor='mm')
    fit('LES AVENTURES DE GAEL', 150, 135)
    fit('Scanne le code et joue sur ton téléphone !', 78, 2365)
    f = ImageFont.truetype(FONT, 38); d.text((W / 2, 2440), URL.replace('https://', ''), font=f, fill=fg, anchor='mm')
    card.save(os.path.join(R, f'carte-{name}.png'), dpi=(300, 300)); card.save(os.path.join(R, f'carte-{name}.pdf'), resolution=300)
    print(name, 'carré', (x, y, n), 'QR imprimé %.1f mm' % (q.width * ih / 1536 / 300 * 25.4))
