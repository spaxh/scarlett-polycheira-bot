// 📢 Vitrine da oficina: projetos públicos do GitHub com estatísticas, o que está sendo mexido
// agora e os mais recentes. E 📜 a linha do tempo, refeita sozinha quando aparece projeto novo.
const path = require("path");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const Guild = require("../database/models/Guild");
const github = require("../services/github");
const panel = require("./util");

const ART = path.join(__dirname, "..", "..", "assets", "oficina", "oficina.gif");
let cache = { at: 0, repos: [] };

async function repos(client) {
    if (Date.now() - cache.at > 30 * 60 * 1000) cache = { at: Date.now(), repos: await github.listRepos(client) };
    return cache.repos;
}

const ts = (d) => `<t:${Math.floor(new Date(d).getTime() / 1000)}:R>`;

async function payload(client) {
    const list = await repos(client);
    const byPush = [...list].sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
    const stars = list.reduce((a, r) => a + r.stargazers_count, 0);
    const langs = Object.entries(list.reduce((m, r) => (r.language ? { ...m, [r.language]: (m[r.language] || 0) + 1 } : m), {}))
        .sort((a, b) => b[1] - a[1]).slice(0, 4).map(([l]) => l);
    const now = byPush[0];
    const user = client.config.github.user;
    return {
        embeds: [client.embed({
            title: "🛠️ A oficina do Spaxh",
            url: `https://github.com/${user}`,
            desc: [
                "Aqui ficam os projetos que o Spaxh está construindo 💗 O Biscoito ajuda… dormindo em cima do teclado 🐈",
                "Quando sair projeto novo ou versão nova, eu aviso aqui embaixo ✨",
                "",
                `📦 **${list.length}** projetos públicos · ⭐ **${stars}** estrelas${langs.length ? ` · 💻 ${langs.join(", ")}` : ""}`,
                now && `🔨 Mexendo agora: **[${now.name}](${now.html_url})** (${ts(now.pushed_at)})`,
                "",
                "**Mais recentes**",
                ...byPush.slice(0, 5).map((r) => `• [${r.name}](${r.html_url})${r.language ? ` · ${r.language}` : ""}${r.stargazers_count ? ` · ⭐ ${r.stargazers_count}` : ""}\n  ${(r.description || "—").slice(0, 90)}`),
            ].filter((x) => x !== null && x !== undefined && x !== false).join("\n"),
            image: "attachment://oficina.gif",
            color: client.config.colors.warm,
            footer: "Home 🏡 oficina · atualiza sozinha",
        })],
        files: [new AttachmentBuilder(ART, { name: "oficina.gif" })],
        attachments: [], // ao editar, troca o arquivo em vez de acumular
        components: [new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("projetos:todos").setLabel("Todos os projetos").setEmoji("📂").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId("entrada:novidades").setLabel("Me avisar").setEmoji("🔔").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setLabel("GitHub").setURL(`https://github.com/${user}`).setStyle(ButtonStyle.Link),
        )],
    };
}

async function todos(client, i) {
    const list = [...(await repos(client))].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    await i.reply({ embeds: [client.embed({
        title: `📂 Todos os projetos (${list.length})`,
        desc: list.map((r) => `**[${r.name}](${r.html_url})**${r.language ? ` · ${r.language}` : ""}${r.stargazers_count ? ` · ⭐ ${r.stargazers_count}` : ""} · criado ${ts(r.created_at)}\n${(r.description || "—").slice(0, 120)}`).join("\n\n").slice(0, 4000),
    })], flags: MessageFlags.Ephemeral });
}

// ---------- linha do tempo ----------
async function syncTimeline(client, guildId, { force = false } = {}) {
    const cfg = await Guild.findById(guildId);
    const channel = cfg?.house?.get("timeline") && client.channels.cache.get(cfg.house.get("timeline"));
    if (!channel) return false;
    const list = [...(await repos(client))].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const sig = list.map((r) => `${r.id}:${(r.description || "").length}`).join(",");
    if (!force && cfg.panels.get("timelineSig") === sig) return false;

    const old = await channel.messages.fetch({ limit: 50 });
    for (const m of old.filter((m) => m.author.id === client.user.id).values()) await m.delete().catch(() => {});

    const years = new Map();
    for (const r of list) {
        const y = r.created_at.slice(0, 4);
        if (!years.has(y)) years.set(y, []);
        years.get(y).push(r);
    }
    const first = list[0];
    const header = new EmbedBuilder().setColor(client.config.colors.wood).setTitle("📜 Linha do tempo")
        .setDescription([
            "Tudo o que foi construído nesta casa, do primeiro tijolinho até hoje 🕯️",
            first && `O primeiro projeto público foi **[${first.name}](${first.html_url})**, em ${new Date(first.created_at).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}.`,
            `São **${list.length}** projetos em **${years.size}** ano(s). Essa página se atualiza sozinha 💗`,
        ].filter(Boolean).join("\n"));
    const embeds = [header, ...[...years].map(([y, rs]) => new EmbedBuilder().setColor(client.config.colors.warm).setTitle(`🕯️ ${y}`)
        .setDescription(rs.map((r) => `**[${r.name}](${r.html_url})** — ${new Date(r.created_at).toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}${r.language ? ` · ${r.language}` : ""}\n${(r.description || "—").slice(0, 140)}`).join("\n\n").slice(0, 4000)))];
    for (let k = 0; k < embeds.length; k += 10) await channel.send({ embeds: embeds.slice(k, k + 10) });
    cfg.panels.set("timelineSig", sig);
    await cfg.save();
    console.log("📜 Linha do tempo refeita");
    return true;
}

async function refreshAll(client) {
    for (const g of client.guilds.cache.values()) {
        const found = await panel.get(client, g.id, "projetos");
        if (found) await found.message.edit(await payload(client)).catch((e) => console.warn("Vitrine:", e.message));
        await syncTimeline(client, g.id).catch((e) => console.warn("Linha do tempo:", e.message));
    }
}

module.exports = {
    payload,
    syncTimeline,
    publish: async (client, guildId, channel) => panel.upsert(client, guildId, "projetos", channel, await payload(client)),
    register(client) { client.onComponent("projetos:todos", todos); },
    start(client) {
        setTimeout(() => refreshAll(client), 30000);
        setInterval(() => { cache.at = 0; refreshAll(client); }, 3 * 60 * 60 * 1000);
    },
};
