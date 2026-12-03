// 🎄 Sala de Natal: uma mensagem de webhook com a árvore. Alguém coloca a estrela, as luzes
// acendem e a sala fica aberta para pendurar desejos e tocar o sino até o Dia de Reis.
const path = require("path");
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags } = require("discord.js");
const Natal = require("../database/models/Natal");
const { pick } = require("../persona");

const ART = path.join(__dirname, "..", "..", "assets", "natal");
const FILE = "sala.gif";
const STAR_MS = 3000; // duração da animação da estrela
const TZ = "America/Sao_Paulo";

const SINO = [
    "🔔 *Blém, blém!* O som ecoou pela casa toda ✨",
    "🔔 Você tocou o sino e uma meia na lareira balançou sozinha… 👀🧦",
    "🔔 *Blém!* Acho que ouvi um trenó lá fora 🦌",
    "🔔 O sino tocou e o cheirinho de chocolate quente se espalhou pela sala ☕💗",
    "🔔 *Blém, blém, blém!* Feliz Natal! 🎄",
    "🔔 Uma estrelinha caiu da árvore de tanta alegria ⭐ (eu coloquei de volta, tá?)",
];

// data em Brasília
const now = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric" })
        .formatToParts(new Date()).filter((x) => x.type !== "literal").map((x) => [x.type, Number(x.value)]));
    return { y: p.year, m: p.month, d: p.day, key: `${p.year}-${p.month}-${p.day}` };
};
const season = () => { const { y, m } = now(); return m === 1 ? y - 1 : y; };
const seasonId = (guildId) => `${guildId}:${season()}`;

function countdown() {
    const { y, m, d } = now();
    if (m === 12 && d === 24) return "🎅 **É véspera de Natal!** Hoje à noite tem ceia 🍗";
    if (m === 12 && d === 25) return "🎅🎄 **É Natal!** Feliz Natal, casa!";
    if (m === 12 && d > 25) return "✨ O Natal passou, mas a magia fica até o Dia de Reis";
    if (m === 1) return d <= 6 ? "👑 A sala fica enfeitada até o Dia de Reis" : "✨ Até o próximo Natal!";
    const days = Math.round((Date.UTC(y, 11, 25) - Date.UTC(y, m - 1, d)) / 86400000);
    return `🎅 Faltam **${days}** dia${days === 1 ? "" : "s"} para o Natal`;
}

function payload(client, state, gif) {
    const { colors } = client.config;
    const lit = !!state?.star?.by;
    const embed = lit
        ? client.embed({
            title: "🎄 Feliz Natal, casa!",
            desc: [
                `⭐ A estrela foi colocada por **${state.star.name}** <t:${Math.floor(new Date(state.star.at).getTime() / 1000)}:R>`,
                "e a casa inteira se acendeu 💗",
                "",
                countdown(),
                `🎁 ${state.wishes.length} desejo${state.wishes.length === 1 ? "" : "s"} pendurado${state.wishes.length === 1 ? "" : "s"} na árvore`,
            ].join("\n"),
            image: `attachment://${FILE}`,
            color: colors.warm,
            footer: "Home 🏡 Natal",
        })
        : client.embed({
            title: "🎄 A sala está quietinha…",
            desc: [
                "A árvore já está montada, os presentes estão embaixo dela e a lareira está acesa…",
                "mas ainda falta a **estrela** lá no topo ✨",
                "",
                "Alguém pode colocar?",
                "",
                countdown(),
            ].join("\n"),
            image: `attachment://${FILE}`,
            color: colors.wood,
            footer: "Home 🏡 Natal",
        });

    const row = new ActionRowBuilder().addComponents(lit
        ? [
            new ButtonBuilder().setCustomId("natal:desejo").setLabel("Pendurar um desejo").setEmoji("🎁").setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId("natal:sino").setLabel("Tocar o sino").setEmoji("🔔").setStyle(ButtonStyle.Secondary),
        ]
        : [new ButtonBuilder().setCustomId("natal:estrela").setLabel("Coloque a estrela").setEmoji("⭐").setStyle(ButtonStyle.Primary)]);

    const out = { embeds: [embed], components: [row] };
    if (gif) {
        out.files = [new AttachmentBuilder(path.join(ART, `${gif}.gif`), { name: FILE })];
        out.attachments = [];
    }
    return out;
}

// A mensagem é da sala (src/sala): pede para ela se atualizar
const refresh = (client, guildId) => require("../sala").refreshSoon(client, guildId);

async function onStar(client, interaction) {
    const id = seasonId(interaction.guild.id);
    const name = interaction.member?.displayName || interaction.user.displayName;
    const state = await Natal.findOneAndUpdate(
        { _id: id, "star.by": null },
        { $set: { star: { by: interaction.user.id, name, at: new Date() }, settled: false } },
        { new: true },
    );
    if (!state) {
        const cur = await Natal.findById(id).lean();
        return interaction.reply({ content: `A estrela já está lá em cima, colocada por **${cur?.star?.name || "alguém"}** ⭐💗`, flags: MessageFlags.Ephemeral });
    }
    await interaction.update(payload(client, state, "estrela"));
    console.log(`🎄 ${name} colocou a estrela`);
    setTimeout(async () => {
        try {
            await interaction.editReply(payload(client, state, "acesa"));
            await Natal.updateOne({ _id: id }, { $set: { settled: true } });
        } catch (e) { console.warn("Natal: troca da animação falhou:", e.message); }
    }, STAR_MS);
}

async function onWishButton(client, interaction) {
    const state = await Natal.findById(seasonId(interaction.guild.id)).lean();
    const mine = state?.wishes.find((w) => w.userId === interaction.user.id);
    const input = new TextInputBuilder().setCustomId("texto").setLabel("Qual é o seu desejo de Natal?").setStyle(TextInputStyle.Paragraph)
        .setMaxLength(300).setRequired(true).setPlaceholder("Pode ser qualquer coisa… eu penduro com carinho na árvore 🎁");
    if (mine) input.setValue(mine.text);
    await interaction.showModal(new ModalBuilder().setCustomId("natal:desejo-modal").setTitle("🎁 Pendurar um desejo")
        .addComponents(new ActionRowBuilder().addComponents(input)));
}

async function onWishSubmit(client, interaction) {
    const id = seasonId(interaction.guild.id);
    const text = interaction.fields.getTextInputValue("texto").trim();
    const name = interaction.member?.displayName || interaction.user.displayName;
    await Natal.updateOne({ _id: id }, { $pull: { wishes: { userId: interaction.user.id } } });
    const state = await Natal.findOneAndUpdate({ _id: id }, { $push: { wishes: { userId: interaction.user.id, name, text, at: new Date() } } }, { new: true });
    await interaction.reply({ content: pick([
        "🎁 Pendurei seu desejo num galhinho bem bonito da árvore ✨ Tomara que se realize! 💗",
        "🎁 Desejo guardadinho na árvore! Vou cuidar dele até o Natal 🕯️",
        "🎁 Prontinho, ficou pendurado pertinho da estrela ⭐ Feliz Natal! 💗",
    ]), flags: MessageFlags.Ephemeral });
    if (state) refresh(client, interaction.guild.id);
}

async function onBell(client, interaction) {
    await interaction.reply({ content: pick(SINO), flags: MessageFlags.Ephemeral });
}

module.exports = {
    payload,
    refresh,
    season,
    seasonId,
    countdown,
    register(client) {
        client.onComponent("natal:estrela", onStar);
        client.onComponent("natal:desejo-modal", onWishSubmit);
        client.onComponent("natal:desejo", onWishButton);
        client.onComponent("natal:sino", onBell);
    },
};
