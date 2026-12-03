// 🎣 O lago do quintal: uma mensagem de webhook com o lago em pixel art. A pescaria só abre
// no fim da tarde (16h às 19h, horário de Brasília). Peixes com raridade, peixe do dia em
// dobro, peixes das datas especiais, balde, guia e ranking.
const path = require("path");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, MessageFlags, WebhookClient } = require("discord.js");
const Lago = require("../database/models/Lago");
const Pescador = require("../database/models/Pescador");
const cal = require("../estacoes/calendario");
const { RARIDADES, PEIXES, CARTAS, byId } = require("./peixes");
const { pick } = require("../persona");

const ART = path.join(__dirname, "..", "..", "assets", "lago");
const FILE = "lago.gif";
const COOLDOWN = 90; // segundos entre lançadas
const ABRE = 16, FECHA = 19;

const aberto = (n = cal.now()) => n.h >= ABRE && n.h < FECHA;
const season = () => process.env.SALA_FORCAR || cal.estacao();

// peixe do dia: o mesmo para todo mundo, muda à meia-noite
function peixeDoDia(n = cal.now()) {
    const pool = PEIXES.filter((p) => !p.lixo && !p.sazonal && p.raridade !== "lendario");
    let h = 0;
    for (const c of n.key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return pool[h % pool.length];
}

function sortear() {
    const s = season();
    const pool = PEIXES.filter((p) => !p.sazonal || p.sazonal === s);
    // peixes da data ficam mais fáceis durante ela
    const weight = (p) => RARIDADES[p.raridade].peso * (p.sazonal ? 3 : 1) / pool.filter((q) => q.raridade === p.raridade).length;
    const total = pool.reduce((a, p) => a + weight(p), 0);
    let r = Math.random() * total;
    for (const p of pool) if ((r -= weight(p)) <= 0) return p;
    return pool[0];
}

const kgText = (kg) => (kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toFixed(1).replace(".", ",")} kg`);
const fishLine = (p) => `${p.emoji} **${p.nome}** ${RARIDADES[p.raridade].cor}`;

function view(client, doc) {
    const n = cal.now();
    const p = cal.periodo(n.h);
    const open = aberto(n);
    const dia = peixeDoDia(n);
    const head = open
        ? ["🎣 A pescaria está aberta!", "O sol está baixinho, a água está calma e os peixes estão com fome 🐟\nO Biscoito já está no píer esperando um peixinho…"]
        : p === "noite" || n.h >= FECHA
            ? ["🌙 O lago dormiu", `Vagalumes piscando e a água bem quietinha… a pescaria volta amanhã, das ${ABRE}h às ${FECHA}h 🎣`]
            : ["🌳 O lago", `Os peixes estão tímidos agora… a pescaria abre no fim da tarde, das ${ABRE}h às ${FECHA}h 🎣`];
    const last = doc?.last?.fish && byId[doc.last.fish];
    const embed = client.embed({
        title: head[0],
        desc: [
            head[1],
            "",
            `⭐ Peixe do dia: ${fishLine(dia)} (vale pontos em dobro)`,
            `🪣 ${doc?.day === n.key ? doc.today : 0} peixe(s) pescado(s) hoje`,
            last && `🏆 Último grande peixe: **${doc.last.name}** pescou ${last.emoji} ${last.nome} (${kgText(doc.last.kg)})`,
        ].filter(Boolean).join("\n"),
        image: `attachment://${FILE}`,
        color: open ? 0xf2a65a : p === "noite" ? 0x2b3a67 : 0x5aa9e6,
        footer: "Home 🏡 lago do quintal",
    });
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("lago:pescar").setLabel(open ? "Pescar" : `Abre às ${ABRE}h`).setEmoji("🎣").setStyle(ButtonStyle.Primary).setDisabled(!open),
        new ButtonBuilder().setCustomId("lago:balde").setLabel("Meu balde").setEmoji("🪣").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("lago:guia").setLabel("Guia").setEmoji("📖").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("lago:ranking").setLabel("Ranking").setEmoji("🏆").setStyle(ButtonStyle.Secondary),
    );
    return { embeds: [embed], components: [row], period: p };
}

async function refresh(client, guildId, { file = false } = {}) {
    const doc = await Lago.findById(guildId);
    if (!doc?.messageId) return;
    const { period, ...payload } = view(client, doc);
    if (file) {
        payload.files = [new AttachmentBuilder(path.join(ART, `lago-${period}.gif`), { name: FILE })];
        payload.attachments = [];
        doc.period = period;
    }
    await new WebhookClient({ id: doc.webhookId, token: doc.webhookToken }).editMessage(doc.messageId, { ...payload, withComponents: true });
    const key = cal.now().key;
    if (doc.day !== key) { doc.day = key; doc.today = 0; }
    await doc.save();
}

const pending = new Map();
const refreshSoon = (client, guildId) => {
    if (pending.has(guildId)) return;
    pending.set(guildId, setTimeout(() => { pending.delete(guildId); refresh(client, guildId).catch((e) => console.warn("Lago:", e.message)); }, 5000));
};

async function pescar(client, i) {
    if (!aberto()) return i.reply({ content: `🌙 O lago está fechado agora. A pescaria abre das ${ABRE}h às ${FECHA}h 🎣`, flags: MessageFlags.Ephemeral });
    const wait = client.cooldown("pescar", i.user.id, COOLDOWN);
    if (wait) return i.reply({ content: `🎣 Sua linha ainda está molhada… espera ${wait}s`, flags: MessageFlags.Ephemeral });

    await i.reply({ content: pick(["🎣 Você jogou a linha… *ploc*", "🎣 Lá vai a linha! *splash*", "🎣 Você lançou com cuidado… a boia está balançando"]), flags: MessageFlags.Ephemeral });
    await new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000));

    const fish = sortear();
    const [a, b] = fish.kg;
    const kg = Math.round((a + Math.random() ** 2 * (b - a)) * 100) / 100;
    const r = RARIDADES[fish.raridade];
    const doDia = peixeDoDia().id === fish.id;
    const pts = r.pontos * (doDia ? 2 : 1);
    const name = i.member?.displayName || i.user.displayName;

    const id = `${i.guild.id}:${i.user.id}`;
    const before = await Pescador.findById(id).lean();
    const novo = !before?.fish?.[fish.id];
    const better = !fish.lixo && (!before?.best?.kg || (RARIDADES[byId[before.best.fish]?.raridade]?.pontos || 0) * 100 + before.best.kg < r.pontos * 100 + kg);
    await Pescador.updateOne({ _id: id }, {
        $set: { guildId: i.guild.id, userId: i.user.id, name, ...(better ? { best: { fish: fish.id, kg } } : {}) },
        $inc: { total: 1, points: pts, [`fish.${fish.id}`]: 1 },
    }, { upsert: true });

    const big = ["raro", "epico", "lendario"].includes(fish.raridade) && !fish.lixo;
    await Lago.updateOne({ _id: i.guild.id }, { $inc: { today: 1 }, ...(big ? { $set: { last: { name, fish: fish.id, kg, at: new Date() } } } : {}) });

    const lines = [
        fish.raridade === "lendario" ? "🌟🌟🌟 **LENDÁRIO!!** 🌟🌟🌟" : fish.raridade === "epico" ? "💜 **Peixe épico!**" : null,
        `Você pescou ${fishLine(fish)}${fish.lixo ? "" : ` de **${kgText(kg)}**`}!`,
        fish.carta ? `\nTinha um papelzinho dentro:\n> ${pick(CARTAS)}` : null,
        `+${pts} ponto(s)${doDia ? " (peixe do dia, em dobro! ⭐)" : ""}${novo ? " · 📖 **novo no seu guia!**" : ""}`,
    ].filter(Boolean);
    await i.editReply({ content: lines.join("\n") });
    if (fish.raridade === "lendario") console.log(`🎣 ${name} pescou um lendário: ${fish.nome}`);
    refreshSoon(client, i.guild.id);
}

async function balde(client, i) {
    const me = await Pescador.findById(`${i.guild.id}:${i.user.id}`).lean();
    if (!me) return i.reply({ content: "🪣 Seu balde está vazio… à tarde o lago te espera! 🎣", flags: MessageFlags.Ephemeral });
    const order = Object.keys(RARIDADES);
    const items = Object.entries(me.fish).map(([id, c]) => [byId[id], c]).filter(([p]) => p)
        .sort((a, b) => order.indexOf(b[0].raridade) - order.indexOf(a[0].raridade));
    const best = me.best?.fish && byId[me.best.fish];
    await i.reply({ embeds: [client.embed({
        title: `🪣 O balde de ${me.name}`,
        desc: [
            `🎣 ${me.total} pescaria(s) · ⭐ ${me.points} pontos · 📖 ${items.length}/${PEIXES.length} no guia`,
            best && `🏆 Melhor peixe: ${best.emoji} ${best.nome} (${kgText(me.best.kg)})`,
            "",
            items.map(([p, c]) => `${p.emoji} ${p.nome} ${RARIDADES[p.raridade].cor} ×${c}`).join("\n"),
        ].filter((x) => x !== null && x !== undefined).join("\n"),
    })], flags: MessageFlags.Ephemeral });
}

async function guia(client, i) {
    const me = await Pescador.findById(`${i.guild.id}:${i.user.id}`).lean();
    const seen = me?.fish || {};
    const lines = Object.keys(RARIDADES).map((r) => {
        const list = PEIXES.filter((p) => p.raridade === r).map((p) => (seen[p.id] ? `${p.emoji} ${p.nome}${p.sazonal ? ` *(${cal.ESTACOES[p.sazonal].emoji})*` : ""}` : `❔ ???${p.sazonal ? ` *(${cal.ESTACOES[p.sazonal].emoji})*` : ""}`));
        return `**${RARIDADES[r].cor} ${RARIDADES[r].nome}** (${RARIDADES[r].pontos} pt)\n${list.join(" · ")}`;
    });
    await i.reply({ embeds: [client.embed({ title: "📖 Guia do lago", desc: `${lines.join("\n\n")}\n\n*Os peixes marcados com emoji de data só aparecem nela.*` })], flags: MessageFlags.Ephemeral });
}

async function ranking(client, i) {
    const top = await Pescador.find({ guildId: i.guild.id }).sort({ points: -1 }).limit(10).lean();
    if (!top.length) return i.reply({ content: "🏆 Ninguém pescou ainda… seja a primeira pessoa! 🎣", flags: MessageFlags.Ephemeral });
    const medals = ["🥇", "🥈", "🥉"];
    await i.reply({ embeds: [client.embed({
        title: "🏆 Melhores pescadores da casa",
        desc: top.map((p, k) => `${medals[k] || `**${k + 1}.**`} ${p.name} — ⭐ ${p.points} (${p.total} pescarias)`).join("\n"),
    })], flags: MessageFlags.Ephemeral });
}

// Troca a arte com o período, abre/fecha a pescaria e avisa quando abre
async function tick(client) {
    const n = cal.now();
    const p = cal.periodo(n.h);
    for (const doc of await Lago.find()) {
        const changed = doc.period !== p;
        const wh = new WebhookClient({ id: doc.webhookId, token: doc.webhookToken });
        const shouldNotice = aberto(n);
        if (shouldNotice && !doc.noticeId) {
            const msg = await wh.send({ content: "🎣 **A pescaria abriu!** O sol está baixinho e os peixes estão com fome… corre pro píer 🐟" }).catch(() => null);
            if (msg) await Lago.updateOne({ _id: doc._id }, { $set: { noticeId: msg.id } });
        } else if (!shouldNotice && doc.noticeId) {
            await wh.deleteMessage(doc.noticeId).catch(() => {});
            await Lago.updateOne({ _id: doc._id }, { $set: { noticeId: null } });
        }
        if (changed || doc.day !== n.key) await refresh(client, doc._id, { file: changed });
    }
}

let lastOpen = null;
module.exports = {
    view,
    refresh,
    peixeDoDia,
    sortear,
    aberto,
    register(client) {
        client.onComponent("lago:pescar", pescar);
        client.onComponent("lago:balde", balde);
        client.onComponent("lago:guia", guia);
        client.onComponent("lago:ranking", ranking);
    },
    start(client) {
        const run = async () => {
            try {
                await tick(client);
                // na virada de aberto/fechado, atualiza o botão
                const open = aberto();
                if (lastOpen !== null && open !== lastOpen) for (const d of await Lago.find().lean()) await refresh(client, d._id);
                lastOpen = open;
            } catch (e) { console.warn("Lago:", e.message); }
        };
        run();
        setInterval(run, 60 * 1000);
    },
};
