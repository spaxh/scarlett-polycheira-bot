// Peças comuns das estações da sala
const path = require("path");
const { ButtonBuilder, ButtonStyle } = require("discord.js");
const Evento = require("../database/models/Evento");

const ART = path.join(__dirname, "..", "..", "assets");

module.exports = {
    gif: (deco, period) => path.join(ART, "sala", `${deco}-${period}.gif`),
    natalGif: (name) => path.join(ART, "natal", `${name}.gif`),

    button: (season, action, label, emoji, style = ButtonStyle.Secondary) =>
        new ButtonBuilder().setCustomId(`sala:${season}:${action}`).setLabel(label).setEmoji(emoji).setStyle(style),

    eventId: (ctx) => `${ctx.guildId}:${ctx.season}:${ctx.year}`,

    async evento(ctx) {
        return (await Evento.findById(module.exports.eventId(ctx)).lean()) || { counters: {}, scores: {}, names: {}, entries: [] };
    },

    async inc(ctx, counter, by = 1) {
        const doc = await Evento.findByIdAndUpdate(module.exports.eventId(ctx), { $inc: { [`counters.${counter}`]: by } }, { upsert: true, new: true });
        return doc.counters.get(counter);
    },

    async score(ctx, interaction, by) {
        const name = interaction.member?.displayName || interaction.user.displayName;
        const doc = await Evento.findByIdAndUpdate(module.exports.eventId(ctx),
            { $inc: { [`scores.${interaction.user.id}`]: by }, $set: { [`names.${interaction.user.id}`]: name } }, { upsert: true, new: true });
        return doc.scores.get(interaction.user.id);
    },

    async entry(ctx, interaction, text) {
        const id = module.exports.eventId(ctx);
        const name = interaction.member?.displayName || interaction.user.displayName;
        await Evento.updateOne({ _id: id }, { $pull: { entries: { userId: interaction.user.id } } }, { upsert: true });
        await Evento.updateOne({ _id: id }, { $push: { entries: { userId: interaction.user.id, name, text, at: new Date() } } });
    },

    top(ev, n = 3, unit = "") {
        const scores = ev.scores instanceof Map ? Object.fromEntries(ev.scores) : ev.scores || {};
        const names = ev.names instanceof Map ? Object.fromEntries(ev.names) : ev.names || {};
        const medals = ["🥇", "🥈", "🥉"];
        return Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, n)
            .map(([id, v], i) => `${medals[i] || "•"} ${names[id] || "alguém"} — ${v}${unit}`);
    },

    counter: (ev, k) => (ev.counters instanceof Map ? ev.counters.get(k) : ev.counters?.[k]) || 0,
    plural: (n, s, p) => `${n} ${n === 1 ? s : p}`,
};
