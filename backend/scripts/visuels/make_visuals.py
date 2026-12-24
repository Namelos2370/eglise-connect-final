#!/usr/bin/env python3
"""Génère les images « verset / à retenir » (1080x1350) publiées par le planificateur.
Usage : python3 make_visuals.py   → écrit ../../uploads/daily/img/*.jpg et ../content-visuels.json"""
import json, os, re, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'uploads', 'daily', 'img'); os.makedirs(OUT, exist_ok=True)
LORA = '/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf'
LORAI = '/usr/share/fonts/truetype/google-fonts/Lora-Italic-Variable.ttf'
MONT = '/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf'
LOGO = os.path.join(HERE, '..', '..', '..', 'frontend', 'public', 'logo.png')
W, H = 1080, 1350

verses = {t[1]: t[0] for t in re.findall(r'text: "(.*?)", ref: "(.*?)"', open(os.path.join(HERE, '..', '..', '..', 'frontend', 'src', 'data', 'verses.js'), encoding='utf-8').read())}
VERSES = ['Psaume 27:1', 'Psaume 91:1', 'Psaume 119:105', 'Ésaïe 41:10', 'Jérémie 29:11', 'Matthieu 11:28',
          'Jean 14:27', 'Romains 5:8', '2 Corinthiens 12:9', 'Philippiens 4:13', '2 Timothée 1:7', '1 Pierre 5:7']
QUOTES = ["Prier, ce n’est pas parler longtemps à Dieu, c’est rester près de lui.",
          "Un cœur reconnaissant voit des cadeaux là où d’autres voient des manques.",
          "La foi ne supprime pas les tempêtes : elle t’apprend à ne pas les traverser seul.",
          "Pardonner, c’est ouvrir la porte et laisser partir le poids que tu portais.",
          "Une petite bonté répétée chaque jour change plus de vies qu’un grand geste isolé.",
          "L’espérance n’attend pas que tout soit réglé pour se lever."]
PALETTES = [  # haut, bas, lueur
  ((12, 38, 78), (6, 16, 40), (255, 214, 120)),
  ((22, 70, 52), (8, 30, 24), (255, 233, 160)),
  ((110, 28, 40), (44, 10, 22), (255, 200, 120)),
  ((60, 36, 110), (20, 12, 52), (255, 220, 150)),
  ((14, 60, 90), (6, 24, 44), (170, 225, 255)),
  ((120, 74, 18), (52, 28, 8), (255, 236, 170)),
]

def font(path, size, wght=None):
    f = ImageFont.truetype(path, size)
    if wght:
        try: f.set_variation_by_axes([wght])
        except Exception: pass
    return f

def background(pal, seed):
    top, bot, glow = pal; rnd = random.Random(seed)
    img = Image.new('RGB', (W, H)); px = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1); px.line([(0, y), (W, y)], fill=tuple(int(top[i] * (1 - t) + bot[i] * t) for i in range(3)))
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    cx, cy = rnd.choice([(W * .5, 230), (W * .2, 160), (W * .8, 160)])
    for k in range(10, 0, -1):  # lueur douce
        r = 120 + k * 62; d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=glow + (int(9 + (10 - k) * 1.2),))
    for k in range(14):  # rayons
        a = math.radians(55 + k * (70 / 13)); L = 1700
        d.polygon([(cx, cy), (cx + L * math.cos(a - .018), cy + L * math.sin(a - .018)), (cx + L * math.cos(a + .018), cy + L * math.sin(a + .018))], fill=glow + (14,))
    for _ in range(26):  # petites étoiles
        x, y, r = rnd.randint(40, W - 40), rnd.randint(40, 700), rnd.choice([2, 2, 3, 4])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 245, 210, rnd.randint(70, 170)))
    lay = lay.filter(ImageFilter.GaussianBlur(2))
    return Image.alpha_composite(img.convert('RGBA'), lay)

def wrap(draw, text, fnt, maxw):
    for p in (' ?', ' :', ' ;', ' !', ' »'): text = text.replace(p, '\u00a0' + p[1:])
    text = text.replace('« ', '«\u00a0')
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=fnt) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines

def card(i, kind, text, ref, pal):
    img = background(pal, i * 7 + 3); d = ImageDraw.Draw(img)
    gold = (232, 190, 92); cream = (255, 248, 230)
    d.rounded_rectangle([46, 46, W - 46, H - 46], 28, outline=gold + (200,), width=3)
    # croix
    cx = W // 2; d.rounded_rectangle([cx - 5, 118, cx + 5, 214], 4, fill=gold); d.rounded_rectangle([cx - 30, 146, cx + 30, 156], 4, fill=gold)
    label = 'VERSET DU JOUR' if kind == 'verse' else 'À RETENIR'
    fl = font(MONT, 30, 600); lw = d.textlength(label, font=fl) + len(label) * 6
    x = cx - lw / 2
    for ch in label: d.text((x, 252), ch, font=fl, fill=gold); x += d.textlength(ch, font=fl) + 6
    d.line([cx - 60, 306, cx + 60, 306], fill=gold + (160,), width=2)
    size = 78
    while size > 40:
        fb = font(LORAI if kind == 'quote' else LORA, size, 500)
        q = '« ' + text + ' »' if kind == 'verse' else text
        lines = wrap(d, q, fb, 820); lh = int(size * 1.42)
        if len(lines) * lh <= 640: break
        size -= 3
    y = 360 + (640 - len(lines) * lh) // 2
    for ln in lines:
        d.text((cx - d.textlength(ln, font=fb) / 2 + 2, y + 3), ln, font=fb, fill=(0, 0, 0, 90))
        d.text((cx - d.textlength(ln, font=fb) / 2, y), ln, font=fb, fill=cream); y += lh
    if ref:
        fr = font(MONT, 40, 600); d.text((cx - d.textlength('— ' + ref + ' —', font=fr) / 2, 1062), '— ' + ref + ' —', font=fr, fill=gold)
    # pied de page
    try:
        lg = Image.open(LOGO).convert('RGBA').resize((84, 84)); img.alpha_composite(lg, (cx - 42, 1150))
    except Exception: pass
    fs = font(MONT, 30, 600); d.text((cx - d.textlength('eglise-connect.com', font=fs) / 2, 1250), 'eglise-connect.com', font=fs, fill=cream)
    return img.convert('RGB')

items = []
order = []
for w in range(6): order += [('verse', VERSES[w * 2]), ('quote', QUOTES[w]), ('verse', VERSES[w * 2 + 1])]
CAP_V = "🖼️ Verset en image\n\n« {t} »\n— {r}\n\nPartage-le à quelqu’un qui en a besoin aujourd’hui. 🙏"
CAP_Q = "🖼️ À retenir\n\n« {t} »\n\nÇa te parle ? Partage-le et dis-nous en commentaire. 💬"
for i, (kind, key) in enumerate(order):
    pal = PALETTES[i % len(PALETTES)]
    if kind == 'verse':
        t, r = verses[key], key; im = card(i, 'verse', t, r, pal); cap = CAP_V.format(t=t, r=r)
    else:
        im = card(i, 'quote', key, None, pal); cap = CAP_Q.format(t=key)
    name = f'v{i + 1:02d}.jpg'; im.save(os.path.join(OUT, name), quality=88, optimize=True)
    items.append({'image': name, 'caption': cap})
json.dump(items, open(os.path.join(HERE, '..', 'content-visuels.json'), 'w'), ensure_ascii=False, indent=1)
print(len(items), 'images')
