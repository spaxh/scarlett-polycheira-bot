// 🛋️ A sala: uma única mensagem de webhook que vive o ano todo. Ela troca a arte conforme a
// hora (dia, tarde, noite) e se enfeita sozinha nas datas especiais, cada uma com brincadeiras
// próprias. No Natal, quem manda é o módulo src/natal (estrela, desejos).
const fs = require("fs");
const path = require("path");
const { ActionRowBuilder, AttachmentBuilder, MessageFlags, WebhookClient } = require("discord.js");
const Sala = require("../database/models/Sala");
const Natal = require("../database/models/Natal");
const cal = require("../estacoes/calendario");
const natal = require("../natal");
const visual = require("../visual");

const PLUGINS = {
    comum: require("./estacoes/comum"),
    pascoa: require("./estacoes/pascoa"),
    aniversario: require("./estacoes/aniversario"),
    junina: require("./estacoes/junina"),
    halloween: require("./estacoes/halloween"),
};
const FILE = "sala.gif";
const ICONS = path.join(__dirname, "..", "..", "assets", "icones");

function context(guildId, n = cal.now()) {
    const season = process.env.SALA_FORCAR || cal.estacao(n); // SALA_FORCAR=pascoa para testar
    return { guildId, season, period: cal.periodo(n.h), year: cal.temporada(season, n), n };
}

async function build(client, guildId, { file = false } = {}) {
    const ctx = context(guildId);
    if (ctx.season === "natal") {
        const id = natal.seasonId(guildId);
        const state = await Natal.findOneAndUpdate({ _id: id }, { $setOnInsert: { wishes: [] } }, { upsert: true, new: true }).lean();
        return { ctx, payload: natal.payload(client, state, file ? (state.star?.by ? "acesa" : "escura") : null) };
    }
    const v = await PLUGINS[ctx.season].view(client, ctx);
    const meta = cal.ESTACOES[ctx.season];
    const payload = {
        embeds: [client.embed({ title: v.title, desc: v.desc, color: v.color, image: `attachment://${FILE}`, footer: `Home 🏡 ${meta.emoji} ${meta.nome}` })],
        components: [new ActionRowBuilder().addComponents(v.buttons)],
    };
    if (file) {
        payload.files = [new AttachmentBuilder(v.gif, { name: FILE })];
        payload.attachments = [];
    }
    return { ctx, payload };
}

async function refresh(client, guildId, { file = false } = {}) {
    const doc = await Sala.findById(guildId);
    if (!doc?.messageId) return;
    const { ctx, payload } = await build(client, guildId, { file });
    await new WebhookClient({ id: doc.webhookId, token: doc.webhookToken }).editMessage(doc.messageId, { ...payload, withComponents: true });
    doc.day = ctx.n.key;
    if (file) { doc.season = ctx.season; doc.period = ctx.period; }
    await doc.save();
    return ctx;
}

// vários cliques seguidos viram uma atualização só
const pending = new Map();
function refreshSoon(client, guildId) {
    if (pending.has(guildId)) return;
    pending.set(guildId, setTimeout(() => {
        pending.delete(guildId);
        refresh(client, guildId).catch((e) => console.warn("Sala:", e.message));
    }, 4000));
}

async function onComponent(client, interaction) {
    const [, season, action] = interaction.customId.split(":");
    const ctx = context(interaction.guild.id);
    if (season !== ctx.season) {
        await interaction.reply({ content: "A sala acabou de mudar de decoração! Dá uma olhadinha de novo 🌷", flags: MessageFlags.Ephemeral });
        return refreshSoon(client, interaction.guild.id);
    }
    const fn = PLUGINS[season]?.actions?.[action];
    if (!fn) return;
    const out = (await fn(client, interaction, ctx)) || {};
    if (out.reply && !interaction.replied) await interaction.reply({ content: out.reply, flags: MessageFlags.Ephemeral });
    if (out.refresh) refreshSoon(client, interaction.guild.id);
}

// Muda a decoração com a hora/data, renomeia o canal e troca o ícone do servidor
async function tick(client) {
    // migração: a sala nasceu como sala de Natal
    for (const old of await Natal.find({ webhookId: { $ne: null } }).lean()) {
        const guildId = old._id.split(":")[0];
        if (!(await Sala.exists({ _id: guildId }))) {
            await Sala.create({ _id: guildId, channelId: old.channelId, webhookId: old.webhookId, webhookToken: old.webhookToken, messageId: old.messageId, season: "natal" });
            console.log("Sala: migrada da sala de Natal");
        }
    }

    for (const doc of await Sala.find()) {
        const ctx = context(doc._id);
        let file = doc.season !== ctx.season || (ctx.season !== "natal" && doc.period !== ctx.period);
        if (ctx.season === "natal") {
            const st = await Natal.findById(natal.seasonId(doc._id)).lean();
            if (st?.star?.by && !st.settled) {
                file = true;
                await Natal.updateOne({ _id: st._id }, { $set: { settled: true } });
            }
        }
        const seasonChanged = doc.season !== ctx.season;
        if (file || doc.day !== ctx.n.key) await refresh(client, doc._id, { file });

        if (seasonChanged) {
            const meta = cal.ESTACOES[ctx.season];
            const channel = client.channels.cache.get(doc.channelId);
            if (channel && !channel.name.startsWith(meta.emoji)) await channel.setName(`${meta.emoji}・sala`).catch((e) => console.warn("Sala (nome):", e.message));
            console.log(`Sala: agora é ${meta.nome} ${meta.emoji}`);
        }
        if (doc.icon !== ctx.season) {
            const guild = client.guilds.cache.get(doc._id);
            const icon = path.join(ICONS, `${ctx.season}.png`);
            if (guild && fs.existsSync(icon)) {
                await guild.setIcon(icon, `Decoração: ${cal.ESTACOES[ctx.season].nome}`).then(() => { doc.icon = ctx.season; return doc.save(); })
                    .catch((e) => console.warn("Sala (ícone):", e.message));
            }
        }
        if (doc.look !== ctx.season && (await visual.vestir(client, ctx.season))) {
            doc.look = ctx.season;
            await doc.save();
        }
    }
}

module.exports = {
    build,
    refresh,
    refreshSoon,
    context,
    register(client) { client.onComponent("sala", onComponent); },
    start(client) {
        const run = () => tick(client).catch((e) => console.warn("Sala:", e.message));
        run();
        setInterval(run, 2 * 60 * 1000);
    },
};
