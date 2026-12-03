// Carrega src/commands/<categoria>/<nome>.js e registra os comandos de barra.
// Cada comando: module.exports = { data: SlashCommandBuilder, run(client, interaction), owner?, cooldown? }
const fs = require("fs");
const path = require("path");
const { REST, Routes, InteractionContextType } = require("discord.js");

module.exports = (client) => {
    const root = path.join(__dirname, "..", "commands");
    for (const category of fs.readdirSync(root)) {
        const dir = path.join(root, category);
        if (!fs.statSync(dir).isDirectory()) continue;
        for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
            const command = require(path.join(dir, file));
            command.category = category;
            command.data.setContexts(InteractionContextType.Guild);
            client.commands.set(command.data.name, command);
        }
    }

    client.deployCommands = async () => {
        const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
        // A Scarlett é só conversa: sem SLASH_COMMANDS=true, nenhum comando de barra aparece
        // (registrar uma lista vazia também apaga os que já existiam no Discord)
        const body = client.config.slashCommands ? client.commands.map((c) => c.data.toJSON()) : [];
        const { id, guildId } = client.config;
        const route = guildId ? Routes.applicationGuildCommands(id, guildId) : Routes.applicationCommands(id);
        await rest.put(route, { body });
        // com GUILD_ID, limpa os globais antigos para não aparecerem duplicados
        if (guildId) await rest.put(Routes.applicationCommands(id), { body: [] });
        console.log(`${body.length} comandos registrados${guildId ? " no Home" : " globalmente"}`);
    };

    client.isOwner = (userId) => client.config.owners.includes(userId);

    // Cooldown simples em memória: comando:usuário -> timestamp
    const cooldowns = new Map();
    client.cooldown = (name, userId, seconds) => {
        const key = `${name}:${userId}`;
        const until = cooldowns.get(key) || 0;
        if (until > Date.now()) return Math.ceil((until - Date.now()) / 1000);
        cooldowns.set(key, Date.now() + seconds * 1000);
        return 0;
    };
};
