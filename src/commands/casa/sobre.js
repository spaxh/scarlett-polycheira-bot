const { SlashCommandBuilder } = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder().setName("sobre").setDescription("Conhecer a Scarlett e o Home 🏡"),
    async run(client, interaction) {
        const ping = Math.round(client.ws.ping);
        await client.reply(interaction, {
            title: "🏡 Oi, eu sou a Scarlett Polycheira!",
            desc: [
                "Eu cuido do **Home**, o cantinho do Spaxh 💗",
                "Por aqui eu aviso dos projetos novos, lembro dos aniversários e distribuo muitos carinhos ✨",
                "",
                "Comandos para começar: `/oi`, `/abraco`, `/cafune`, `/carinho`, `/perfil`, `/projetos`",
            ].join("\n"),
            thumb: client.user.displayAvatarURL({ size: 256 }),
            fields: [{ name: "Batidinha do coração", value: `${ping}ms`, inline: true }],
        });
    },
};
