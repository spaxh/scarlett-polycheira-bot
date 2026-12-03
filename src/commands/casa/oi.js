const { SlashCommandBuilder } = require("discord.js");
const persona = require("../../persona");

module.exports = {
    data: new SlashCommandBuilder().setName("oi").setDescription("Dizer oi para a Scarlett 💗"),
    async run(client, interaction) {
        await client.reply(interaction, { desc: persona.say("oi", { user: interaction.user.toString() }) });
    },
};
