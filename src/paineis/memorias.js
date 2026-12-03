// 💌 Memórias: painel fixo e "neste dia" — quando um projeto faz aniversário, a Scarlett acende
// uma velinha. 📔 Diário: painel fixo explicando o diário.
const { EmbedBuilder } = require("discord.js");
const Guild = require("../database/models/Guild");
const Seen = require("../database/models/GithubSeen");
const github = require("../services/github");
const cal = require("../estacoes/calendario");
const panel = require("./util");

const memoriasPayload = (client) => ({ embeds: [client.embed({
    title: "💌 Memórias da casa",
    desc: [
        "Aqui ficam guardadas as lembranças do Spaxh: recados, fotos, momentos e marcos 🕯️",
        "",
        "Sempre que um projeto faz aniversário, eu acendo uma velinha aqui embaixo com a história dele.",
        "E quando o Spaxh quer guardar alguma coisa especial, ele me pede e eu escrevo com carinho 💗",
    ].join("\n"),
    color: client.config.colors.wood,
    footer: "Home 🏡 memórias",
})] });

const diarioPayload = (client) => ({ embeds: [client.embed({
    title: "📔 O diário da Scarlett",
    desc: [
        "Toda noite, lá pelas **21h**, eu sento perto da lareira e escrevo como foi o dia na casa 🕯️",
        "Quem chegou, quem pescou o peixe mais bonito, quantos chás foram servidos, se o Biscoito aprontou…",
        "",
        "Pode ler à vontade, mas não conta pro Biscoito que eu escrevo sobre ele 🤫💗",
    ].join("\n"),
    color: client.config.colors.wood,
    footer: "Home 🏡 diário",
})] });

async function nesteDia(client) {
    const n = cal.now();
    if (n.h < 10) return; // de manhã, com calma
    const list = await github.listRepos(client).catch(() => []);
    for (const g of client.guilds.cache.values()) {
        const cfg = await Guild.findById(g.id).lean();
        const channel = cfg?.house?.memories && client.channels.cache.get(cfg.house.memories);
        if (!channel) continue;
        for (const r of list) {
            const c = cal.now(new Date(r.created_at));
            const anos = n.y - c.y;
            if (c.m !== n.m || c.d !== n.d || anos < 1) continue;
            const key = `memoria:${g.id}:${r.id}:${n.y}`;
            if (await Seen.exists({ _id: key })) continue;
            await Seen.create({ _id: key });
            await channel.send({ embeds: [new EmbedBuilder().setColor(client.config.colors.warm)
                .setTitle(`🕯️ Neste dia, há ${anos} ano${anos > 1 ? "s" : ""}…`)
                .setURL(r.html_url)
                .setDescription(`…nascia o **${r.name}** 🎂\n${r.description ? `> ${r.description}\n` : ""}\nAcendi uma velinha pra ele. Parabéns, projetinho 💗`)
                .setFooter({ text: "Home 🏡 memórias" })] });
            console.log(`💌 Neste dia: ${r.name} (${anos} ano(s))`);
        }
    }
}

module.exports = {
    memoriasPayload,
    diarioPayload,
    publish: async (client, guildId, memChannel, diaryChannel) => {
        if (memChannel) await panel.upsert(client, guildId, "memorias", memChannel, memoriasPayload(client));
        if (diaryChannel) await panel.upsert(client, guildId, "diario", diaryChannel, diarioPayload(client));
    },
    start(client) {
        const run = () => nesteDia(client).catch((e) => console.warn("Neste dia:", e.message));
        setTimeout(run, 60000);
        setInterval(run, 60 * 60 * 1000);
    },
};
