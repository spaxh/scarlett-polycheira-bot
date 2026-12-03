"""Ícones do servidor em pixel art (assets/icones/<estacao>.png e assets/home.png).
Uma casinha 32x32 (ampliada x16) que se enfeita conforme a data.
"""
import math
import os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), "..", "..", "assets")
OUT = os.path.join(ROOT, "icones")
os.makedirs(OUT, exist_ok=True)
N, S = 32, 16
INK = (58, 28, 34)

THEMES = {
    "comum": {"bg": (244, 196, 204), "bg2": (236, 178, 190), "roof": (196, 72, 70), "wall": (250, 232, 210)},
    "natal": {"bg": (40, 70, 58), "bg2": (34, 60, 50), "roof": (196, 60, 64), "wall": (250, 232, 210)},
    "pascoa": {"bg": (200, 224, 246), "bg2": (184, 210, 238), "roof": (236, 140, 180), "wall": (255, 244, 220)},
    "aniversario": {"bg": (252, 214, 150), "bg2": (244, 196, 128), "roof": (232, 96, 140), "wall": (255, 240, 220)},
    "junina": {"bg": (40, 36, 76), "bg2": (34, 30, 66), "roof": (176, 110, 60), "wall": (246, 222, 180)},
    "halloween": {"bg": (70, 44, 96), "bg2": (60, 36, 84), "roof": (60, 52, 70), "wall": (214, 190, 160)},
}


def house(t):
    img = Image.new("RGB", (N, N), t["bg"])
    d = ImageDraw.Draw(img)
    px = img.load()
    for y in range(N):  # fundo com bolinhas suaves
        for x in range(N):
            if (x % 4 == 1 and y % 4 == 1) and (x // 4 + y // 4) % 2 == 0:
                px[x, y] = t["bg2"]
    wall_d = tuple(int(c * 0.86) for c in t["wall"])
    roof_d = tuple(int(c * 0.78) for c in t["roof"])
    d.rectangle((20, 7, 23, 13), fill=t["roof"], outline=INK)  # chaminé
    d.rectangle((8, 16, 24, 26), fill=t["wall"], outline=INK)  # paredes
    d.line([(9, 25), (23, 25)], fill=wall_d)
    d.polygon([(5, 17), (16, 6), (27, 17)], fill=t["roof"], outline=INK)  # telhado
    d.line([(8, 16), (24, 16)], fill=roof_d)
    d.rectangle((14, 19, 18, 26), fill=(150, 96, 60), outline=INK)  # porta
    px[17, 23] = (255, 220, 120)
    d.rectangle((10, 18, 12, 20), fill=(255, 214, 120), outline=INK)  # janelas acesas
    d.rectangle((20, 18, 22, 20), fill=(255, 214, 120), outline=INK)
    d.line([(6, 27), (26, 27)], fill=INK)  # chão
    return img, d, px


def comum(d, px, t):
    px[16, 12] = (255, 150, 170)  # coraçãozinho no sótão
    px[15, 11] = px[17, 11] = (255, 150, 170)
    for (x, y) in ((22, 5), (21, 3), (22, 1)):  # fumacinha
        px[x, y] = (255, 255, 255)
    for x in range(7, 26, 3):  # floreira
        px[x, 28] = (120, 180, 100)
        px[x, 29] = (120, 180, 100)
        px[x, 27] = (255, 150, 180) if x % 2 else (255, 230, 120)


def natal(d, px, t):
    snow = (250, 252, 255)
    d.line([(6, 16), (16, 6), (26, 16)], fill=snow)
    d.line([(7, 16), (16, 7), (25, 16)], fill=snow)
    d.rectangle((20, 6, 23, 7), fill=snow)
    cols = [(255, 90, 90), (255, 220, 90), (110, 180, 255), (120, 240, 130)]
    for i, x in enumerate(range(8, 25, 2)):
        px[x, 17] = cols[i % 4]
    d.ellipse((14, 10, 18, 14), outline=(60, 150, 80))  # guirlanda
    px[16, 14] = (220, 50, 60)
    for (x, y) in ((3, 4), (28, 8), (4, 21), (28, 22), (11, 2), (27, 2), (6, 12)):
        px[x, y] = snow
    d.rectangle((0, 28, 31, 31), fill=snow)


def pascoa(d, px, t):
    for x0, c in ((4, (255, 170, 210)), (24, (170, 210, 255))):
        d.ellipse((x0, 22, x0 + 3, 27), fill=c, outline=INK)
        px[x0 + 1, 24] = px[x0 + 2, 24] = (255, 255, 255)
    for x0 in (12, 18):  # orelhinhas no telhado
        d.rectangle((x0, 1, x0 + 2, 7), fill=(255, 255, 255), outline=INK)
        px[x0 + 1, 3] = px[x0 + 1, 4] = (255, 190, 205)
    d.polygon([(5, 17), (16, 6), (27, 17)], outline=INK)
    d.line([(0, 28), (31, 28)], fill=(120, 190, 100))


def aniversario(d, px, t):
    d.polygon([(19, 6), (21, 0), (23, 6)], fill=(250, 112, 160), outline=INK)
    px[21, 3] = (255, 228, 120)
    for (x, y, c) in ((3, 4, (255, 120, 170)), (27, 7, (130, 210, 255)), (5, 12, (255, 220, 100)), (28, 14, (150, 230, 150)), (9, 2, (200, 150, 255))):
        px[x, y] = c
        px[x + 1, y + 1] = c
    for i, x in enumerate(range(8, 25, 2)):
        px[x, 17] = [(255, 120, 170), (255, 220, 100), (130, 210, 255)][i % 3]


def junina(d, px, t):
    cols = [(255, 90, 90), (255, 220, 90), (90, 200, 120), (90, 150, 255)]
    for x in range(0, 32):
        px[x, 2 + round(1.5 * math.sin(x / 5))] = (220, 200, 170)
    for i, x in enumerate(range(1, 30, 3)):  # bandeirinhas
        y = 3 + round(1.5 * math.sin(x / 5))
        d.polygon([(x, y), (x + 2, y), (x + 1, y + 2)], fill=cols[i % 4])
    for (x, y) in ((4, 10), (28, 11), (26, 7)):
        px[x, y] = (255, 250, 220)
    d.polygon([(24, 27), (26, 21), (28, 27)], fill=(255, 160, 50))  # fogueirinha
    px[26, 24] = px[26, 25] = (255, 230, 120)
    d.line([(23, 28), (29, 28)], fill=(130, 84, 50))


def halloween(d, px, t):
    d.ellipse((24, 2, 29, 7), fill=(255, 244, 200))  # lua
    d.ellipse((26, 1, 30, 6), fill=t["bg"])
    for (x, y) in ((11, 19), (21, 19)):  # olhos nas janelas
        px[x, y] = (255, 120, 40)
    d.ellipse((24, 22, 30, 27), fill=(240, 140, 40), outline=INK)  # abóbora
    px[27, 21] = (80, 120, 50)
    px[26, 24] = px[28, 24] = (255, 240, 120)
    for (x, y) in ((5, 6), (6, 5), (7, 6), (8, 6), (9, 5), (10, 6)):  # morceguinho
        px[x, y] = INK


DECOR = {"comum": comum, "natal": natal, "pascoa": pascoa, "aniversario": aniversario, "junina": junina, "halloween": halloween}

if __name__ == "__main__":
    for name, fn in DECOR.items():
        t = THEMES[name]
        img, d, px = house(t)
        fn(d, px, t)
        big = img.resize((N * S, N * S), Image.NEAREST)
        big.save(os.path.join(OUT, f"{name}.png"))
        if name == "comum":
            big.save(os.path.join(ROOT, "home.png"))
        print(name)
