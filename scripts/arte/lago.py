"""O lago do quintal em pixel art (assets/lago/lago-<periodo>.gif e avatar.png)."""
import math
import os
import random
from PIL import Image

W, H, S, FRAMES = 200, 120, 4, 12
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "lago")
SKY = {"dia": ((110, 176, 236), (196, 228, 250)), "tarde": ((120, 80, 150), (252, 160, 96)), "noite": ((10, 14, 40), (36, 44, 92))}
WATER = {"dia": ((70, 140, 190), (40, 100, 150)), "tarde": ((170, 110, 120), (70, 60, 110)), "noite": ((20, 30, 70), (10, 16, 40))}
AMB = {"dia": 1.0, "tarde": 0.85, "noite": 0.5}
HORIZON = 52
rng = random.Random(9)
TREES = [(x, rng.randint(14, 26)) for x in range(-4, W + 8, 9)]
STARS = [(rng.randint(0, W - 1), rng.randint(0, 40)) for _ in range(40)]
FLIES = [(rng.uniform(10, 190), rng.uniform(40, 100), rng.uniform(0, 6)) for _ in range(12)]


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sc(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


def frame(t, period):
    img = Image.new("RGB", (W, H))
    px = img.load()
    amb = AMB[period]
    top, bot = SKY[period]
    for y in range(HORIZON):
        for x in range(W):
            px[x, y] = mix(top, bot, y / HORIZON)
    if period == "noite":
        for i, (x, y) in enumerate(STARS):
            if (i + t) % 6:
                px[x, y] = (235, 235, 255)
        for y in range(8, 20):
            for x in range(150, 164):
                if (x - 157) ** 2 + (y - 14) ** 2 <= 30:
                    px[x, y] = (236, 236, 210)
    else:
        cx, cy, col = (150, 16, (255, 236, 140)) if period == "dia" else (120, 46, (255, 170, 80))
        for y in range(cy - 8, cy + 9):
            for x in range(cx - 8, cx + 9):
                if (x - cx) ** 2 + (y - cy) ** 2 <= 40 and 0 <= y < HORIZON:
                    px[x, y] = col
    # árvores no horizonte
    for tx, th in TREES:
        col = sc((40, 96, 56), amb) if period != "noite" else (14, 30, 26)
        for y in range(HORIZON - th, HORIZON):
            w = (y - (HORIZON - th)) * 0.45 + 1
            for x in range(int(tx - w), int(tx + w) + 1):
                if 0 <= x < W:
                    px[x, y] = col
    # água com reflexos e ondinhas
    wt, wb = WATER[period]
    for y in range(HORIZON, H):
        for x in range(W):
            c = mix(wt, wb, (y - HORIZON) / (H - HORIZON))
            if (x * 3 + y * 7 + t * 5) % 23 == 0 and (y + t) % 3 == 0:
                c = mix(c, (255, 255, 255), 0.35)
            px[x, y] = c
    if period != "noite":  # reflexo do sol
        cx = 150 if period == "dia" else 120
        for y in range(HORIZON, H, 2):
            w = 6 - (y - HORIZON) // 14 + (1 if (y + t) % 4 == 0 else 0)
            for x in range(cx - w, cx + w):
                if 0 <= x < W:
                    px[x, y] = mix(px[x, y], (255, 220, 140), 0.55)
    else:  # reflexo da lua
        for y in range(HORIZON, H, 2):
            w = 4 + (1 if (y + t) % 4 == 0 else 0)
            for x in range(157 - w, 157 + w):
                px[x, y] = mix(px[x, y], (230, 230, 200), 0.35)
    # vitórias-régias
    for lx, ly in ((60, 98), (88, 108), (170, 94)):
        for y in range(ly - 2, ly + 3):
            for x in range(lx - 4, lx + 5):
                if ((x - lx) / 4) ** 2 + ((y - ly) / 2) ** 2 <= 1 and not (x == lx and y < ly):
                    px[x, y] = sc((70, 150, 80), amb + 0.1)
        if lx == 88:
            px[lx, ly - 1] = (255, 170, 200)
    # píer
    for y in range(78, H):
        for x in range(0, 46 - (y - 78) // 3):
            px[x, y] = sc((150, 100, 60) if (x // 7) % 2 else (136, 90, 54), amb)
            if x % 7 == 0:
                px[x, y] = sc((100, 64, 38), amb)
    for x in range(0, 44):
        px[x, 78] = sc((110, 70, 40), amb)
    for x in (8, 30):
        for y in range(H - 6, H):
            px[x, y] = sc((90, 56, 32), amb)
    # Biscoito sentado no píer (laranja), de costas
    cat = sc((240, 160, 80), max(amb, 0.7))
    dark = sc((200, 120, 60), max(amb, 0.7))
    for y in range(66, 78):
        for x in range(28, 38):
            if ((x - 33) / 5) ** 2 + ((y - 73) / 5.5) ** 2 <= 1:
                px[x, y] = cat
    for y in range(61, 68):
        for x in range(29, 37):
            if ((x - 33) / 4) ** 2 + ((y - 64.5) / 3.5) ** 2 <= 1:
                px[x, y] = cat
    for x, y in ((29, 60), (30, 59), (36, 60), (35, 59)):
        px[x, y] = cat
    sway = int(2 * math.sin(t / FRAMES * 2 * math.pi))
    for k in range(7):
        px[38 + k // 2, 77 - k // 3 + (sway if k > 3 else 0)] = dark
    if period == "tarde":  # varinha e boia
        for k in range(30):
            x, y = 37 + k, 66 - int(k * 0.9)
            px[x, y] = (90, 60, 30)
        bob = 1 if t % 4 < 2 else 0
        for y in range(40, 88 + bob):
            px[67 + (y - 40) // 12, y] = (220, 220, 220) if y % 2 else (200, 200, 200)
        bx = 71
        px[bx, 88 + bob] = (230, 50, 50)
        px[bx + 1, 88 + bob] = (230, 50, 50)
        px[bx, 89 + bob] = (250, 250, 250)
        px[bx + 1, 89 + bob] = (250, 250, 250)
        r = (t % 6) + 2
        for a in range(0, 360, 30):
            x = int(bx + r * math.cos(math.radians(a)))
            y = int(90 + r * 0.4 * math.sin(math.radians(a)))
            if 0 <= x < W and HORIZON < y < H:
                px[x, y] = mix(px[x, y], (255, 255, 255), 0.4)
    if period == "dia":  # patinho
        dx = 110 + int(12 * math.sin(t / FRAMES * 2 * math.pi))
        for y in range(70, 75):
            for x in range(dx - 3, dx + 4):
                if ((x - dx) / 3.5) ** 2 + ((y - 73) / 2) ** 2 <= 1:
                    px[x, y] = (250, 250, 250)
        for x, y in ((dx + 3, 69), (dx + 4, 69), (dx + 3, 68), (dx + 4, 68)):
            px[x, y] = (250, 250, 250)
        px[dx + 5, 69] = (255, 170, 40)
    if period == "noite":  # vagalumes
        for fx, fy, ph in FLIES:
            if (t + ph) % 6 < 4:
                x = int(fx + 3 * math.sin((t + ph) / 2))
                y = int(fy + 2 * math.cos((t + ph) / 3))
                if 0 <= x < W and 0 <= y < H:
                    px[x, y] = (230, 255, 140)
    return img


def save(path, frames, ms):
    big = Image.new("RGB", (W, H * len(frames)))
    for k, f in enumerate(frames):
        big.paste(f, (0, H * k))
    pal = big.quantize(colors=200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = [f.quantize(palette=pal, dither=Image.Dither.NONE).resize((W * S, H * S), Image.NEAREST) for f in frames]
    out[0].save(path, save_all=True, append_images=out[1:], duration=ms, loop=0, disposal=1, optimize=True)
    return os.path.getsize(path) // 1024


os.makedirs(OUT, exist_ok=True)
for p in ("dia", "tarde", "noite"):
    print(f"lago-{p}.gif", save(os.path.join(OUT, f"lago-{p}.gif"), [frame(t, p) for t in range(FRAMES)], 170), "KB")
frame(0, "tarde").crop((10, 40, 90, 120)).resize((256, 256), Image.NEAREST).save(os.path.join(OUT, "avatar.png"))
