// Respostas padronizadas (client.reply / client.ok / client.fail), com a paleta da casa.
const { EmbedBuilder, MessageFlags } = require("discord.js");
const persona = require("../persona");

module.exports = (client) => {
    const { colors } = client.config;

    client.embed = (opts = {}) => {
        const e = new EmbedBuilder().setColor(opts.color ?? colors.normal);
        if (opts.title) e.setTitle(opts.title);
        if (opts.desc) e.setDescription(opts.desc);
        if (opts.fields) e.addFields(opts.fields);
        if (opts.thumb) e.setThumbnail(opts.thumb);
        if (opts.image) e.setImage(opts.image);
        if (opts.url) e.setURL(opts.url);
        if (opts.footer !== false) e.setFooter({ text: opts.footer || "Home 🏡 feito com carinho" });
        if (opts.timestamp) e.setTimestamp();
        return e;
    };

    // Decide sozinho entre reply / editReply / followUp
    client.reply = async (interaction, opts = {}, { ephemeral = false, components, content } = {}) => {
        const payload = { embeds: [client.embed(opts)], components, content };
        if (ephemeral) payload.flags = MessageFlags.Ephemeral;
        try {
            if (interaction.deferred && !interaction.replied) return await interaction.editReply(payload);
            if (interaction.replied) return await interaction.followUp(payload);
            return await interaction.reply(payload);
        } catch (e) {
            console.error("Falha ao responder:", e.message);
        }
    };

    client.ok = (i, desc, extra = {}) => client.reply(i, { desc: `${client.config.emojis.success} ${desc}`, color: colors.success }, extra);
    client.fail = (i, desc = persona.say("erro")) => client.reply(i, { desc, color: colors.error }, { ephemeral: true });
};
