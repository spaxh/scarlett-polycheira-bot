// npm run casa:montar — monta (ou completa) a estrutura do Home. Pode rodar de novo à vontade:
// reaproveita o que já existe pelo nome e só publica nos canais que estiverem vazios.
// Não apaga nada, não mexe em membros nem no canal "one".
require("dotenv").config({ quiet: true });
const { REST, Routes, PermissionFlagsBits: P, ChannelType, EmbedBuilder } = require("discord.js");
const mongoose = require("mongoose");
const Guild = require("../src/database/models/Guild");
const config = require("../src/config");

const guildId = process.env.GUILD_ID;
const botId = process.env.DISCORD_ID;
const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
const bits = (...f) => f.reduce((a, b) => a | b, 0n).toString();

const BOT = bits(P.ViewChannel, P.SendMessages, P.EmbedLinks, P.AttachFiles, P.ReadMessageHistory, P.ManageMessages, P.AddReactions);
const NO_TALK = bits(P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads, P.SendPolls, P.UseApplicationCommands);
const publicPerms = [
    { id: guildId, type: 0, allow: bits(P.ViewChannel, P.ReadMessageHistory, P.AddReactions), deny: NO_TALK },
    { id: botId, type: 1, allow: BOT },
];
const privatePerms = [
    { id: guildId, type: 0, deny: bits(P.ViewChannel) },
    { id: botId, type: 1, allow: BOT },
];

const LAYOUT = [
    { name: "🏡・entrada", perms: publicPerms, channels: [
        { key: "welcome", name: "🚪・boas-vindas", topic: "Quem chega é recebido aqui 💗" },
        { key: "about", name: "📌・sobre-a-casa", topic: "O que é o Home e como ele funciona" },
    ] },
    { name: "✨・projetos", perms: publicPerms, channels: [
        { key: "projects", name: "📢・projetos", topic: "Tudo de novo no GitHub do Spaxh chega aqui sozinho ✨" },
    ] },
    { name: "🕯️・memorial", perms: publicPerms, channels: [
        { key: "timeline", name: "📜・linha-do-tempo", topic: "Os projetos, do primeiro ao mais recente" },
        { key: "memories", name: "💌・memorias", topic: "Lembranças e recados do Spaxh" },
    ] },
    { name: "🔒・meu-quarto", perms: privatePerms, channels: [
        { key: "ai", name: "🕯️・scarlett", topic: "Meu cantinho com a Scarlett: mande qualquer coisa que ela guarda 💗" },
    ] },
];

const embed = (title, desc, color = config.colors.normal) =>
    new EmbedBuilder().setTitle(title).setDescription(desc).setColor(color).setFooter({ text: "Home 🏡 feito com carinho" }).toJSON();

async function timelineEmbeds() {
    const res = await fetch(`https://api.github.com/users/${config.github.user}/repos?per_page=100`, { headers: { "User-Agent": "scarlett-home-bot" } });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    const repos = (await res.json()).filter((r) => !r.fork && !r.private).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const byYear = new Map();
    for (const r of repos) {
        const y = r.created_at.slice(0, 4);
        if (!byYear.has(y)) byYear.set(y, []);
        byYear.get(y).push(`**[${r.name}](${r.html_url})**${r.language ? ` · ${r.language}` : ""}\n${(r.description || "—").slice(0, 140)}`);
    }
    return [...byYear].map(([y, lines]) => embed(`🕯️ ${y}`, lines.join("\n\n").slice(0, 4000), config.colors.warm));
}

(async () => {
    await mongoose.connect(process.env.MONGO_TOKEN, { dbName: process.env.MONGO_DB || "scarlett" });
    const existing = await rest.get(Routes.guildChannels(guildId));
    const cfg = (await Guild.findById(guildId)) || new Guild({ _id: guildId });
    const ids = {};

    let catPos = 0;
    for (const cat of LAYOUT) {
        let category = existing.find((c) => c.type === ChannelType.GuildCategory && c.name === cat.name);
        if (!category) {
            category = await rest.post(Routes.guildChannels(guildId), { body: { name: cat.name, type: ChannelType.GuildCategory, permission_overwrites: cat.perms, position: catPos } });
            console.log(`categoria criada: ${cat.name}`);
        } else {
            await rest.patch(Routes.channel(category.id), { body: { permission_overwrites: cat.perms } });
        }
        catPos++;

        for (const ch of cat.channels) {
            // o canal da IA já existe: reaproveita pelo id salvo
            let channel = (ch.key === "ai" && cfg.channels?.ai && existing.find((c) => c.id === cfg.channels.ai))
                || existing.find((c) => c.type === ChannelType.GuildText && c.name === ch.name);
            const body = { name: ch.name, topic: ch.topic, parent_id: category.id, permission_overwrites: cat.perms };
            if (!channel) {
                channel = await rest.post(Routes.guildChannels(guildId), { body: { ...body, type: ChannelType.GuildText } });
                console.log(`canal criado: ${ch.name}`);
            } else {
                await rest.patch(Routes.channel(channel.id), { body });
                console.log(`canal ajustado: ${ch.name}`);
            }
            ids[ch.key] = channel.id;
        }
    }

    // configuração usada pelo bot
    cfg.channels.welcome = ids.welcome;
    cfg.channels.projects = ids.projects;
    cfg.channels.ai = ids.ai;
    for (const k of ["about", "projects", "timeline", "memories", "welcome"]) cfg.house.set(k, ids[k]);
    await cfg.save();

    // conteúdo inicial, só em canal vazio
    const empty = async (id) => (await rest.get(Routes.channelMessages(id), { query: new URLSearchParams({ limit: "1" }) })).length === 0;
    const post = async (id, embeds, pin = false) => {
        const msg = await rest.post(Routes.channelMessages(id), { body: { embeds } });
        if (pin) await rest.put(Routes.channelPin(id, msg.id));
    };

    // apresentação da casa: publica ou reescreve a mensagem fixada da Scarlett
    const salaCh = existing.find((c) => c.name.endsWith("・sala"));
    const lagoCh = existing.find((c) => c.name === "🎣・lago");
    const lofiCh = existing.find((c) => c.name === "🎧・lofi");
    const diarioCh = existing.find((c) => c.name === "📔・diario");
    const about = embed("🏡 Bem-vindo(a) ao Home", [
        "Esta é a casinha do **Spaxh** 💗",
        "Um lugar calmo, feito com carinho, onde ficam guardados os projetos, as memórias e um pouquinho da história dele.",
        "Aqui é mais para visitar do que para conversar: fique à vontade para ler, reagir e brincar com os botões 🌷",
        "",
        salaCh && `🛋️ <#${salaCh.id}> — a sala muda com a hora do dia e se enfeita no Natal, na Páscoa, no aniversário do Spaxh, na Festa Junina e no Halloween. Faz um chá, dá carinho no Biscoito 🐈`,
        lagoCh && `🎣 <#${lagoCh.id}> — todo fim de tarde (16h às 19h) a pescaria abre. Tem peixe raro, lendário e até carta em garrafa`,
        lofiCh && `🎧 <#${lofiCh.id}> — entra na call que eu coloco um lofi pra você`,
        `📢 <#${ids.projects}> — tudo de novo no GitHub chega aqui sozinho`,
        `📜 <#${ids.timeline}> — os projetos, do primeiro ao mais recente`,
        `💌 <#${ids.memories}> — lembranças e recados do Spaxh`,
        diarioCh && `📔 <#${diarioCh.id}> — toda noite eu escrevo como foi o dia na casa`,
        "",
        "Eu sou a **Scarlett**, a anfitriã. Cuido da casa e deixo as velinhas acesas 🕯️",
    ].filter(Boolean).join("\n"), config.colors.warm);
    const aboutMsgs = await rest.get(Routes.channelMessages(ids.about), { query: new URLSearchParams({ limit: "10" }) });
    const mine = aboutMsgs.find((m) => m.author.id === botId && m.type === 0 && m.embeds?.length);
    if (mine) {
        await rest.patch(Routes.channelMessage(ids.about, mine.id), { body: { embeds: [about] } });
        console.log("atualizado: sobre-a-casa");
    } else {
        await post(ids.about, [about], true);
        console.log("publicado: sobre-a-casa");
    }
    if (await empty(ids.welcome)) {
        await post(ids.welcome, [embed("🚪 A porta está aberta", "Toda vez que alguém chegar, eu aviso aqui 💗")]);
        console.log("publicado: boas-vindas");
    }
    if (await empty(ids.projects)) {
        await post(ids.projects, [embed("✨ Projetos", `Quando o Spaxh criar um projeto novo ou lançar uma versão no [GitHub](https://github.com/${config.github.user}), eu conto aqui na hora 🛠️💗`)]);
        console.log("publicado: projetos");
    }
    if (await empty(ids.timeline)) {
        const embeds = await timelineEmbeds();
        await post(ids.timeline, [embed("📜 Linha do tempo", "Tudo o que foi construído, em ordem 🕯️", config.colors.wood)]);
        for (let i = 0; i < embeds.length; i += 10) await post(ids.timeline, embeds.slice(i, i + 10));
        console.log(`publicado: linha-do-tempo (${embeds.length} ano(s))`);
    }

    // só menções notificam (casa calma)
    await rest.patch(Routes.guild(guildId), { body: { default_message_notifications: 1 } });
    console.log("Casa montada 🏡");
    process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
