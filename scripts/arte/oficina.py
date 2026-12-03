"""A oficina do Spaxh em pixel art (assets/oficina/oficina.gif): mesa, monitor com código
rolando, abajur, plantinha, estante e o Biscoito dormindo em cima do teclado."""
import math
import os
import random
from PIL import Image

W, H, S, FRAMES = 200, 90, 4, 16
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "oficina")
rng = random.Random(21)
CODE = [[(rng.randint(0, 3), rng.randint(3, 16), rng.choice([(130, 200, 255), (255, 170, 210), (170, 240, 160), (255, 220, 130), (210, 210, 230)])) for _ in range(rng.randint(1, 3))] for _ in range(40)]


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * max(0, min(1, t))) for i in range(3))


def frame(t):
    img = Image.new("RGB", (W, H))
    px = img.load()
    put = lambda x, y, c: (0 <= x < W and 0 <= y < H) and px.__setitem__((int(x), int(y)), c)
    def rect(x0, y0, x1, y1, c):
        for y in range(y0, y1):
            for x in range(x0, x1):
                put(x, y, c)
    for y in range(H):
        for x in range(W):
            px[x, y] = (60, 52, 74) if (x // 6) % 2 else (66, 57, 80)
    # janela noturna
    rect(8, 8, 44, 40, (120, 80, 50))
    rect(10, 10, 42, 38, (24, 30, 70))
    for i in range(10):
        sx, sy = 11 + (i * 7) % 30, 11 + (i * 11) % 26
        if (i + t) % 5:
            put(sx, sy, (230, 230, 255))
    rect(25, 10, 27, 38, (120, 80, 50)); rect(10, 23, 42, 25, (120, 80, 50))
    # estante com livros
    rect(156, 8, 194, 50, (100, 64, 40))
    for sh in (8, 22, 36):
        rect(156, sh + 12, 194, sh + 14, (80, 50, 30))
        x = 158
        k = 0
        while x < 191:
            w = 2 + (k * 7 + sh) % 3
            hgt = 8 + (k * 5 + sh) % 4
            rect(x, sh + 12 - hgt, x + w, sh + 12, [(200, 80, 90), (90, 140, 200), (230, 190, 90), (120, 180, 120), (180, 120, 200)][(k + sh) % 5])
            x += w + 1
            k += 1
    # mesa
    rect(30, 62, 170, 66, (130, 86, 50))
    rect(34, 66, 38, 90, (100, 64, 38)); rect(162, 66, 166, 90, (100, 64, 38))
    # monitor
    rect(70, 22, 130, 58, (40, 40, 48))
    rect(73, 25, 127, 55, (18, 20, 32))
    off = t
    for row in range(7):
        line = CODE[(row + off) % len(CODE)]
        x = 76 + ((row + off) % 4) * 3
        for indent, ln, c in line:
            rect(x + indent * 2, 27 + row * 4, x + indent * 2 + ln, 28 + row * 4, c)
            x += indent * 2 + ln + 2
    if t % 2 == 0:
        rect(76, 27 + 6 * 4, 78, 29 + 6 * 4, (255, 255, 255))  # cursor piscando
    rect(96, 58, 104, 62, (40, 40, 48))
    for y in range(22, 62):  # brilho da tela
        for x in range(60, 140):
            d = math.hypot((x - 100) / 50, (y - 40) / 30)
            if d < 1 and not (73 <= x < 127 and 25 <= y < 55):
                px[x, y] = mix(px[x, y], (120, 160, 255), 0.12 * (1 - d))
    # teclado e o Biscoito dormindo nele
    rect(82, 59, 118, 62, (70, 70, 80))
    cat, dark = (240, 160, 80), (200, 120, 60)
    for y in range(52, 61):
        for x in range(86, 110):
            if ((x - 98) / 12) ** 2 + ((y - 57) / 4.5) ** 2 <= 1:
                put(x, y, cat)
    for y in range(50, 58):
        for x in range(82, 92):
            if ((x - 87) / 5) ** 2 + ((y - 54) / 4) ** 2 <= 1:
                put(x, y, cat)
    put(83, 50, cat); put(84, 49, cat); put(90, 50, cat); put(89, 49, cat)
    put(85, 54, (60, 40, 30)); put(88, 54, (60, 40, 30))
    sway = int(2 * math.sin(t / FRAMES * 2 * math.pi))
    for k in range(8):
        put(110 + k, 59 - (k * sway) // 5, dark)
    ph = t % 8
    for dx, dy in ((0, 0), (1, 0), (2, 0), (1, 1), (0, 2), (1, 2), (2, 2)):
        put(80 - ph // 2 + dx, 46 - ph + dy, mix((60, 52, 74), (230, 230, 255), 0.9 - ph * 0.1))
    # abajur
    rect(46, 60, 54, 62, (60, 44, 30)); rect(49, 44, 51, 60, (60, 44, 30))
    for y in range(36, 44):
        w = 2 + (y - 36) // 2
        rect(50 - w, y, 51 + w, y + 1, (240, 200, 140))
    for y in range(30, 90):
        for x in range(20, 90):
            d = math.hypot((x - 50) / 38, (y - 50) / 34)
            if d < 1:
                px[x, y] = mix(px[x, y], (255, 200, 120), 0.22 * (1 - d))
    # caneca e plantinha
    rect(134, 55, 140, 62, (230, 120, 140)); put(140, 57, (230, 120, 140)); put(141, 58, (230, 120, 140))
    for k in range(3):
        y = 52 - ((t + k * 5) % 12) // 2
        put(137 + int(math.sin((t + k) / 2)), y, mix(px[137, 52], (255, 255, 255), 0.5))
    rect(146, 55, 154, 62, (170, 96, 60))
    for k in range(14):
        a = (k / 14) * math.pi - math.pi
        put(150 + int(math.cos(a) * (3 + k % 3)), 54 + int(math.sin(a) * (4 + k % 2)), (70, 150, 80))
    return img


os.makedirs(OUT, exist_ok=True)
frames = [frame(t) for t in range(FRAMES)]
big = Image.new("RGB", (W, H * FRAMES))
for k, f in enumerate(frames):
    big.paste(f, (0, H * k))
pal = big.quantize(colors=160, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
out = [f.quantize(palette=pal, dither=Image.Dither.NONE).resize((W * S, H * S), Image.NEAREST) for f in frames]
path = os.path.join(OUT, "oficina.gif")
out[0].save(path, save_all=True, append_images=out[1:], duration=180, loop=0, disposal=1, optimize=True)
print("oficina.gif", os.path.getsize(path) // 1024, "KB")
