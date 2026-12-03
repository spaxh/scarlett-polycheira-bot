// npm run cargos:limpar — apaga todos os cargos do servidor (GUILD_ID) que o bot consegue apagar:
// não mexe em @everyone, em cargos de integração (bots/Booster) nem em membros ou canais.
require("dotenv").config({ quiet: true });
const { REST, Routes } = require("discord.js");

(async () => {
    const guildId = process.env.GUILD_ID;
    if (!guildId) throw new Error("GUILD_ID vazio no .env");
    const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
    const roles = await rest.get(Routes.guildRoles(guildId));
    const me = await rest.get(Routes.guildMember(guildId, process.env.DISCORD_ID));
    const top = Math.max(...roles.filter((r) => me.roles.includes(r.id)).map((r) => r.position));
    for (const role of roles.sort((a, b) => b.position - a.position)) {
        if (role.id === guildId || role.managed) continue;
        if (role.position >= top) { console.log(`pulei ${role.name} (acima do cargo do bot)`); continue; }
        await rest.delete(Routes.guildRole(guildId, role.id), { reason: "Reforma Home" });
        console.log(`apaguei ${role.name}`);
    }
})().catch((e) => { console.error(e.message); process.exit(1); });
