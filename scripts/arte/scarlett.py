"""A Scarlett em pixel art: avatar (assets/scarlett/<estacao>.png) e banner animado
(assets/scarlett/banner-<estacao>.gif). Cada data ganha um acessório no avatar e um enfeite no banner.
"""
import math
import os
import random
import sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
import fonte  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "scarlett")
os.makedirs(OUT, exist_ok=True)

N = 64  # avatar em pixels lógicos (x8 = 512)
INK = (58, 28, 34, 255)
SKIN = (248, 204, 172, 255)
SKIN_D = (226, 164, 136, 255)
HAIR = (206, 72, 48, 255)
HAIR_D = (158, 46, 36, 255)
HAIR_L = (240, 120, 74, 255)
EYE = (70, 40, 34, 255)
WHITE = (255, 250, 244, 255)
SWEATER = (246, 190, 76, 255)
SWEATER_D = (214, 150, 52, 255)
BLUSH = (242, 140, 140, 255)
FRECKLE = (200, 120, 90, 255)
LIP = (214, 96, 104, 255)

BGS = {
    "comum": ((244, 200, 206), (232, 176, 186)),
    "natal": ((48, 92, 70), (36, 72, 56)),
    "pascoa": ((206, 226, 246), (182, 208, 236)),
    "aniversario": ((252, 214, 150), (240, 186, 120)),
    "junina": ((246, 196, 120), (232, 160, 90)),
    "halloween": ((74, 48, 98), (56, 34, 76)),
}


def rgba(c):
    return c if len(c) == 4 else c + (255,)


def outline(layer, color=INK):
    """Contorno de 1 pixel em volta de tudo que não é transparente."""
    src = layer.load()
    out = layer.copy()
    dst = out.load()
    w, h = layer.size
    for y in range(h):
        for x in range(w):
            if src[x, y][3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                X, Y = x + dx, y + dy
                if 0 <= X < w and 0 <= Y < h and src[X, Y][3]:
                    dst[x, y] = color
                    break
    return out


def person():
    """Busto da Scarlett numa camada transparente."""
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # cabelo de trás (chanel com as pontas viradas)
    d.ellipse((13, 9, 51, 47), fill=HAIR)
    d.polygon([(13, 30), (10, 45), (17, 47), (20, 40)], fill=HAIR)
    d.polygon([(51, 30), (54, 45), (47, 47), (44, 40)], fill=HAIR)
    d.rectangle((14, 34, 50, 44), fill=HAIR)
    for x in range(13, 52):  # sombra de baixo do cabelo
        for y in range(40, 48):
            if img.getpixel((x, y))[3] and img.getpixel((x, y)) == HAIR and y >= 43:
                img.putpixel((x, y), HAIR_D)
    # corpo: suéter amarelo e gola branca
    d.polygon([(8, 64), (12, 54), (22, 50), (42, 50), (52, 54), (56, 64)], fill=SWEATER)
    d.line([(12, 58), (12, 64)], fill=SWEATER_D)
    d.line([(51, 58), (51, 64)], fill=SWEATER_D)
    d.polygon([(25, 50), (32, 61), (39, 50)], fill=WHITE)  # camisa
    d.polygon([(22, 50), (32, 64), (24, 64), (19, 53)], fill=SWEATER_D)  # decote em V (sombra)
    d.polygon([(42, 50), (32, 64), (40, 64), (45, 53)], fill=SWEATER_D)
    d.polygon([(23, 50), (32, 63), (27, 64), (21, 53)], fill=SWEATER)
    d.polygon([(41, 50), (32, 63), (37, 64), (43, 53)], fill=SWEATER)
    d.polygon([(25, 49), (31, 51), (28, 55)], fill=WHITE)  # pontas da gola
    d.polygon([(39, 49), (33, 51), (36, 55)], fill=WHITE)
    # pescoço
    d.rectangle((28, 42, 36, 51), fill=SKIN_D)
    d.polygon([(28, 50), (32, 55), (36, 50)], fill=SKIN)
    # rosto
    d.ellipse((18, 15, 46, 47), fill=SKIN)
    d.rectangle((17, 30, 18, 34), fill=SKIN)  # orelhas
    d.rectangle((46, 30, 47, 34), fill=SKIN)
    # franja
    d.polygon([(17, 26), (19, 15), (28, 9), (40, 10), (47, 17), (48, 27), (44, 22), (41, 24), (38, 19), (34, 23),
               (30, 19), (26, 24), (23, 20), (20, 26)], fill=HAIR)
    d.polygon([(17, 26), (15, 34), (18, 38), (19, 28)], fill=HAIR)
    d.polygon([(48, 26), (49, 34), (46, 38), (45, 28)], fill=HAIR)
    # brilho do cabelo
    for (x, y) in ((24, 13), (25, 13), (26, 12), (27, 12), (28, 12), (22, 15), (23, 14)):
        img.putpixel((x, y), HAIR_L)
    for (x, y) in ((35, 12), (36, 12), (37, 13)):
        img.putpixel((x, y), HAIR_L)
    # olhos grandes
    for ex in (23, 36):
        d.rectangle((ex, 29, ex + 4, 34), fill=EYE)
        d.rectangle((ex - 1, 28, ex + 5, 28), fill=INK)  # cílios
        img.putpixel((ex - 1, 29), INK)
        img.putpixel((ex + 5, 29), INK)
        img.putpixel((ex + 1, 30), WHITE)
        img.putpixel((ex + 2, 30), WHITE)
        img.putpixel((ex + 1, 31), WHITE)
        img.putpixel((ex + 3, 33), (130, 84, 64, 255))
    # sobrancelhas
    d.line([(22, 25), (26, 25)], fill=HAIR_D)
    d.line([(37, 25), (41, 25)], fill=HAIR_D)
    # bochechas e sardas
    d.rectangle((20, 36, 23, 37), fill=BLUSH)
    d.rectangle((40, 36, 43, 37), fill=BLUSH)
    for (x, y) in ((22, 35), (25, 36), (24, 38), (27, 37), (37, 37), (39, 35), (40, 38), (42, 34)):
        img.putpixel((x, y), FRECKLE)
    # nariz e boca
    img.putpixel((32, 36), SKIN_D)
    img.putpixel((31, 37), SKIN_D)
    d.line([(29, 40), (35, 40)], fill=LIP)
    d.line([(30, 41), (34, 41)], fill=LIP)
    img.putpixel((28, 39), INK)
    img.putpixel((36, 39), INK)
    d.line([(29, 40), (35, 40)], fill=INK)
    d.line([(30, 41), (34, 41)], fill=LIP)
    return img


# ---------- acessórios por data ----------

def acc_comum(d, img):
    # presilha de lacinho rosa
    pink, pink_d = (250, 150, 180, 255), (220, 100, 140, 255)
    d.polygon([(37, 8), (42, 11), (37, 14)], fill=pink)
    d.polygon([(47, 8), (42, 11), (47, 14)], fill=pink)
    d.rectangle((41, 10, 43, 12), fill=pink_d)


def acc_natal(d, img):
    red, red_d = (214, 52, 60, 255), (168, 34, 46, 255)
    d.polygon([(14, 16), (30, 2), (42, 4), (52, 14)], fill=red)
    d.polygon([(30, 2), (42, 4), (54, 10), (56, 18), (50, 10)], fill=red_d)
    d.rectangle((13, 14, 51, 18), fill=WHITE)
    d.ellipse((52, 16, 58, 22), fill=WHITE)


def acc_pascoa(d, img):
    for x0 in (20, 36):
        d.ellipse((x0, -2, x0 + 8, 16), fill=WHITE)
        d.ellipse((x0 + 2, 1, x0 + 6, 13), fill=(250, 186, 206, 255))
    d.rectangle((17, 13, 47, 14), fill=(250, 186, 206, 255))


def acc_aniversario(d, img):
    d.polygon([(38, 12), (44, -1), (50, 13)], fill=(250, 112, 160, 255))
    for i, y in enumerate((4, 8, 11)):
        d.line([(44 - (y + 1) // 2 + 1, y), (44 + (y + 1) // 2 - 1, y)], fill=(255, 228, 120, 255))
    d.ellipse((42, -3, 46, 1), fill=(255, 228, 120, 255))


def acc_junina(d, img):
    straw, straw_d = (236, 196, 110, 255), (196, 150, 76, 255)
    d.ellipse((6, 10, 58, 20), fill=straw)
    d.ellipse((18, 0, 46, 16), fill=straw)
    d.rectangle((19, 10, 45, 13), fill=(214, 70, 70, 255))
    for x in range(8, 58, 3):
        img.putpixel((x, 16), straw_d)
    # trancinhas e pintinha de caipira
    img.putpixel((40, 39), (120, 70, 50, 255))


def acc_halloween(d, img):
    purple, purple_d = (96, 56, 132, 255), (66, 36, 98, 255)
    d.ellipse((4, 12, 60, 20), fill=purple_d)
    d.polygon([(18, 15), (30, -4), (38, -2), (46, 15)], fill=purple)
    d.polygon([(30, -4), (24, 2), (28, 2)], fill=purple)
    d.rectangle((19, 11, 45, 13), fill=(246, 150, 60, 255))


ACC = {
    "comum": acc_comum, "natal": acc_natal, "pascoa": acc_pascoa,
    "aniversario": acc_aniversario, "junina": acc_junina, "halloween": acc_halloween,
}


def background(season, size=N):
    a, b = BGS[season]
    img = Image.new("RGBA", (size, size), rgba(a))
    px = img.load()
    for y in range(size):
        for x in range(size):
            if (x + y) % 8 < 1 and (x // 8 + y // 8) % 2 == 0:
                px[x, y] = rgba(b)
    rng = random.Random(season)
    sparkle = (255, 246, 220, 255) if season in ("natal", "halloween") else (255, 255, 255, 255)
    for _ in range(7):
        x, y = rng.randrange(3, size - 3), rng.randrange(3, 30)
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            px[x + dx, y + dy] = sparkle
    return img


def avatar(season):
    fig = person()
    ACC[season](ImageDraw.Draw(fig), fig)
    fig = outline(fig)
    img = background(season)
    img.alpha_composite(fig)
    return img.convert("RGB").resize((N * 8, N * 8), Image.NEAREST)


# ---------- banner (200x80 lógicos, x3 = 600x240) ----------

BW, BH, BS = 200, 80, 3
FRAMES = 12
FLOOR = 66

BANNER = {
    "comum": {"wall": (120, 70, 84), "wall2": (128, 76, 90), "lights": [(255, 214, 140)], "sky": (40, 50, 96)},
    "natal": {"wall": (104, 56, 66), "wall2": (112, 62, 72), "lights": [(255, 90, 90), (255, 220, 90), (110, 180, 255), (120, 240, 130)], "sky": (24, 32, 70)},
    "pascoa": {"wall": (150, 120, 160), "wall2": (158, 128, 168), "lights": [(255, 190, 220), (190, 230, 255), (255, 240, 160)], "sky": (110, 170, 230)},
    "aniversario": {"wall": (150, 84, 110), "wall2": (160, 92, 118), "lights": [(255, 120, 170), (255, 220, 100), (130, 210, 255)], "sky": (60, 60, 120)},
    "junina": {"wall": (126, 78, 56), "wall2": (134, 84, 60), "lights": [(255, 90, 90), (255, 220, 90), (90, 200, 120), (90, 150, 255)], "sky": (30, 30, 70)},
    "halloween": {"wall": (64, 42, 80), "wall2": (70, 46, 88), "lights": [(255, 150, 50), (170, 110, 255)], "sky": (16, 14, 40)},
}
TAGS = {"comum": "a casa do Spaxh", "natal": "feliz natal!", "pascoa": "feliz páscoa!",
        "aniversario": "dia de festa!", "junina": "arraiá da casa", "halloween": "gostosuras!"}
WOOD, WOOD_D = (116, 76, 46, 255), (92, 58, 36, 255)


def banner_frame(season, f, pic):
    cfg = BANNER[season]
    img = Image.new("RGBA", (BW, BH), rgba(cfg["wall"]))
    d = ImageDraw.Draw(img)
    px = img.load()
    for x in range(0, BW, 12):  # papel de parede listrado
        d.rectangle((x, 0, x + 5, FLOOR), fill=rgba(cfg["wall2"]))
    d.rectangle((0, FLOOR, BW, BH), fill=WOOD)  # assoalho
    for i, y in enumerate(range(FLOOR + 1, BH, 4)):
        d.line([(0, y), (BW, y)], fill=WOOD_D)
        for x in range((i * 11) % 23, BW, 23):
            d.line([(x, y), (x, y + 3)], fill=WOOD_D)
    d.rectangle((0, FLOOR - 2, BW, FLOOR), fill=(74, 46, 30, 255))  # rodapé
    # janela com céu e estrelas
    d.rectangle((8, 12, 42, 48), fill=WOOD_D)
    d.rectangle((10, 14, 40, 46), fill=rgba(cfg["sky"]))
    rng = random.Random(7)
    for i in range(12):
        x, y = rng.randrange(11, 40), rng.randrange(15, 45)
        if (i + f) % 4 and season != "pascoa":
            px[x, y] = (255, 250, 220, 255)
    if season == "pascoa":  # céu de dia, com sol e nuvem
        d.ellipse((29, 17, 37, 25), fill=(255, 236, 140, 255))
        d.ellipse((12, 34, 24, 40), fill=(250, 250, 255, 255))
        d.ellipse((17, 31, 27, 39), fill=(250, 250, 255, 255))
    else:
        d.ellipse((29, 17, 36, 24), fill=(255, 244, 200, 255))  # lua
        d.ellipse((32, 16, 38, 22), fill=rgba(cfg["sky"]))
    d.line([(25, 14), (25, 46)], fill=WOOD_D)
    d.line([(10, 30), (40, 30)], fill=WOOD_D)
    d.rectangle((6, 48, 44, 50), fill=(140, 96, 60, 255))  # parapeito
    # retrato da Scarlett num quadro dourado
    d.rectangle((52, 8, 105, 61), fill=(232, 186, 80, 255))
    d.rectangle((53, 9, 104, 60), fill=(176, 128, 44, 255))
    d.rectangle((54, 10, 103, 59), fill=(214, 170, 70, 255))
    img.alpha_composite(pic, (55, 11))
    # cordão de luzinhas piscando
    lights = cfg["lights"]
    for x in range(BW):
        y = 3 + round(2 * math.sin(x / 10))
        if px[x, y][:3] in (cfg["wall"], cfg["wall2"]):
            px[x, y] = (60, 40, 30, 255)
    for i, x in enumerate(range(3, BW, 8)):
        y = 4 + round(2 * math.sin(x / 10))
        on = (i + f // 2) % 3 != 0
        c = lights[i % len(lights)]
        d.rectangle((x, y, x + 1, y + 2), fill=rgba(c) if on else rgba(tuple(v // 2 for v in c)))
    # nome e lema
    ink = (40, 18, 22, 255)
    fonte.draw(img, 114, 13, "Scarlett", (255, 230, 170, 255), 2, ink)
    fonte.draw(img, 115, 33, "Polycheira", (246, 190, 200, 255), 1, ink)
    fonte.draw(img, 115, 45, TAGS[season], (250, 220, 190, 255), 1, ink)
    # o Biscoito dormindo no tapete, com a cauda balançando
    cx = 56  # deslocamento do tapete/gato
    d.ellipse((58 + cx, 68, 100 + cx, 77), fill=(176, 60, 70, 255))
    d.ellipse((61 + cx, 69, 97 + cx, 76), fill=(196, 80, 88, 255))
    cat = (232, 150, 80, 255)
    d.ellipse((70 + cx, 62, 86 + cx, 72), fill=cat)
    d.ellipse((68 + cx, 64, 76 + cx, 71), fill=cat)
    d.polygon([(68 + cx, 65), (69 + cx, 60), (72 + cx, 64)], fill=cat)
    d.polygon([(73 + cx, 64), (75 + cx, 60), (76 + cx, 65)], fill=cat)
    for x in (70, 73):
        px[x + cx, 67] = INK
    for x in range(78, 85, 3):
        px[x + cx, 64] = (204, 120, 60, 255)
    tail = round(2 * math.sin(f / FRAMES * 2 * math.pi))
    d.line([(86 + cx, 69), (89 + cx, 67 + tail), (91 + cx, 65 + tail)], fill=cat, width=1)
    if f % 6 < 4:  # zzz
        fonte.draw(img, 80 + cx + f % 6 // 2, 55 - (f % 6) // 3, "z", (255, 255, 255, 255), 1)
    deco(season, d, img, f)
    return img


def deco(season, d, img, f):
    """Enfeite da data no canto direito do assoalho."""
    px = img.load()
    x0 = 180
    if season == "natal":
        x0 = 182
        d.polygon([(x0, FLOOR), (x0 + 8, 46), (x0 + 16, FLOOR)], fill=(40, 120, 70, 255))
        d.polygon([(x0 + 3, 56), (x0 + 8, 40), (x0 + 13, 56)], fill=(52, 140, 80, 255))
        for i, (x, y) in enumerate(((4, 62), (12, 60), (8, 54), (6, 50), (10, 47), (13, 64))):
            px[x0 + x, y] = (255, 220, 90, 255) if (i + f) % 2 else (255, 90, 90, 255)
        d.rectangle((x0 + 7, 37, x0 + 9, 39), fill=(255, 230, 100, 255))
    elif season == "pascoa":
        for x, c in ((0, (255, 180, 210)), (12, (180, 220, 255)), (6, (255, 240, 150))):
            d.ellipse((x0 + x, 58, x0 + x + 6, 67), fill=rgba(c))
            d.line([(x0 + x + 1, 62), (x0 + x + 5, 62)], fill=(255, 255, 255, 255))
    elif season == "aniversario":
        for x, c in ((0, (255, 120, 170)), (10, (130, 210, 255)), (5, (255, 220, 100))):
            bob = round(math.sin((f + x) / 2))
            d.ellipse((x0 + x, 40 + bob, x0 + x + 7, 49 + bob), fill=rgba(c))
            d.line([(x0 + x + 3, 49 + bob), (x0 + 8, FLOOR)], fill=(240, 240, 240, 255))
    elif season == "junina":
        d.polygon([(x0, FLOOR), (x0 + 8, 56), (x0 + 16, FLOOR)], fill=(130, 84, 50, 255))
        fl = [(255, 220, 80), (255, 140, 40), (255, 90, 50)][f % 3]
        d.polygon([(x0 + 3, 58), (x0 + 8, 44 - f % 2), (x0 + 13, 58)], fill=rgba(fl))
        d.polygon([(x0 + 6, 58), (x0 + 8, 50), (x0 + 10, 58)], fill=(255, 240, 160, 255))
    elif season == "halloween":
        d.ellipse((x0, 52, x0 + 18, FLOOR + 1), fill=(240, 140, 40, 255))
        d.rectangle((x0 + 8, 49, x0 + 9, 52), fill=(80, 120, 50, 255))
        glow = (255, 240, 120, 255) if f % 4 < 3 else (255, 180, 60, 255)
        for x in (4, 12):
            d.rectangle((x0 + x, 56, x0 + x + 1, 58), fill=glow)
        d.line([(x0 + 5, 62), (x0 + 13, 62)], fill=glow)
    else:
        x0 = 182
        d.rectangle((x0, 50, x0 + 16, 53), fill=(150, 96, 60, 255))  # mesinha com chá
        d.line([(x0 + 2, 53), (x0 + 2, FLOOR)], fill=(120, 76, 46, 255))
        d.line([(x0 + 14, 53), (x0 + 14, FLOOR)], fill=(120, 76, 46, 255))
        d.rectangle((x0 + 5, 45, x0 + 10, 50), fill=(250, 250, 250, 255))
        px[x0 + 11, 47] = (250, 250, 250, 255)
        for i in range(3):
            if (f + i) % 4 < 2:
                px[x0 + 7 + (i % 2), 42 - i - f % 2] = (240, 240, 240, 255)


def portrait(season):
    """Recorte 48x48 do avatar (escala 1:1) para o quadro do banner."""
    full = Image.open(os.path.join(OUT, f"{season}.png")).convert("RGBA").resize((N, N), Image.NEAREST)
    return full.crop((8, 2, 56, 50))


def banner(season):
    pic = portrait(season)
    frames = [banner_frame(season, f, pic).convert("RGB").resize((BW * BS, BH * BS), Image.NEAREST) for f in range(FRAMES)]
    pal = frames[0].quantize(colors=255, method=Image.MEDIANCUT)
    q = [fr.quantize(palette=pal, dither=Image.NONE) for fr in frames]
    q[0].save(os.path.join(OUT, f"banner-{season}.gif"), save_all=True, append_images=q[1:], duration=220, loop=0, optimize=False)


if __name__ == "__main__":
    seasons = sys.argv[1:] or list(BGS)
    for s in seasons:
        avatar(s).save(os.path.join(OUT, f"{s}.png"))
        banner(s)
        print(s)
