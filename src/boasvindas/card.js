// Cartão de boas-vindas: fundo em pixel art (assets/boasvindas) + avatar "pixelizado" no quadro
// dourado + nome e número do morador na fonte pixel da casa (src/pixel/fonte.js).
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const ART = path.join(__dirname, "..", "..", "assets", "boasvindas");
const S = 4; // escala do pixel art
const AVATAR = { x: 65 * S, y: 13 * S, px: 38 }; // miolo do quadro (pixels lógicos)
const TEXT = { x: 113 * S, right: 178 * S };

const pixel = require("../pixel/fonte");

const bg = {};
const background = async (natal) => (bg[natal] ??= await loadImage(path.join(ART, natal ? "natal.png" : "normal.png")));

async function build({ name, avatarURL, number, natal = false }) {
    const base = await background(natal);
    const canvas = createCanvas(base.width, base.height);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(base, 0, 0);

    // avatar em pixel art: reduz para 38x38 e amplia sem suavizar
    try {
        const avatar = await loadImage(Buffer.from(await (await fetch(avatarURL)).arrayBuffer()));
        const small = createCanvas(AVATAR.px, AVATAR.px);
        small.getContext("2d").drawImage(avatar, 0, 0, AVATAR.px, AVATAR.px);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(small, AVATAR.x, AVATAR.y, AVATAR.px * S, AVATAR.px * S);
    } catch { /* sem avatar: o quadro fica escurinho */ }

    // textos na fonte pixel da casa (coordenadas em pixels lógicos x S)
    const ink = "rgb(40,18,22)";
    const width = TEXT.right - TEXT.x;
    const line = (text, y, color, scale = S) => pixel.draw(ctx, text, TEXT.x, y * S, { scale, color, shadow: ink });
    line(natal ? "Feliz Natal e" : "Que alegria,", 12, "#f6d9b8");
    line("bem-vindo(a)!", 21, "#f6d9b8");
    const big = pixel.measure(name, S * 2) <= width;
    if (big) line(name, 32, "#ffe9a8", S * 2);
    else line(pixel.fit(name, width, S), 36, "#ffe9a8");
    const numero = [`morador nº ${number} ♥`, `morador nº ${number}`, `nº ${number}`].find((t) => pixel.measure(t, S) <= width) ?? `nº ${number}`;
    line(numero, 52, "#f2b8c0");

    return canvas.encode("png");
}

module.exports = { build };
