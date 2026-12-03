// 🎨 O visual da Scarlett: avatar, banner (GIF animado) e ícone do app em pixel art, trocados
// conforme a data (assets/scarlett, gerados por scripts/arte/scarlett.py).
const fs = require("fs");
const path = require("path");

const ART = path.join(__dirname, "..", "..", "assets", "scarlett");
let backoff = 0; // o Discord limita trocas de avatar: se reclamar, espera um pouco

const dataURI = (file, type) => `data:${type};base64,${fs.readFileSync(file).toString("base64")}`;

/** Veste a Scarlett para `season`. Retorna true se tudo foi aplicado. */
async function vestir(client, season) {
    if (Date.now() < backoff) return false;
    const avatar = path.join(ART, `${season}.png`);
    const banner = path.join(ART, `banner-${season}.gif`);
    if (!fs.existsSync(avatar)) return false;
    try {
        await client.user.edit({ avatar, banner: fs.existsSync(banner) ? banner : undefined });
        await client.rest.patch("/applications/@me", { body: { icon: dataURI(avatar, "image/png") } })
            .catch((e) => console.warn("Visual (ícone do app):", e.message));
        console.log(`Visual: Scarlett vestida para ${season}`);
        return true;
    } catch (e) {
        backoff = Date.now() + 30 * 60 * 1000;
        console.warn("Visual:", e.message);
        return false;
    }
}

module.exports = { vestir, ART };
