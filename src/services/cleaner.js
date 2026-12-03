// Limpa o canal da Scarlett depois de um tempo sem conversa (AI_CLEAN_MINUTES, padrão 30).
// Os arquivos e notas já estão guardados no disco/banco; só as mensagens somem.
// Mensagens fixadas ficam.
const Guild = require("../database/models/Guild");

const minutes = () => Math.max(1, Number(process.env.AI_CLEAN_MINUTES) || 30);
const DAY14 = 14 * 24 * 60 * 60 * 1000 - 60000;

async function clean(channel) {
    let total = 0;
    for (;;) {
        const batch = await channel.messages.fetch({ limit: 100 });
        const targets = batch.filter((m) => !m.pinned);
        if (!targets.size) break;
        const recent = targets.filter((m) => Date.now() - m.createdTimestamp < DAY14);
        const old = targets.filter((m) => Date.now() - m.createdTimestamp >= DAY14);
        if (recent.size > 1) total += (await channel.bulkDelete(recent, true)).size;
        else if (recent.size === 1) { await recent.first().delete(); total++; }
        for (const m of old.values()) { await m.delete().catch(() => {}); total++; }
        if (batch.size < 100) break;
    }
    return total;
}

async function tick(client) {
    const ms = minutes() * 60000;
    for (const cfg of await Guild.find({ "channels.ai": { $ne: null } }, { "channels.ai": 1 }).lean()) {
        const channel = client.channels.cache.get(cfg.channels.ai);
        if (!channel) continue;
        const last = (await channel.messages.fetch({ limit: 10 })).filter((m) => !m.pinned).first();
        if (!last || Date.now() - last.createdTimestamp < ms) continue;
        const n = await clean(channel);
        if (n) console.log(`Canal da Scarlett limpo: ${n} mensagem(ns)`);
    }
}

module.exports = {
    clean,
    start(client) {
        const run = () => tick(client).catch((e) => console.warn("Limpeza:", e.message));
        run();
        setInterval(run, 60000);
    },
};
