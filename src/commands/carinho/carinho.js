const { SlashCommandBuilder } = require("discord.js");
const Member = require("../../database/models/Member");
const persona = require("../../persona");

const DAY = 24 * 60 * 60 * 1000;

module.exports = {
    data: new SlashCommandBuilder().setName("carinho").setDescription("Carinhos da casa 💗")
        .addSubcommand((s) => s.setName("dar").setDescription("Mandar um carinho para alguém (1 a cada hora)")
            .addUserOption((o) => o.setName("pessoa").setDescription("Quem recebe").setRequired(true)))
        .addSubcommand((s) => s.setName("diario").setDescription("Pegar seu carinho do dia"))
        .addSubcommand((s) => s.setName("ranking").setDescription("Quem mais recebeu carinho")),

    async run(client, interaction) {
        const sub = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        if (sub === "dar") {
            const to = interaction.options.getUser("pessoa");
            if (to.bot) return client.fail(interaction, "Bots não guardam carinho… mas eu agradeço a intenção 🥹");
            if (to.id === interaction.user.id) return client.fail(interaction, "Carinho em si mesmo é autocuidado, e isso é lindo 🌷 Mas aqui tem que ser pra outra pessoa!");
            const wait = client.cooldown("carinho-dar", interaction.user.id, 3600);
            if (wait) return client.fail(interaction, `Você já mandou um carinho agorinha 💗 Volta em ${Math.ceil(wait / 60)} min.`);
            const target = await Member.findOneAndUpdate({ guildId, userId: to.id }, { $inc: { hearts: 1 } }, { upsert: true, new: true });
            await Member.updateOne({ guildId, userId: interaction.user.id }, { $inc: { given: 1 } }, { upsert: true });
            return client.reply(interaction, { desc: persona.say("carinho", { from: interaction.user.toString(), to: to.toString(), hearts: target.hearts }) });
        }

        if (sub === "diario") {
            const me = await Member.get(guildId, interaction.user.id);
            const last = me.lastDaily?.getTime() || 0;
            const since = Date.now() - last;
            if (since < DAY) {
                const h = Math.ceil((DAY - since) / 3600000);
                return client.fail(interaction, `Você já pegou o de hoje 💗 Volta em ~${h}h, tá?`);
            }
            me.streak = since < 2 * DAY ? me.streak + 1 : 1;
            const gain = 1 + Math.min(me.streak - 1, 6); // até 7 por dia com sequência
            me.hearts += gain;
            me.lastDaily = new Date();
            await me.save();
            return client.reply(interaction, {
                desc: `${persona.say("diario", { user: interaction.user.toString() })}\n\n+${gain} 💗 · sequência de **${me.streak}** dia(s) · total **${me.hearts}**`,
                color: client.config.colors.warm,
            });
        }

        if (sub === "ranking") {
            const top = await Member.find({ guildId, hearts: { $gt: 0 } }).sort({ hearts: -1 }).limit(10).lean();
            if (!top.length) return client.reply(interaction, { desc: "Ninguém recebeu carinho ainda… que tal começar? 🥺💗" });
            const medals = ["🥇", "🥈", "🥉"];
            return client.reply(interaction, {
                title: "💗 Os mais queridos da casa",
                desc: top.map((m, i) => `${medals[i] || `**${i + 1}.**`} <@${m.userId}> — ${m.hearts} 💗`).join("\n"),
            });
        }
    },
};
