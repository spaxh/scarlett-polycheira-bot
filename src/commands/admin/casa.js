const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");
const Guild = require("../../database/models/Guild");
const github = require("../../services/github");

const textChannel = (o, name, desc) => o.setName(name).setDescription(desc).setRequired(true)
    .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement);

module.exports = {
    owner: true,
    data: new SlashCommandBuilder().setName("casa").setDescription("Configurar a casa (só o dono)")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand((s) => s.setName("canal").setDescription("Definir um canal da casa")
            .addStringOption((o) => o.setName("tipo").setDescription("Para quê").setRequired(true).addChoices(
                { name: "Boas-vindas", value: "welcome" },
                { name: "Anúncios de projetos", value: "projects" },
                { name: "Aniversários", value: "birthdays" },
                { name: "Conversa com a Scarlett (IA)", value: "ai" },
            ))
            .addChannelOption((o) => textChannel(o, "canal", "Qual canal")))
        .addSubcommand((s) => s.setName("cargo").setDescription("Definir um cargo da casa")
            .addStringOption((o) => o.setName("tipo").setDescription("Para quê").setRequired(true).addChoices(
                { name: "Morador (dado ao entrar)", value: "member" },
                { name: "Ping de projetos", value: "projectsPing" },
            ))
            .addRoleOption((o) => o.setName("cargo").setDescription("Qual cargo").setRequired(true)))
        .addSubcommand((s) => s.setName("ver").setDescription("Ver a configuração atual"))
        .addSubcommand((s) => s.setName("github").setDescription("Checar o GitHub agora")),

    async run(client, interaction) {
        const sub = interaction.options.getSubcommand();
        const id = interaction.guild.id;

        if (sub === "canal") {
            const tipo = interaction.options.getString("tipo");
            const canal = interaction.options.getChannel("canal");
            await Guild.updateOne({ _id: id }, { $set: { [`channels.${tipo}`]: canal.id } }, { upsert: true });
            require("../../events/messageCreate").invalidate();
            return client.ok(interaction, `Pronto! ${canal} agora é o canal de **${tipo}** 🏡`, { ephemeral: true });
        }
        if (sub === "cargo") {
            const tipo = interaction.options.getString("tipo");
            const cargo = interaction.options.getRole("cargo");
            await Guild.updateOne({ _id: id }, { $set: { [`roles.${tipo}`]: cargo.id } }, { upsert: true });
            return client.ok(interaction, `Pronto! ${cargo} agora é o cargo de **${tipo}** 🏡`, { ephemeral: true });
        }
        if (sub === "github") {
            await interaction.deferReply({ ephemeral: true });
            await github.check(client);
            return client.ok(interaction, "Dei uma olhadinha no GitHub ✨");
        }
        const cfg = (await Guild.findById(id).lean()) || {};
        const ch = (v) => (v ? `<#${v}>` : "—");
        const rl = (v) => (v ? `<@&${v}>` : "—");
        return client.reply(interaction, {
            title: "🏡 Configuração da casa",
            fields: [
                { name: "Boas-vindas", value: ch(cfg.channels?.welcome), inline: true },
                { name: "Projetos", value: ch(cfg.channels?.projects), inline: true },
                { name: "Aniversários", value: ch(cfg.channels?.birthdays), inline: true },
                { name: "Conversa (IA)", value: ch(cfg.channels?.ai), inline: true },
                { name: "Morador", value: rl(cfg.roles?.member), inline: true },
                { name: "Ping de projetos", value: rl(cfg.roles?.projectsPing), inline: true },
            ],
        }, { ephemeral: true });
    },
};
