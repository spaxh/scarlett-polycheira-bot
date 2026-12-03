"""Fundo do cartão de boas-vindas em pixel art (assets/boasvindas/{normal,natal}.png).
O avatar entra no quadro (FRAME) e o texto à direita: as posições estão em src/boasvindas/card.js.
"""
import math
import os
import random
from PIL import Image

W, H, S = 200, 80, 4
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "boasvindas")
FRAME = (62, 10, 106, 54)  # quadro do avatar (x0, y0, x1, y1) em pixels lógicos


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def draw(natal):
    rng = random.Random(3)
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            if y < 66:
                c = (104, 60, 70) if (x // 6) % 2 else (112, 66, 76)
                if y > 62:
                    c = (74, 42, 36)
            else:
                plank = (y - 66) // 5
                c = (124, 82, 48) if (x + plank * 17) // 28 % 2 else (114, 74, 44)
                if (y - 66) % 5 == 0:
                    c = (88, 56, 34)
            px[x, y] = c

    # luz quente do teto
    for y in range(0, 66):
        for x in range(W):
            d = math.hypot((x - 120) / 110, (y - 10) / 70)
            if d < 1:
                px[x, y] = mix(px[x, y], (255, 196, 120), 0.18 * (1 - d))

    # porta aberta para a noite
    for y in range(10, 66):
        for x in range(12, 46):
            if x < 15 or x > 42 or y < 13:
                px[x, y] = (110, 70, 42)  # batente
            else:
                px[x, y] = mix((14, 20, 50), (34, 44, 90), (y - 13) / 53)
    for _ in range(18):
        x, y = rng.randint(16, 41), rng.randint(14, 50)
        px[x, y] = (230, 236, 255) if natal else (200, 210, 255)
    if natal:
        for x in range(15, 43):  # neve lá fora
            for y in range(58 + (x % 3 == 0), 66):
                px[x, y] = (226, 232, 244)
    else:
        for x in range(15, 43):  # gramado escuro
            for y in range(60 + (x % 4 == 0), 66):
                px[x, y] = (34, 58, 40)
    # folha da porta aberta
    for y in range(12, 66):
        for x in range(43, 51):
            sk = (x - 43) * 0.35
            if 12 + sk <= y <= 65 - sk:
                px[x, y] = (150, 92, 52) if x not in (43, 50) else (110, 66, 36)
    px[48, 40] = px[48, 41] = (240, 200, 90)  # maçaneta
    # luz de dentro caindo no chão e capacho
    for y in range(66, 80):
        for x in range(8, 60):
            if abs(x - 29 - (y - 66) * 0.8) < 15 + (y - 66) * 0.6:
                px[x, y] = mix(px[x, y], (255, 210, 140), 0.28)
    for y in range(68, 74):
        for x in range(14, 44):
            px[x, y] = (150, 96, 52) if (x + y) % 3 else (130, 82, 44)
    for x in range(14, 44):
        px[x, 68] = px[x, 73] = (96, 60, 30)

    # quadro dourado do avatar
    x0, y0, x1, y1 = FRAME
    for y in range(y0, y1):
        for x in range(x0, x1):
            edge = min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y)
            if edge < 3:
                px[x, y] = [(150, 110, 40), (230, 190, 90), (190, 148, 60)][edge]
            else:
                px[x, y] = (40, 28, 30)
    # pregos/sombra do quadro
    for x in range(x0 + 2, x1 + 2):
        if y1 < H:
            px[x, y1] = mix(px[x, y1], (40, 20, 20), 0.5)

    # vaso com planta no canto
    for y in range(54, 66):
        for x in range(182, 194):
            if y > 58:
                px[x, y] = (170, 96, 60) if x not in (182, 193) else (140, 76, 46)
    for k in range(40):
        a = rng.uniform(-1.2, 1.2)
        r = rng.uniform(2, 10)
        x, y = int(188 + math.sin(a) * r), int(58 - math.cos(a) * r)
        if 0 <= y < H:
            px[x, y] = (70, 140, 80) if k % 3 else (50, 110, 64)

    if natal:
        # festão no alto com pisca-piscas
        cols = [(255, 70, 70), (255, 214, 80), (90, 170, 255), (110, 235, 120), (255, 130, 210)]
        for x in range(W):
            y = int(3 + 2 * abs(math.sin(x / 12)))
            px[x, y] = (40, 110, 60)
            px[x, y + 1] = (30, 90, 50)
            if x % 9 == 4:
                c = cols[(x // 9) % len(cols)]
                for dx, dy in ((0, 2), (1, 2), (0, 3), (1, 3)):
                    if 0 <= x + dx < W:
                        px[x + dx, y + dy] = c
        # guirlanda acima do quadro
        cx, cy = (x0 + x1) // 2, 6
        for y in range(cy - 6, cy + 7):
            for x in range(cx - 6, cx + 7):
                d = math.hypot(x - cx, y - cy)
                if 3.2 <= d <= 6:
                    px[x, y] = (40, 120, 64) if (x + y) % 3 else (30, 96, 52)
        for dx, dy in ((-1, 5), (0, 5), (1, 5), (-2, 6), (2, 6), (0, 6)):
            px[cx + dx, cy + dy] = (210, 50, 60)
        for dx, dy in ((-4, -3), (3, -4), (5, 1), (-5, 2)):
            px[cx + dx, cy + dy] = (230, 60, 60)

    return img.resize((W * S, H * S), Image.NEAREST)


os.makedirs(OUT, exist_ok=True)
for name, natal in (("normal", False), ("natal", True)):
    path = os.path.join(OUT, f"{name}.png")
    draw(natal).save(path, optimize=True)
    print(name, os.path.getsize(path) // 1024, "KB")
