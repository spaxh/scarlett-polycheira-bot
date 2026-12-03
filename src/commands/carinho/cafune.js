const { SlashCommandBuilder } = require("discord.js");
const persona = require("../../persona");

module.exports = {
    data: new SlashCommandBuilder().setName("cafune").setDescription("Fazer cafuné em alguém 🌙")
        .addUserOption((o) => o.setName("pessoa").setDescription("Quem vai ganhar o cafuné").setRequired(true)),
    cooldown: 5,
    async run(client, interaction) {
        const to = interaction.options.getUser("pessoa");
        await client.reply(interaction, { desc: persona.say("cafune", { from: interaction.user.toString(), to: to.toString() }) });
    },
};
