// A rotina da Scarlett: status que muda com a hora e a data, descrição do perfil e diário.
const { ActivityType } = require("discord.js");
const cal = require("../estacoes/calendario");
const persona = require("../persona");
const Guild = require("../database/models/Guild");
const Diario = require("../database/models/Diario");
const gemini = require("../ai/gemini");
const estado = require("./estado");

const DESCRICAO = [
    "Oi, eu sou a Scarlett Polycheira 💗 a anfitriã do Home, a casinha do Spaxh.",
    "",
    "🛋️ cuido da sala, que muda com a hora e com as datas especiais",
    "🎣 abro a pescaria no lago todo fim de tarde",
    "🎧 toco lofi no quintal pra quem chegar",
    "📔 escrevo um diário toda noite",
    "🏡 e guardo as memórias da casa com carinho",
].join("\n");

const SEASON_STATUS = {
    natal: ["enfeitando a árvore 🎄", "embrulhando presentes 🎁", "tomando chocolate quente ☕"],
    pascoa: ["escondendo ovos pela casa 🥚", "conversando com o coelhinho 🐰"],
    aniversario: ["preparando a festa do Spaxh 🎂", "enchendo balões 🎈", "escondendo o bolo 🤫"],
    junina: ["pulando a fogueira 🔥", "fazendo pamonha 🌽", "ensaiando a quadrilha 💃"],
    halloween: ["assustando o Biscoito 🎃", "acendendo as abóboras 🕯️"],
};

function pickStatus(client) {
    const n = cal.now();
    const season = process.env.SALA_FORCAR || cal.estacao(n);
    const guildId = client.config.guildId;
    if (n.h >= 1 && n.h < 7) return { text: "dormindo 💤 sonhando com peixinhos", status: "idle" };
    const options = [...persona.falas.status];
    if (SEASON_STATUS[season]) options.push(...SEASON_STATUS[season], ...SEASON_STATUS[season]);
    if (n.h >= 16 && n.h < 19) options.push("pescando no lago 🎣", "pescando no lago 🎣", "vendo o pôr do sol 🌇");
    if (n.h >= 6 && n.h < 10) options.push("passando o café da manhã ☕", "abrindo as janelas 🪟");
    if (n.h >= 21 || n.h < 1) options.push("escrevendo no diário 📔", "lendo com a lareira acesa 📖");
    if (guildId && require("../lofi").playing(guildId)) return { text: "tocando lofi no quintal 🎧", status: "online" };
    return { text: persona.pick(options), status: "online" };
}

async function syncDescription(client) {
    const app = await client.rest.get("/applications/@me");
    if (app.description !== DESCRICAO) {
        await client.rest.patch("/applications/@me", { body: { description: DESCRICAO } });
        console.log("Descrição do perfil atualizada");
    }
}

// ---------- diário ----------
const HORA_DIARIO = 21; // 21h, horário de Brasília

async function writeDiary(client, guildId, { force = false } = {}) {
    const n = cal.now();
    const id = `${guildId}:${n.key}`;
    if (!force && (await Diario.exists({ _id: id }))) return null;
    const cfg = await Guild.findById(guildId).lean();
    const channel = cfg?.channels?.diary && client.channels.cache.get(cfg.channels.diary);
    if (!channel) return null;

    const facts = await estado(client, guildId);
    const before = await Diario.find({ guildId }).sort({ createdAt: -1 }).limit(2).lean();
    let text;
    try {
        const out = await gemini.generate({
            system: [
                "Você é a Scarlett Polycheira, a anfitriã meiga e acolhedora do Home (a casinha do Spaxh no Discord).",
                "Escreva a página de hoje do seu diário, em primeira pessoa, em português do Brasil.",
                "De 3 a 6 frases curtas, com carinho e um toque de humor leve, e no máximo 3 emojis.",
                "Use só os fatos fornecidos (não invente gente nem acontecimentos). Se o dia foi calmo, fale da calma, do Biscoito (o gato da casa), da lareira, do céu.",
                "Não comente o que NÃO aconteceu (lago vazio, lofi desligado, ninguém chegou): fale só do que houve, e de resto do clima da casa.",
                "Não use títulos, listas nem a data; comece direto no texto. Nunca cite IDs.",
            ].join("\n"),
            contents: [{ role: "user", parts: [{ text: `Fatos de hoje:\n${JSON.stringify(facts, null, 2)}\n\nPáginas anteriores (para manter a continuidade, sem repetir):\n${before.map((d) => `- ${d.text}`).join("\n") || "(nenhuma)"}` }] }],
        });
        text = out.content.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("").trim();
    } catch (e) {
        console.warn("Diário (IA):", e.message);
    }
    if (!text) text = `Hoje foi um dia calmo na casa. ${facts.chegaram_nas_ultimas_24h.length ? `Recebi ${facts.chegaram_nas_ultimas_24h.join(", ")} 💗 ` : ""}O Biscoito dormiu quase o dia todo e eu deixei a lareira acesa pra quem chegar 🕯️`;

    const date = new Date().toLocaleDateString("pt-BR", { timeZone: cal.TZ, day: "numeric", month: "long", year: "numeric" });
    const msg = await channel.send({ embeds: [client.embed({ title: `📔 ${date}`, desc: text.slice(0, 3800), color: client.config.colors.wood, footer: "Diário da Scarlett 🕯️" })] });
    await Diario.updateOne({ _id: id }, { $set: { guildId, text, messageId: msg.id } }, { upsert: true });
    console.log("📔 Página do diário escrita");
    return text;
}

module.exports = {
    estado,
    writeDiary,
    start(client) {
        const status = () => {
            const s = pickStatus(client);
            client.user.setPresence({ activities: [{ name: "status", state: s.text, type: ActivityType.Custom }], status: s.status });
        };
        status();
        setInterval(status, 5 * 60 * 1000);

        syncDescription(client).catch((e) => console.warn("Descrição:", e.message));

        const diary = async () => {
            const n = cal.now();
            if (n.h < HORA_DIARIO) return;
            for (const g of client.guilds.cache.values()) await writeDiary(client, g.id).catch((e) => console.warn("Diário:", e.message));
        };
        setInterval(diary, 10 * 60 * 1000);
        diary();
    },
};
