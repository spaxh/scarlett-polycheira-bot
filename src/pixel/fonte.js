// Fonte pixel da casa (assets/fonte/pixel.json, gerada por scripts/arte/fonte.py).
// Desenha texto em pixels "lógicos" de `scale` px reais. O que a fonte não conhece (emoji,
// outros alfabetos) é desenhado com a fonte do sistema bem pequena e depois "endurecido"
// pixel a pixel, para continuar com cara de pixel art.
const path = require("path");
const { createCanvas, GlobalFonts } = require("@napi-rs/canvas");

const FONT = require(path.join(__dirname, "..", "..", "assets", "fonte", "pixel.json"));
const GAP = 1;
const FALLBACK_FONTS = [
    ["/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf", "Pixel Fallback"],
    ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "Pixel Fallback"],
    ["/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", "Pixel Emoji"],
];
for (const [file, name] of FALLBACK_FONTS) {
    try { if (!GlobalFonts.has(name)) GlobalFonts.registerFromPath(file, name); } catch { /* fonte ausente */ }
}

const cache = new Map();
// glifo "endurecido" de um caractere desconhecido: { w, top, px: [[x, y, rgb|null]] }
function fallback(ch) {
    if (cache.has(ch)) return cache.get(ch);
    const size = 9;
    const c = createCanvas(size * 2, size + 4);
    const ctx = c.getContext("2d");
    ctx.font = `${size}px "Pixel Fallback", "Pixel Emoji", sans-serif`;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(ch, 0, 8);
    const w = Math.min(c.width, Math.max(1, Math.ceil(ctx.measureText(ch).width)));
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    const px = [];
    for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < w; x++) {
            const i = (y * c.width + x) * 4;
            if (data[i + 3] < 110) continue;
            const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
            const white = r > 220 && g > 220 && b > 220;
            px.push([x, y - 2, white ? null : `rgb(${r},${g},${b})`]);
        }
    }
    const glyph = { w, top: 0, px };
    cache.set(ch, glyph);
    return glyph;
}

function glyph(ch) {
    const g = FONT[ch];
    if (!g) return fallback(ch);
    if (!g.px) {
        g.px = [];
        g.rows.forEach((row, y) => [...row].forEach((c, x) => c === "#" && g.px.push([x, y + g.top, null])));
    }
    return g;
}

/** Largura em pixels reais. */
function measure(text, scale = 1) {
    let w = 0;
    for (const ch of text) w += glyph(ch).w + GAP;
    return Math.max(0, w - GAP) * scale;
}

/** Escreve `text` com o topo da maiúscula em (x, y) — coordenadas reais. */
function draw(ctx, text, x, y, { scale = 1, color = "#fff", shadow = null } = {}) {
    const layers = shadow ? [[shadow, scale], [color, 0]] : [[color, 0]];
    for (const [col, off] of layers) {
        let cx = x;
        for (const ch of text) {
            const g = glyph(ch);
            for (const [gx, gy, own] of g.px) {
                ctx.fillStyle = off ? col : own || col;
                ctx.fillRect(cx + gx * scale + off, y + gy * scale + off, scale, scale);
            }
            cx += (g.w + GAP) * scale;
        }
    }
    return measure(text, scale);
}

/** Corta com "…" até caber em `max` px. */
function fit(text, max, scale = 1) {
    if (measure(text, scale) <= max) return text;
    let t = [...text];
    while (t.length > 1 && measure(`${t.join("")}…`, scale) > max) t.pop();
    return `${t.join("").trimEnd()}…`;
}

module.exports = { measure, draw, fit, FONT };
