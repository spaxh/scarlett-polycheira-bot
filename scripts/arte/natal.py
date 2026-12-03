"""Gera os GIFs da sala de Natal em pixel art (assets/natal/).
python3 scripts/arte/natal.py   -> escura.gif, estrela.gif, acesa.gif
"""
import math
import os
import random
from PIL import Image

W, H, S = 200, 120, 4  # resolução lógica e escala
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "natal")
TX, TTOP, TBOT = 100, 16, 80  # árvore: centro, topo, base

rng = random.Random(7)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def scale(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


# ---------- máscara da árvore (3 camadas) ----------
LAYERS = [(16, 40, 14), (30, 60, 22), (48, 80, 30)]  # (y0, y1, meia-largura na base)


def in_tree(x, y):
    for y0, y1, hw in LAYERS:
        if y0 <= y <= y1:
            w = hw * (y - y0) / (y1 - y0) + 1
            if abs(x - TX) <= w:
                return True
    return False


# lâmpadas: guirlandas diagonais, só dentro da árvore
BULBS = []
for k, y0 in enumerate(range(22, 82, 9)):
    for x in range(TX - 32, TX + 33, 5):
        y = int(y0 + (x - TX) * 0.28 + math.sin(x / 5) * 1.2)
        if in_tree(x, y) and in_tree(x + 1, y + 1):
            BULBS.append((x, y, len(BULBS)))
COLORS = [(255, 70, 70), (255, 214, 80), (90, 170, 255), (110, 235, 120), (255, 130, 210)]

SNOW = [(rng.uniform(15, 53), rng.uniform(17, 55), rng.uniform(0.6, 1.4)) for _ in range(26)]
PRESENTS = [(78, 82, 12, 8, (200, 60, 70), (250, 220, 120)), (92, 79, 10, 11, (70, 130, 200), (255, 255, 255)),
            (106, 81, 14, 9, (90, 170, 100), (230, 70, 70)), (119, 84, 8, 6, (240, 200, 90), (200, 60, 70))]


def star_pixels(cx, cy, r=7):
    pts = []
    for yy in range(-r - 1, r + 2):
        for xx in range(-r - 1, r + 2):
            ang = math.atan2(yy, xx)
            d = math.hypot(xx, yy)
            lim = r * (0.55 + 0.45 * abs(math.cos(2.5 * (ang + math.pi / 2))))
            if d <= lim:
                pts.append((cx + xx, cy + yy))
    return pts


def scene(t, light, bulbs_on, star_y=None, star_glow=0.0, flash=0.0):
    """t: frame; light: 0 (escuro) .. 1 (aceso); bulbs_on(i, x, y) -> cor ou None."""
    img = Image.new("RGB", (W, H))
    px = img.load()
    amb = 0.38 + 0.55 * light
    for y in range(H):
        for x in range(W):
            if y < 88:  # parede com listras
                base = (92, 52, 62) if (x // 6) % 2 else (100, 58, 68)
                if y > 84:
                    base = (70, 40, 34)  # rodapé
            else:  # piso de madeira
                plank = (y - 88) // 5
                base = (120, 78, 46) if (x + plank * 17) // 28 % 2 else (110, 70, 42)
                if (y - 88) % 5 == 0:
                    base = (86, 54, 32)
            px[x, y] = scale(base, amb)

    # tapete
    for y in range(92, 112):
        for x in range(56, 146):
            if ((x - 101) / 45) ** 2 + ((y - 102) / 9) ** 2 <= 1:
                c = (150, 40, 50) if ((x - 101) / 45) ** 2 + ((y - 102) / 9) ** 2 > 0.6 else (175, 60, 66)
                px[x, y] = scale(c, amb)

    # janela: céu, lua, neve
    for y in range(14, 58):
        for x in range(12, 56):
            if x < 14 or x > 53 or y < 16 or y > 55 or x in (33, 34) or y in (35, 36):
                px[x, y] = scale((120, 80, 50), amb)
            else:
                px[x, y] = mix((18, 24, 58), (40, 50, 96), (y - 16) / 40)
    for y in range(19, 28):
        for x in range(40, 50):
            if (x - 45) ** 2 + (y - 23) ** 2 <= 14 and not (x in (33, 34) or y in (35, 36)):
                px[x, y] = (236, 236, 210)
    for sx, sy, sp in SNOW:
        y = 17 + (sy - 17 + t * sp * 2) % 38
        x = sx + math.sin((t + sy) / 3) * 0.8
        xi, yi = int(x), int(y)
        if 14 <= xi <= 53 and 16 <= yi <= 55 and xi not in (33, 34) and yi not in (35, 36):
            px[xi, yi] = (240, 245, 255)
    for x in range(12, 56):  # neve no peitoril
        px[x, 58] = (230, 236, 245)
        px[x, 57] = scale((120, 80, 50), amb)

    # lareira
    for y in range(44, 88):
        for x in range(138, 188):
            brick = ((x + (y // 4 % 2) * 4) % 8 == 0) or y % 4 == 0
            c = (120, 70, 60) if brick else (150, 88, 72)
            if y < 49:
                c = (110, 70, 44)  # cornija
            px[x, y] = scale(c, amb)
    for y in range(62, 88):
        for x in range(150, 176):
            px[x, y] = (24, 14, 12)
    for x in range(152, 174):  # fogo
        h = 10 + 6 * math.sin(x * 0.9 + t * 1.7) + 4 * math.sin(x * 0.37 - t * 2.3)
        for k in range(int(h)):
            y = 86 - k
            f = k / max(h, 1)
            px[x, y] = mix((255, 220, 90), (220, 60, 20), f) if f < 0.85 else (150, 30, 10)
    for x in range(152, 174, 3):
        px[x, 87] = (90, 50, 30)
    # brilho do fogo no chão
    for y in range(88, 100):
        for x in range(140, 186):
            d = math.hypot((x - 163) / 30, (y - 88) / 10)
            if d < 1:
                px[x, y] = mix(px[x, y], (255, 150, 70), 0.25 * (1 - d))
    # meias
    for i, mx in enumerate((146, 160, 174)):
        col = [(200, 50, 60), (70, 140, 90), (200, 50, 60)][i]
        for y in range(49, 59):
            for x in range(mx, mx + 5):
                px[x, y] = scale(col, max(amb, 0.6))
        for x in range(mx, mx + 8):
            px[x, 59] = px[x, 60] = scale(col, max(amb, 0.6))
        for x in range(mx, mx + 5):
            px[x, 49] = (240, 240, 240)

    # brilho quente em volta da árvore
    if light > 0:
        for y in range(0, 100):
            for x in range(40, 160):
                d = math.hypot((x - TX) / 55, (y - 48) / 48)
                if d < 1:
                    px[x, y] = mix(px[x, y], (255, 190, 110), 0.22 * light * (1 - d))

    # árvore
    for y in range(TTOP, TBOT + 1):
        for x in range(TX - 32, TX + 33):
            if in_tree(x, y):
                edge = not in_tree(x - 1, y) or not in_tree(x + 1, y)
                tex = (x * 7 + y * 3) % 11 == 0
                c = (28, 92, 52) if edge else ((52, 138, 72) if tex else (40, 118, 62))
                px[x, y] = scale(c, amb + 0.05)
    for y in range(81, 89):
        for x in range(TX - 4, TX + 4):
            px[x, y] = scale((96, 58, 34), amb)
    # festão dourado
    if light > 0.2:
        for k, y0 in enumerate(range(26, 80, 9)):
            for x in range(TX - 32, TX + 33):
                y = int(y0 + 3 - (x - TX) * 0.22)
                if in_tree(x, y):
                    px[x, y] = mix(px[x, y], (240, 200, 90), 0.7 * min(1, light))
    # presentes
    for x0, y0, w, h, c, r in PRESENTS:
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                cc = r if (x == x0 + w // 2 or y == y0 + h // 3) else c
                px[x, y] = scale(cc, amb + 0.1)
        px[x0 + w // 2 - 1, y0 - 1] = px[x0 + w // 2 + 1, y0 - 1] = scale(r, amb + 0.1)

    # lâmpadas
    for x, y, i in BULBS:
        col = bulbs_on(i, x, y)
        if col is None:
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
                px[x + dx, y + dy] = scale((100, 100, 108), amb)
            continue
        for dy in range(-3, 5):
            for dx in range(-3, 5):
                d = math.hypot(dx - 0.5, dy - 0.5)
                if d <= 3.6 and 0 <= x + dx < W and 0 <= y + dy < H:
                    px[x + dx, y + dy] = mix(px[x + dx, y + dy], col, 0.6 * (1 - d / 3.6))
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            px[x + dx, y + dy] = col
        px[x, y] = mix(col, (255, 255, 255), 0.55)

    # estrela
    if star_y is not None:
        if star_glow > 0:
            for y in range(int(star_y) - 18, int(star_y) + 19):
                for x in range(TX - 18, TX + 19):
                    d = math.hypot(x - TX, y - star_y) / 18
                    if d < 1 and 0 <= y < H:
                        px[x, y] = mix(px[x, y], (255, 236, 150), 0.55 * star_glow * (1 - d) ** 2)
        for x, y in star_pixels(TX, int(star_y)):
            if 0 <= y < H:
                px[x, y] = (255, 222, 90)
        for x, y in star_pixels(TX, int(star_y), 3):
            if 0 <= y < H:
                px[x, y] = (255, 250, 210)

    if flash > 0:
        for y in range(H):
            for x in range(W):
                px[x, y] = mix(px[x, y], (255, 245, 220), flash)
    return img


def lit_bulbs(t):
    def f(i, x, y):
        if (i * 5 + t) % 7 in (0, 3) and (i + t) % 2:
            return None  # pisca
        return COLORS[(i + t // 2) % len(COLORS)]
    return f


def save(name, frames, ms):
    big = Image.new("RGB", (W, H * len(frames)))
    for k, f in enumerate(frames):
        big.paste(f, (0, H * k))
    pal = big.quantize(colors=200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = [f.quantize(palette=pal, dither=Image.Dither.NONE).resize((W * S, H * S), Image.NEAREST) for f in frames]
    path = os.path.join(OUT, name)
    out[0].save(path, save_all=True, append_images=out[1:], duration=ms, loop=0, disposal=1, optimize=True)
    print(name, len(frames), "frames", os.path.getsize(path) // 1024, "KB")


os.makedirs(OUT, exist_ok=True)

# 1) sala escura: só neve e fogo
save("escura.gif", [scene(t, 0, lambda i, x, y: None) for t in range(12)], 160)

# 2) a estrela desce, brilha e as luzes acendem de cima para baixo
frames = []
for k in range(10):
    frames.append(scene(k, 0, lambda i, x, y: None, star_y=-8 + (12 + 8) * (1 - (1 - k / 9) ** 2), star_glow=0.4))
frames.append(scene(10, 0.2, lambda i, x, y: None, star_y=12, star_glow=1, flash=0.55))
frames.append(scene(11, 0.3, lambda i, x, y: None, star_y=12, star_glow=1, flash=0.25))
for k in range(10):
    lim = TTOP + (TBOT - TTOP + 4) * (k + 1) / 10
    on = lit_bulbs(12 + k)
    frames.append(scene(12 + k, 0.3 + 0.7 * (k + 1) / 10, lambda i, x, y, lim=lim, on=on: on(i, x, y) if y <= lim else None,
                        star_y=12, star_glow=0.8 + 0.2 * math.sin(k)))
save("estrela.gif", frames, 130)

# 3) sala acesa em loop
save("acesa.gif", [scene(t, 1, lit_bulbs(t), star_y=12, star_glow=0.75 + 0.25 * math.sin(t / 16 * 2 * math.pi)) for t in range(16)], 160)
