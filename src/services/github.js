// Anuncia no canal de projetos o que acontece no GitHub do GITHUB_USER:
// repositório novo (ou que virou público) e release nova.
// Usa o feed público de atividades: 1 consulta por ciclo, com ETag (304 não gasta o limite),
// então funciona sem token. Na primeira execução só memoriza (não despeja o histórico).
const Guild = require("../database/models/Guild");
const Seen = require("../database/models/GithubSeen");

const API = "https://api.github.com";
let etag = null;

async function gh(client, url, extra = {}) {
    const headers = { Accept: "application/vnd.github+json", "User-Agent": "scarlett-home-bot", ...extra };
    if (client.config.github.token) headers.Authorization = `Bearer ${client.config.github.token}`;
    const res = await fetch(url.startsWith("http") ? url : API + url, { headers });
    if (res.status === 304) return { notModified: true };
    if (!res.ok) throw new Error(`GitHub ${res.status} em ${url}`);
    return { data: await res.json(), etag: res.headers.get("etag") };
}

async function listRepos(client) {
    const { data } = await gh(client, `/users/${client.config.github.user}/repos?per_page=100&sort=pushed`);
    return data.filter((r) => !r.fork && !r.private);
}

async function channelFor(client) {
    const cfg = client.config.guildId && (await Guild.findById(client.config.guildId).lean());
    const channel = cfg?.channels?.projects && client.channels.cache.get(cfg.channels.projects);
    return channel ? { channel, ping: cfg.roles?.projectsPing || null } : null;
}

async function announce(client, embed) {
    const target = await channelFor(client);
    if (!target) return false;
    const msg = await target.channel.send({
        content: target.ping ? `<@&${target.ping}>` : undefined,
        embeds: [embed],
        allowedMentions: { roles: target.ping ? [target.ping] : [] },
    });
    if (target.channel.type === 5) await msg.crosspost().catch(() => {});
    return true;
}

// Transforma um evento do feed num embed (ou null se não for anunciável)
async function toEmbed(client, ev) {
    const { colors } = client.config;
    const repoUrl = `https://github.com/${ev.repo.name}`;
    const repoName = ev.repo.name.split("/")[1];

    const isNewRepo = (ev.type === "CreateEvent" && ev.payload.ref_type === "repository") || ev.type === "PublicEvent";
    if (isNewRepo) {
        const repo = (await gh(client, `/repos/${ev.repo.name}`).catch(() => null))?.data;
        if (repo && (repo.private || repo.fork)) return null;
        return client.embed({
            title: `✨ Projeto novo: ${repoName}`,
            url: repoUrl,
            desc: `${repo?.description || "Um cantinho novo da casa acabou de ser construído 🛠️"}\n\nVem dar uma olhadinha? 💗`,
            fields: [
                repo?.language && { name: "Linguagem", value: repo.language, inline: true },
                { name: "Link", value: `[GitHub](${repoUrl})`, inline: true },
            ].filter(Boolean),
            thumb: ev.actor.avatar_url,
            color: colors.warm,
            timestamp: true,
        });
    }

    if (ev.type === "ReleaseEvent" && ev.payload.action === "published") {
        const rel = ev.payload.release;
        if (rel.draft) return null;
        const notes = (rel.body || "").trim();
        return client.embed({
            title: `🎁 ${repoName} ${rel.tag_name}${rel.prerelease ? " (prévia)" : ""}`,
            url: rel.html_url,
            desc: (notes ? notes.slice(0, 1500) + (notes.length > 1500 ? "…" : "") : "Saiu versão nova!") + "\n\n💗",
            color: colors.normal,
            timestamp: true,
        });
    }
    return null;
}

async function check(client) {
    const res = await gh(client, `/users/${client.config.github.user}/events/public?per_page=100`, etag ? { "If-None-Match": etag } : {});
    if (res.notModified) return 0;
    etag = res.etag;

    const firstRun = (await Seen.estimatedDocumentCount()) === 0;
    let sent = 0;
    for (const ev of res.data.reverse()) { // do mais antigo para o mais novo
        const key = `event:${ev.id}`;
        if (await Seen.exists({ _id: key })) continue;
        await Seen.create({ _id: key });
        if (firstRun) continue;
        const embed = await toEmbed(client, ev);
        if (embed && (await announce(client, embed))) sent++;
    }
    if (firstRun) console.log(`GitHub: ${res.data.length} atividade(s) memorizadas (primeira execução, sem anunciar)`);
    return sent;
}

let timer = null;
module.exports = {
    listRepos,
    check,
    start(client) {
        if (timer) return;
        const tick = () => check(client).catch((e) => console.warn("GitHub:", e.message));
        tick();
        timer = setInterval(tick, client.config.github.intervalMin * 60 * 1000);
    },
};
