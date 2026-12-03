const { SlashCommandBuilder } = require("discord.js");
const github = require("../../services/github");

module.exports = {
    data: new SlashCommandBuilder().setName("projetos").setDescription("Ver os projetos do Spaxh no GitHub ✨"),
    cooldown: 10,
    async run(client, interaction) {
        await interaction.deferReply();
        const repos = (await github.listRepos(client))
            .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
            .slice(0, 10);
        if (!repos.length) return client.reply(interaction, { desc: "Ainda não tem nenhum projeto público por aqui 🥺" });
        await client.reply(interaction, {
            title: "✨ Projetos da casa",
            url: `https://github.com/${client.config.github.user}`,
            desc: repos.map((r) => `**[${r.name}](${r.html_url})**${r.language ? ` · ${r.language}` : ""}\n${r.description || "—"}`).join("\n\n"),
        });
    },
};
