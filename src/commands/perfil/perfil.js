const { SlashCommandBuilder } = require("discord.js");
const Member = require("../../database/models/Member");

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

module.exports = {
    data: new SlashCommandBuilder().setName("perfil").setDescription("Seu cantinho na casa 🏡")
        .addSubcommand((s) => s.setName("ver").setDescription("Ver um perfil")
            .addUserOption((o) => o.setName("pessoa").setDescription("De quem (vazio = você)")))
        .addSubcommand((s) => s.setName("bio").setDescription("Escrever sua bio")
            .addStringOption((o) => o.setName("texto").setDescription("Até 200 caracteres").setRequired(true).setMaxLength(200)))
        .addSubcommand((s) => s.setName("aniversario").setDescription("Contar seu aniversário (sem o ano)")
            .addIntegerOption((o) => o.setName("dia").setDescription("Dia").setRequired(true).setMinValue(1).setMaxValue(31))
            .addIntegerOption((o) => o.setName("mes").setDescription("Mês").setRequired(true).setMinValue(1).setMaxValue(12))),

    async run(client, interaction) {
        const sub = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;

        if (sub === "bio") {
            const text = interaction.options.getString("texto").trim();
            await Member.updateOne({ guildId, userId: interaction.user.id }, { $set: { bio: text } }, { upsert: true });
            return client.ok(interaction, "Bio guardadinha! 📝", { ephemeral: true });
        }

        if (sub === "aniversario") {
            const day = interaction.options.getInteger("dia");
            const month = interaction.options.getInteger("mes");
            const max = new Date(2024, month, 0).getDate(); // 2024 é bissexto: aceita 29/02
            if (day > max) return client.fail(interaction, `Hm… ${MESES[month - 1]} só vai até o dia ${max} 🥺`);
            await Member.updateOne({ guildId, userId: interaction.user.id }, { $set: { birthday: { day, month } } }, { upsert: true });
            return client.ok(interaction, `Anotei: **${day} de ${MESES[month - 1]}** 🎂 Vou lembrar, prometo!`, { ephemeral: true });
        }

        const user = interaction.options.getUser("pessoa") || interaction.user;
        const m = await Member.findOne({ guildId, userId: user.id }).lean();
        const member = await interaction.guild.members.fetch(user.id).catch(() => null);
        await client.reply(interaction, {
            title: `🏡 ${member?.displayName || user.displayName}`,
            desc: m?.bio || "*Ainda não escreveu uma bio…*",
            thumb: user.displayAvatarURL({ size: 256 }),
            fields: [
                { name: "Carinhos", value: `${m?.hearts || 0} 💗`, inline: true },
                { name: "Dados", value: `${m?.given || 0} 🤲`, inline: true },
                { name: "Aniversário", value: m?.birthday?.day ? `${m.birthday.day} de ${MESES[m.birthday.month - 1]} 🎂` : "—", inline: true },
                member?.joinedAt && { name: "Mora aqui desde", value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`, inline: true },
            ].filter(Boolean),
        });
    },
};
