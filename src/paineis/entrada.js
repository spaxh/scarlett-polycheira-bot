// 🚪 Painel da entrada: tour pela casa (com o que está acontecendo agora), cor do nome,
// aniversário e avisos de novidades.
const path = require("path");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, AttachmentBuilder, MessageFlags } = require("discord.js");
const Guild = require("../database/models/Guild");
const Member = require("../database/models/Member");
const Sala = require("../database/models/Sala");
const Lago = require("../database/models/Lago");
const cal = require("../estacoes/calendario");
const panel = require("./util");

const ART = path.join(__dirname, "..", "..", "assets", "boasvindas");
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const COLORS = [
    { name: "🌸 rosa", color: 0xf4a6c6 },
    { name: "🍑 pêssego", color: 0xffbe98 },
    { name: "🌼 amarelo", color: 0xf7dc6f },
    { name: "🌿 sálvia", color: 0x9ccc9c },
    { name: "🫧 azul", color: 0x9cc9f0 },
    { name: "🪻 lavanda", color: 0xc3a6f0 },
    { name: "🤍 nuvem", color: 0xeceff4 },
    { name: "🍫 chocolate", color: 0xb08068 },
];

function payload(client) {
    const natal = (process.env.SALA_FORCAR || cal.estacao()) === "natal";
    return {
        embeds: [client.embed({
            title: "🚪 Bem-vindo(a) ao Home!",
            desc: [
                "Que bom que você está aqui 💗 Essa é a casinha do **Spaxh**: um cantinho calmo, feito com carinho,",
                "com os projetos dele, umas memórias e uma casa que muda sozinha com a hora e com as datas especiais.",
                "",
                "**Por onde começar?**",
                "🗺️ **Tour pela casa** — eu te mostro cada cômodo e o que está acontecendo agora",
                "🎨 **Minha cor** — escolha a cor do seu nome",
                "🎂 **Meu aniversário** — me conta o dia que eu faço festa pra você",
                "🔔 **Novidades** — ser avisado(a) quando sair projeto novo",
            ].join("\n"),
            image: "attachment://entrada.png",
            color: client.config.colors.warm,
            footer: "Home 🏡 a porta está sempre aberta",
        })],
        files: [new AttachmentBuilder(path.join(ART, natal ? "natal.png" : "normal.png"), { name: "entrada.png" })],
        attachments: [],
        components: [new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("entrada:tour").setLabel("Tour pela casa").setEmoji("🗺️").setStyle(ButtonStyle.Primary),
            new ButtonBuilder().setCustomId("entrada:cor").setLabel("Minha cor").setEmoji("🎨").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId("entrada:aniversario").setLabel("Meu aniversário").setEmoji("🎂").setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId("entrada:novidades").setLabel("Novidades").setEmoji("🔔").setStyle(ButtonStyle.Secondary),
        )],
    };
}

async function tour(client, i) {
    const cfg = await Guild.findById(i.guild.id).lean();
    const house = cfg?.house || {};
    const sala = await Sala.findById(i.guild.id).lean();
    const lago = await Lago.findById(i.guild.id).lean();
    const n = cal.now();
    const season = process.env.SALA_FORCAR || cal.estacao(n);
    const meta = cal.ESTACOES[season];
    const next = cal.proxima(n);
    const lofiCh = cfg?.channels?.lofi && i.guild.channels.cache.get(cfg.channels.lofi);
    const ouvindo = lofiCh ? lofiCh.members.filter((m) => !m.user.bot).size : 0;
    const open = n.h >= 16 && n.h < 19;
    const ate = open ? `fecha às 19h` : n.h < 16 ? `abre em ${16 - n.h}h` : "abre amanhã às 16h";
    const c = (id) => (id ? `<#${id}>` : "");

    const linhas = [
        `${meta.emoji} **Sala** ${c(sala?.channelId)}\n${season === "comum" ? `Hoje a sala está do jeitinho de sempre (${cal.periodo(n.h)}). Faz um chá e dá carinho no Biscoito 🐈` : `A casa está enfeitada para **${meta.nome}**! Corre lá brincar ✨`}`,
        `🎣 **Lago** ${c(lago?.channelId)}\nPescaria ${open ? "**aberta agora!**" : "fechada"} (${ate}) · ${lago?.day === n.key ? lago.today : 0} peixe(s) hoje`,
        lofiCh && `🎧 **Lofi** <#${lofiCh.id}>\n${ouvindo ? `${ouvindo} pessoa(s) ouvindo agora` : "Ninguém na call… entra que eu ligo o som pra você"}`,
        house.projects && `📢 **Projetos** ${c(house.projects)}\nTudo que o Spaxh constrói aparece lá sozinho`,
        house.timeline && `📜 **Linha do tempo** ${c(house.timeline)} · 💌 **Memórias** ${c(house.memories)}\nA história da casa`,
        house.diary && `📔 **Diário** ${c(house.diary)}\nToda noite eu escrevo como foi o dia`,
        next && `📅 Próxima data especial: **${cal.ESTACOES[next.id].nome}** ${cal.ESTACOES[next.id].emoji} em ${next.dias} dia(s)`,
    ].filter(Boolean);
    await i.reply({ embeds: [client.embed({ title: "🗺️ Tour pela casa", desc: linhas.join("\n\n"), color: client.config.colors.normal })], flags: MessageFlags.Ephemeral });
}

async function cor(client, i) {
    const cfg = await Guild.findById(i.guild.id).lean();
    const roles = (cfg?.colorRoles || []).map((id) => i.guild.roles.cache.get(id)).filter(Boolean);
    if (!roles.length) return i.reply({ content: "As tintas ainda estão secando… volta daqui a pouquinho 🎨", flags: MessageFlags.Ephemeral });
    const current = roles.find((r) => i.member.roles.cache.has(r.id));
    const menu = new StringSelectMenuBuilder().setCustomId("entrada:cor-escolha").setPlaceholder("Escolha uma cor 🎨")
        .addOptions([...roles.map((r) => ({ label: r.name, value: r.id, default: current?.id === r.id })), { label: "Sem cor", value: "nenhuma", emoji: "🚫" }]);
    await i.reply({ content: "Qual cor combina com você? 🎨", components: [new ActionRowBuilder().addComponents(menu)], flags: MessageFlags.Ephemeral });
}

async function corEscolha(client, i) {
    const cfg = await Guild.findById(i.guild.id).lean();
    const all = cfg?.colorRoles || [];
    const pick = i.values[0];
    await i.member.roles.remove(all.filter((id) => id !== pick && i.member.roles.cache.has(id)), "Troca de cor").catch(() => {});
    if (pick !== "nenhuma") await i.member.roles.add(pick, "Cor escolhida na entrada").catch(() => {});
    const role = i.guild.roles.cache.get(pick);
    await i.update({ content: pick === "nenhuma" ? "Pronto, tirei a cor 🤍" : `Prontinho! Agora seu nome está ${role?.name} 💗`, components: [] });
}

async function aniversario(client, i) {
    const me = await Member.findOne({ guildId: i.guild.id, userId: i.user.id }).lean();
    const day = new TextInputBuilder().setCustomId("dia").setLabel("Dia").setStyle(TextInputStyle.Short).setMaxLength(2).setRequired(true).setPlaceholder("14");
    const month = new TextInputBuilder().setCustomId("mes").setLabel("Mês (número)").setStyle(TextInputStyle.Short).setMaxLength(2).setRequired(true).setPlaceholder("5");
    if (me?.birthday?.day) { day.setValue(String(me.birthday.day)); month.setValue(String(me.birthday.month)); }
    await i.showModal(new ModalBuilder().setCustomId("entrada:aniversario-modal").setTitle("🎂 Meu aniversário (sem o ano)")
        .addComponents(new ActionRowBuilder().addComponents(day), new ActionRowBuilder().addComponents(month)));
}

async function aniversarioModal(client, i) {
    const d = Number(i.fields.getTextInputValue("dia"));
    const m = Number(i.fields.getTextInputValue("mes"));
    const max = m >= 1 && m <= 12 ? new Date(2024, m, 0).getDate() : 0;
    if (!Number.isInteger(d) || !Number.isInteger(m) || !max || d < 1 || d > max) {
        return i.reply({ content: "Hm… essa data não existe no meu calendário 🥺 Tenta de novo?", flags: MessageFlags.Ephemeral });
    }
    await Member.updateOne({ guildId: i.guild.id, userId: i.user.id }, { $set: { birthday: { day: d, month: m } } }, { upsert: true });
    await i.reply({ content: `🎂 Anotei: **${d} de ${MESES[m - 1]}**! Nesse dia eu faço festa pra você aqui na entrada 🎉💗`, flags: MessageFlags.Ephemeral });
}

async function novidades(client, i) {
    const cfg = await Guild.findById(i.guild.id).lean();
    const roleId = cfg?.roles?.projectsPing;
    if (!roleId) return i.reply({ content: "O sininho ainda não foi instalado 🔔", flags: MessageFlags.Ephemeral });
    const has = i.member.roles.cache.has(roleId);
    if (has) await i.member.roles.remove(roleId, "Desligou as novidades").catch(() => {});
    else await i.member.roles.add(roleId, "Ligou as novidades").catch(() => {});
    await i.reply({ content: has ? "🔕 Tudo bem, não te chamo mais quando sair projeto novo." : "🔔 Combinado! Quando sair projeto novo eu te chamo 💗", flags: MessageFlags.Ephemeral });
}

module.exports = {
    COLORS,
    payload,
    publish: (client, guildId, channel) => panel.upsert(client, guildId, "entrada", channel, payload(client)),
    register(client) {
        client.onComponent("entrada:tour", tour);
        client.onComponent("entrada:cor", cor);
        client.onComponent("entrada:cor-escolha", corEscolha);
        client.onComponent("entrada:aniversario", aniversario);
        client.onComponent("entrada:aniversario-modal", aniversarioModal);
        client.onComponent("entrada:novidades", novidades);
    },
};
