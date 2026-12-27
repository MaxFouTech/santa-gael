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
    x0, y0 = x - n, y - n
    # Recentre le carré dans la zone blanche qui le contient (pancarte plus haute que large, etc.).
    seen = np.zeros_like(a); stack = [(y0 + n // 2, x0 + n // 2)]; seen[stack[0]] = True; xs = [x0, x0 + n]; ys = [y0, y0 + n]
    while stack:
        cy, cx = stack.pop(); xs += [cx]; ys += [cy]
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = cy + dy, cx + dx
            if 0 <= yy < h and 0 <= xx < w and a[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; stack.append((yy, xx))
    bw, bh = max(xs) - min(xs), max(ys) - min(ys)
    if bw < n * 1.6 and bh < n * 1.6: x0, y0 = min(xs) + (bw - n) // 2, min(ys) + (bh - n) // 2
    return x0 * s, y0 * s, n * s
NU = '--sans-texte' in sys.argv            # version surprise : ni titre ni légende
for name in [a for a in sys.argv[1:] if not a.startswith('--')] or ['bw1', 'bw2', 'bw3', 'bw4', 'bw5', 'bw6']:
    art = Image.open(os.path.join(R, 'src', name + '.webp')).convert('L')
    dark = np.asarray(art).mean() < 110          # illustration à fond noir
    bg, fg = (0, 255) if dark else (255, 0)
    x, y, n = white_square(art); art_h = art.height
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=1, box_size=1); qr.add_data(URL); qr.make(fit=True)
    m = qr.modules_count + 2; inner = int(n * .94); box = inner // m
    q = qr.make_image().convert('L').resize((m * box, m * box), Image.NEAREST)
    art.paste(q, (x + (n - q.width) // 2, y + (n - q.height) // 2))
    if '--boite' in sys.argv:             # carte 12,5 x 16,5 cm (boîte de 17 x 13 cm) calée dans le coin haut gauche d'une page A4 : deux coupes
        CW, CH = round(12.5 / 2.54 * 300), round(16.5 / 2.54 * 300)
        ih = CH; iw = round(art.width * ih / art.height); art = art.resize((iw, ih), Image.LANCZOS)
        page = Image.new('L', (2480, 3508), 255); page.paste(art, ((CW - iw) // 2, 0)); d = ImageDraw.Draw(page)
        for k in range(0, CH, 36): d.line([(CW, k), (CW, min(CH, k + 20))], fill=0, width=3)      # coupe verticale
        for k in range(0, CW, 36): d.line([(k, CH), (min(CW, k + 20), CH)], fill=0, width=3)      # coupe horizontale
        page.save(os.path.join(R, f'carte-{name}-boite-A4.png'), dpi=(300, 300)); page.save(os.path.join(R, f'carte-{name}-boite-A4.pdf'), resolution=300)
        print(name, 'carte %.1f x %.1f cm, dessin %.1f cm de large, QR %.1f mm' % (CW / 300 * 2.54, CH / 300 * 2.54, iw / 300 * 2.54, q.width * ih / art_h / 300 * 25.4)); continue
    ih = 2400 if NU else 2060; iw = round(art.width * ih / art.height); art = art.resize((iw, ih), Image.LANCZOS)
    card = Image.new('L', (W, H), bg); card.paste(art, ((W - iw) // 2, 40 if NU else 250)); d = ImageDraw.Draw(card)
    if not NU:
        def fit(t, size, cy):                 # réduit la police jusqu'à tenir dans la largeur
            while True:
                f = ImageFont.truetype(FONT, size)
                if d.textlength(t, font=f) <= W - 180: break
                size -= 4
            d.text((W / 2, cy), t, font=f, fill=fg, anchor='mm')
        fit('LES AVENTURES DE GAEL', 150, 135)
        fit('Scanne le code et joue sur ton téléphone !', 78, 2365)
        f = ImageFont.truetype(FONT, 38); d.text((W / 2, 2440), URL.replace('https://', ''), font=f, fill=fg, anchor='mm')
    card.save(os.path.join(R, f'carte-{name}{"-sans-texte" if NU else ""}.png'), dpi=(300, 300)); card.save(os.path.join(R, f'carte-{name}{"-sans-texte" if NU else ""}.pdf'), resolution=300)
    print(name, 'carré', (x, y, n), 'QR imprimé %.1f mm' % (q.width * ih / art_h / 300 * 25.4))
