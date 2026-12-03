// Configuração estática. O que muda por servidor (canais, cargos) fica no banco (models/Guild).
const ids = (v) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);

module.exports = {
    id: process.env.DISCORD_ID,
    guildId: process.env.GUILD_ID || null,
    owners: ids(process.env.OWNER_IDS),
    // comandos de barra desligados por padrão: tudo acontece conversando no canal dela
    slashCommands: process.env.SLASH_COMMANDS === "true",
    github: {
        user: process.env.GITHUB_USER || "spaxh",
        token: process.env.GITHUB_TOKEN || null,
        intervalMin: Math.max(5, Number(process.env.GITHUB_INTERVAL) || 10),
    },
    // Paleta "casa": tons quentes de madeira, vela e rosa-chá
    colors: {
        normal: 0xe8a0a8, // rosa-chá
        success: 0x9ccc9c, // sálvia
        error: 0xd9776f, // terracota
        warm: 0xf2c38b, // luz de vela
        wood: 0x8b5e3c,
    },
    emojis: {
        heart: "💗",
        home: "🏡",
        sparkles: "✨",
        tea: "🍵",
        error: "🥺",
        success: "🌷",
    },
};
