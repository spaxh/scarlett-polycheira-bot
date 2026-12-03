const { SlashCommandBuilder } = require("discord.js");
const persona = require("../../persona");

module.exports = {
    data: new SlashCommandBuilder().setName("abraco").setDescription("Dar um abraço em alguém 🤗")
        .addUserOption((o) => o.setName("pessoa").setDescription("Quem vai ganhar o abraço").setRequired(true)),
    cooldown: 5,
    async run(client, interaction) {
        const to = interaction.options.getUser("pessoa");
        const self = to.id === interaction.user.id;
        const bot = to.id === client.user.id;
        const desc = self ? `${interaction.user} se abraçou… vem cá, eu te dou um também 🫂💗`
            : bot ? `Awn, ${interaction.user}! Obrigada pelo abraço 🥹💗`
            : persona.say("abraco", { from: interaction.user.toString(), to: to.toString() });
        await client.reply(interaction, { desc });
    },
};
