"""Sala da casa em pixel art para o ano todo (assets/sala/<decoracao>-<periodo>.gif).
decorações: comum, pascoa, aniversario, junina, halloween   períodos: dia, tarde, noite
O Natal tem arte própria (scripts/arte/natal.py).   Uso: python3 scripts/arte/sala.py [decoracao ...]
"""
import math
import os
import random
import sys
from PIL import Image

W, H, S = 200, 120, 4
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "sala")
FRAMES = 12


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def scale(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


class Canvas:
    def __init__(self):
        self.img = Image.new("RGB", (W, H))
        self.px = self.img.load()

    def put(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H:
            self.px[x, y] = c

    def get(self, x, y):
        return self.px[int(x), int(y)]

    def blend(self, x, y, c, t):
        x, y = int(x), int(y)
        if 0 <= x < W and 0 <= y < H:
            self.px[x, y] = mix(self.px[x, y], c, t)

    def rect(self, x0, y0, x1, y1, c):
        for y in range(int(y0), int(y1)):
            for x in range(int(x0), int(x1)):
                self.put(x, y, c)

    def disc(self, cx, cy, r, c, ry=None):
        ry = ry or r
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if ((x - cx) / r) ** 2 + ((y - cy) / ry) ** 2 <= 1:
                    self.put(x, y, c)

    def glow(self, cx, cy, r, c, k):
        for y in range(int(cy - r), int(cy + r + 1)):
            for x in range(int(cx - r), int(cx + r + 1)):
                d = math.hypot(x - cx, y - cy) / r
                if d < 1:
                    self.blend(x, y, c, k * (1 - d) ** 2)


SKY = {
    "dia": ((120, 180, 236), (186, 222, 248)),
    "tarde": ((246, 150, 96), (126, 84, 146)),
    "noite": ((16, 22, 56), (40, 50, 96)),
}
AMB = {"dia": 1.0, "tarde": 0.82, "noite": 0.62}
rng0 = random.Random(11)
STARS = [(rng0.randint(15, 52), rng0.randint(17, 52)) for _ in range(16)]
CLOUDS = [(rng0.uniform(0, 60), rng0.randint(20, 40), rng0.randint(5, 9)) for _ in range(3)]


def room(cv, t, period, deco):
    amb = AMB[period]
    wall = {"halloween": ((70, 48, 78), (78, 54, 86)), "pascoa": ((150, 118, 132), (160, 128, 140))}.get(deco, ((100, 58, 68), (108, 64, 74)))
    for y in range(H):
        for x in range(W):
            if y < 88:
                c = wall[0] if (x // 6) % 2 else wall[1]
                if y > 84:
                    c = (70, 40, 34)
            else:
                plank = (y - 88) // 5
                c = (122, 80, 46) if (x + plank * 17) // 28 % 2 else (112, 72, 43)
                if (y - 88) % 5 == 0:
                    c = (86, 54, 32)
            cv.px[x, y] = scale(c, amb)
    # tapete
    for y in range(92, 112):
        for x in range(50, 150):
            e = ((x - 100) / 48) ** 2 + ((y - 102) / 9) ** 2
            if e <= 1:
                cv.px[x, y] = scale((150, 40, 50) if e > 0.6 else (176, 62, 68), amb)


def window(cv, t, period, deco):
    amb = AMB[period]
    top, bot = SKY[period]
    if deco == "halloween" and period == "noite":
        top, bot = (30, 16, 50), (70, 36, 90)
    frame = lambda x, y: x < 14 or x > 53 or y < 16 or y > 55 or x in (33, 34) or y in (35, 36)
    for y in range(14, 58):
        for x in range(12, 56):
            cv.px[x, y] = scale((120, 80, 50), amb) if frame(x, y) else mix(top, bot, (y - 16) / 40)
    inside = lambda x, y: 14 <= x <= 53 and 16 <= y <= 55 and not frame(x, y)
    if period == "noite":
        for i, (sx, sy) in enumerate(STARS):
            if (i + t) % 5 and inside(sx, sy):
                cv.put(sx, sy, (240, 240, 255))
        moon = (236, 200, 120) if deco == "halloween" else (236, 236, 210)
        for y in range(19, 30):
            for x in range(39, 51):
                if (x - 45) ** 2 + (y - 24) ** 2 <= 20 and inside(x, y):
                    cv.put(x, y, moon)
    else:
        sun = (255, 236, 140) if period == "dia" else (255, 170, 80)
        sx, sy = (44, 24) if period == "dia" else (24, 46)
        for y in range(sy - 5, sy + 6):
            for x in range(sx - 5, sx + 6):
                if (x - sx) ** 2 + (y - sy) ** 2 <= 18 and inside(x, y):
                    cv.put(x, y, sun)
        for cx0, cy, r in CLOUDS:
            cx = 10 + (cx0 + t * 0.6) % 56
            for y in range(cy - 3, cy + 3):
                for x in range(int(cx - r), int(cx + r)):
                    if ((x - cx) / r) ** 2 + ((y - cy) / 3) ** 2 <= 1 and inside(x, y):
                        cv.put(x, y, (250, 250, 255) if period == "dia" else (250, 200, 190))
    if deco == "halloween":  # morcegos
        for k in range(3):
            bx = 16 + (k * 13 + t * 2) % 36
            by = 22 + k * 7 + (1 if (t + k) % 2 else -1)
            for dx, dy in ((0, 0), (-1, -1 if t % 2 else 0), (1, -1 if t % 2 else 0), (-2, 0), (2, 0)):
                if inside(bx + dx, by + dy):
                    cv.put(bx + dx, by + dy, (20, 10, 24))
    for x in range(12, 56):  # peitoril
        cv.put(x, 57, scale((120, 80, 50), amb))
        cv.put(x, 58, scale((140, 96, 60), amb))
    if deco == "pascoa":  # florzinhas no peitoril
        for k, x in enumerate(range(16, 54, 6)):
            cv.put(x, 56, [(255, 150, 200), (255, 230, 120), (180, 160, 255)][k % 3])
            cv.put(x, 57, (80, 150, 80))


def fireplace(cv, t, period, deco):
    amb = AMB[period]
    lit = period != "dia" or deco == "junina"
    for y in range(44, 88):
        for x in range(138, 188):
            brick = ((x + (y // 4 % 2) * 4) % 8 == 0) or y % 4 == 0
            c = (110, 70, 44) if y < 49 else ((120, 70, 60) if brick else (150, 88, 72))
            cv.px[x, y] = scale(c, amb)
    cv.rect(150, 62, 176, 88, (24, 14, 12))
    for x in range(152, 174, 3):
        cv.put(x, 87, (90, 50, 30))
        cv.put(x + 1, 86, (80, 44, 26))
    if lit:
        big = 1.5 if deco == "junina" else 1
        for x in range(152, 174):
            h = (10 + 6 * math.sin(x * 0.9 + t * 1.7) + 4 * math.sin(x * 0.37 - t * 2.3)) * big
            for k in range(int(min(h, 24))):
                f = k / max(h, 1)
                cv.put(x, 86 - k, mix((255, 220, 90), (220, 60, 20), f) if f < 0.85 else (150, 30, 10))
        for y in range(88, 100):
            for x in range(140, 186):
                d = math.hypot((x - 163) / 30, (y - 88) / 10)
                if d < 1:
                    cv.blend(x, y, (255, 150, 70), 0.25 * (1 - d))


def armchair(cv, period, x0=84, y0=62):
    amb = AMB[period]
    c1, c2 = scale((150, 60, 60), amb), scale((120, 44, 48), amb)
    cv.rect(x0, y0, x0 + 30, y0 + 18, c2)          # encosto
    cv.rect(x0 + 2, y0 + 2, x0 + 28, y0 + 16, c1)
    cv.rect(x0 - 3, y0 + 12, x0 + 33, y0 + 24, c2)  # assento + braços
    cv.rect(x0 + 2, y0 + 13, x0 + 28, y0 + 20, c1)
    cv.rect(x0 - 2, y0 + 24, x0, y0 + 27, scale((80, 50, 30), amb))
    cv.rect(x0 + 30, y0 + 24, x0 + 32, y0 + 27, scale((80, 50, 30), amb))
    cv.rect(x0 + 8, y0 + 6, x0 + 20, y0 + 13, scale((240, 210, 150), amb))  # almofada


def lamp(cv, t, period):
    amb = AMB[period]
    cv.rect(125, 50, 127, 88, scale((60, 44, 30), amb))
    cv.rect(121, 86, 131, 88, scale((60, 44, 30), amb))
    for y in range(44, 52):
        w = 3 + (y - 44) // 2
        cv.rect(126 - w, y, 126 + w + 1, y + 1, scale((240, 200, 140), max(amb, 0.8)))
    if period != "dia":
        cv.glow(126, 52, 34, (255, 200, 120), 0.35)


def side_table(cv, t, period):
    amb = AMB[period]
    cv.rect(60, 76, 74, 78, scale((110, 70, 40), amb))
    cv.rect(62, 78, 64, 88, scale((90, 56, 32), amb))
    cv.rect(70, 78, 72, 88, scale((90, 56, 32), amb))
    cv.rect(64, 72, 69, 76, (240, 240, 236))  # xícara
    cv.put(69, 73, (240, 240, 236))
    cv.put(70, 74, (240, 240, 236))
    for k in range(3):  # vapor
        y = 70 - ((t + k * 4) % 12) // 2
        cv.blend(66 + int(math.sin((t + k * 3) / 2) * 1.5), y, (255, 255, 255), 0.5)


def cat(cv, t, period):
    """Biscoito, o gato da casa, dormindo no tapete."""
    amb = AMB[period]
    body, dark = scale((240, 160, 80), max(amb, 0.75)), scale((200, 120, 60), max(amb, 0.75))
    cx, cy = 70, 99
    cv.disc(cx, cy, 8, body, 4)
    for k in range(-6, 7, 4):
        cv.put(cx + k, cy - 2, dark)
    cv.disc(cx - 8, cy - 1, 4, body, 3)                  # cabeça
    cv.put(cx - 11, cy - 4, body); cv.put(cx - 10, cy - 5, body)  # orelhas
    cv.put(cx - 6, cy - 4, body); cv.put(cx - 7, cy - 5, body)
    cv.put(cx - 10, cy - 1, (60, 40, 30)); cv.put(cx - 7, cy - 1, (60, 40, 30))  # olhos fechados
    sway = int(2 * math.sin(t / FRAMES * 2 * math.pi))
    for k in range(6):                                    # rabo
        cv.put(cx + 8 + k, cy + 2 - (k * sway) // 4, dark)
    if period == "noite":
        for k in range(2):
            ph = (t + k * 6) % 12
            zx, zy = cx - 12 - ph // 3, cy - 8 - ph
            if ph < 10:
                for dx, dy in ((0, 0), (1, 0), (2, 0), (1, 1), (0, 2), (1, 2), (2, 2)):
                    cv.blend(zx + dx, zy + dy, (230, 230, 255), 0.8 - ph * 0.06)


def bunting(cv, t, y0, colors, sag=4, step=6):
    for x in range(0, W):
        y = y0 + int(sag * abs(math.sin(x / 34 * math.pi)))
        cv.put(x, y, (90, 70, 50))
        if x % step == 0:
            c = colors[(x // step) % len(colors)]
            sw = 1 if (t + x // step) % 4 == 0 else 0
            for k in range(4):
                for dx in range(-(3 - k) // 1, (3 - k) + 1):
                    if abs(dx) <= 2 - k // 2:
                        cv.put(x + dx + sw * (k > 1), y + 1 + k, c)


def egg(cv, x, y, c, stripe):
    cv.disc(x, y, 2.4, c, 3.2)
    for dx in range(-2, 3):
        cv.put(x + dx, y, stripe)


def deco_pascoa(cv, t, period):
    bunting(cv, t, 3, [(255, 180, 210), (180, 220, 255), (255, 240, 160), (190, 240, 190)])
    amb = AMB[period]
    # cesta com ovos no tapete
    cv.rect(108, 96, 126, 104, scale((180, 130, 70), amb))
    for x in range(108, 126, 2):
        cv.put(x, 97, scale((150, 100, 50), amb))
    for i, (x, y) in enumerate(((111, 94), (116, 93), (121, 94))):
        egg(cv, x, y, [(255, 150, 200), (150, 200, 255), (255, 230, 120)][i], (255, 255, 255))
    for x in range(108, 127):  # alça
        y = 96 - int(9 * math.sin((x - 108) / 18 * math.pi))
        cv.put(x, y, scale((150, 100, 50), amb))
    # ovos escondidos
    egg(cv, 158, 41, (180, 160, 255), (255, 240, 150))
    egg(cv, 186, 84, (150, 230, 170), (255, 180, 210))
    # coelhinho espiando na janela
    up = 1 if t % 6 < 3 else 0
    cv.disc(24, 53 - up, 4, (245, 245, 245), 3)
    for k in range(6):
        cv.put(22, 48 - k - up, (245, 245, 245)); cv.put(26, 48 - k - up, (245, 245, 245))
        cv.put(22, 47 - k - up, (255, 190, 200)) if k in (2, 3) else None
    cv.put(23, 52 - up, (40, 30, 30)); cv.put(25, 52 - up, (40, 30, 30))


def deco_aniversario(cv, t, period):
    bunting(cv, t, 3, [(255, 90, 90), (255, 210, 80), (100, 180, 255), (120, 220, 120), (220, 120, 255)], step=5)
    amb = AMB[period]
    # mesa com bolo
    cv.rect(84, 74, 118, 77, scale((140, 90, 50), amb))
    cv.rect(87, 77, 90, 88, scale((110, 70, 40), amb)); cv.rect(112, 77, 115, 88, scale((110, 70, 40), amb))
    cv.rect(91, 64, 111, 74, (250, 220, 230))
    cv.rect(91, 64, 111, 66, (255, 140, 170))
    for x in range(91, 111, 3):
        cv.put(x, 67, (255, 140, 170))
    cv.rect(94, 58, 108, 64, (250, 230, 236))
    for i, x in enumerate(range(96, 107, 3)):  # velas
        cv.rect(x, 54, x + 1, 58, [(120, 200, 255), (255, 200, 90), (255, 130, 180), (140, 230, 140)][i % 4])
        fl = (t + i) % 3
        cv.put(x, 53 - (fl == 0), (255, 220, 90)); cv.put(x, 52, (255, 160, 60)) if fl else None
        cv.glow(x, 52, 6, (255, 200, 120), 0.25)
    # balões
    for k, (bx, c) in enumerate(((70, (255, 90, 110)), (78, (100, 180, 255)), (130, (255, 210, 80)), (138, (190, 120, 255)))):
        by = 26 + (k % 2) * 6 + int(2 * math.sin((t + k * 3) / FRAMES * 2 * math.pi))
        cv.disc(bx, by, 5, c, 6)
        cv.put(bx - 2, by - 3, mix(c, (255, 255, 255), 0.6))
        for y in range(by + 6, 74 if 84 <= bx <= 118 else 86):
            cv.put(bx + int(math.sin(y / 3) * 0.8), y, (230, 230, 230))
    # confete
    rng = random.Random(5)
    for _ in range(30):
        x, y0 = rng.randint(0, W - 1), rng.randint(0, 86)
        y = (y0 + t * 2) % 86
        cv.put(x, y, [(255, 90, 90), (255, 210, 80), (100, 180, 255), (120, 220, 120)][rng.randint(0, 3)])
    # presentes
    for x0, w, c in ((122, 9, (90, 170, 220)), (132, 7, (230, 90, 120))):
        cv.rect(x0, 88 - w, x0 + w, 88, scale(c, amb + 0.1))
        cv.rect(x0 + w // 2, 88 - w, x0 + w // 2 + 1, 88, (255, 240, 200))


def deco_junina(cv, t, period):
    cols = [(255, 80, 80), (255, 220, 60), (60, 160, 255), (80, 210, 100), (255, 140, 40), (220, 100, 220)]
    bunting(cv, t, 2, cols, sag=5, step=5)
    bunting(cv, t + 2, 12, cols[::-1], sag=3, step=5)
    amb = AMB[period]
    armchair(cv, period)
    # chapéu de palha na poltrona
    cv.rect(92, 58, 106, 60, (230, 200, 110)); cv.rect(95, 54, 103, 58, (220, 186, 96))
    cv.rect(95, 57, 103, 58, (200, 60, 60))
    # milho na cornija
    for k, x in enumerate((144, 152, 160)):
        cv.rect(x, 38, x + 4, 44, (250, 210, 70))
        cv.put(x - 1, 43, (110, 170, 70)); cv.put(x + 4, 43, (110, 170, 70))
    # balões juninos (lanterninhas)
    for k, x in enumerate((64, 134)):
        y = 26 + int(math.sin((t + k * 4) / 3))
        cv.rect(x, y, x + 5, y + 7, cols[k * 2])
        cv.rect(x + 1, y + 7, x + 4, y + 8, (255, 220, 120))
        cv.glow(x + 2, y + 4, 8, (255, 200, 120), 0.3)


def pumpkin(cv, t, x, y, r=5):
    cv.disc(x, y, r + 1, (230, 120, 30), r)
    for dx in (-r // 2, r // 2):
        for yy in range(y - r + 1, y + r):
            cv.put(x + dx, yy, (200, 96, 20))
    cv.rect(x - 1, y - r - 2, x + 1, y - r, (90, 120, 40))
    lit = (255, 220, 90) if (t + x) % 4 else (255, 180, 60)
    cv.put(x - 2, y - 1, lit); cv.put(x + 2, y - 1, lit)
    for dx in range(-2, 3):
        cv.put(x + dx, y + 2, lit)
    cv.glow(x, y, 10, (255, 160, 60), 0.2)


def deco_halloween(cv, t, period):
    armchair(cv, period)
    pumpkin(cv, t, 112, 98, 6)
    pumpkin(cv, t, 127, 101, 4)
    pumpkin(cv, t, 156, 40, 4)
    pumpkin(cv, t, 172, 40, 3)
    # teias nos cantos
    for k in range(10):
        cv.put(k, k, (200, 200, 210)); cv.put(k, 0, (200, 200, 210)); cv.put(0, k, (200, 200, 210))
        cv.put(W - 1 - k, k, (200, 200, 210)); cv.put(W - 1 - k, 0, (200, 200, 210)); cv.put(W - 1, k, (200, 200, 210))
    for r in (4, 7):
        for a in range(0, 90, 15):
            cv.put(r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), (180, 180, 190))
            cv.put(W - 1 - r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), (180, 180, 190))
    # aranha descendo
    sy = 14 + int(4 * math.sin(t / FRAMES * 2 * math.pi))
    for y in range(0, sy):
        cv.put(190, y, (200, 200, 210))
    cv.disc(190, sy, 1.5, (30, 20, 30))
    # tom roxo
    for y in range(H):
        for x in range(W):
            cv.blend(x, y, (90, 40, 120), 0.12)


def scene(t, period, deco):
    cv = Canvas()
    room(cv, t, period, deco)
    window(cv, t, period, deco)
    fireplace(cv, t, period, deco)
    if deco in ("comum", "pascoa"):
        armchair(cv, period)
    if deco != "aniversario":
        lamp(cv, t, period)
    if deco == "comum":
        side_table(cv, t, period)
    {"pascoa": deco_pascoa, "aniversario": deco_aniversario, "junina": deco_junina, "halloween": deco_halloween}.get(deco, lambda *a: None)(cv, t, period)
    cat(cv, t, period)
    return cv.img


def save(path, frames, ms):
    big = Image.new("RGB", (W, H * len(frames)))
    for k, f in enumerate(frames):
        big.paste(f, (0, H * k))
    pal = big.quantize(colors=220, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = [f.quantize(palette=pal, dither=Image.Dither.NONE).resize((W * S, H * S), Image.NEAREST) for f in frames]
    out[0].save(path, save_all=True, append_images=out[1:], duration=ms, loop=0, disposal=1, optimize=True)
    return os.path.getsize(path) // 1024


os.makedirs(OUT, exist_ok=True)
decos = sys.argv[1:] or ["comum", "pascoa", "aniversario", "junina", "halloween"]
for deco in decos:
    for period in ("dia", "tarde", "noite"):
        path = os.path.join(OUT, f"{deco}-{period}.gif")
        kb = save(path, [scene(t, period, deco) for t in range(FRAMES)], 170)
        print(f"{deco}-{period}.gif {kb} KB", flush=True)
