// npm run paineis:montar — painéis fixos da Scarlett: entrada (tour, cor, aniversário, avisos),
// vitrine da oficina, memórias, diário e rádio lofi; cria os cargos de cor e o 🔔 novidades e
// refaz a linha do tempo. Pode rodar de novo: edita o que já existe.
require("dotenv").config({ quiet: true });
const { Client, GatewayIntentBits } = require("discord.js");
const mongoose = require("mongoose");
const Guild = require("../src/database/models/Guild");

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] });
client.config = require("../src/config");
require("../src/handlers/embed")(client);
client.cooldown = () => 0;

(async () => {
    await mongoose.connect(process.env.MONGO_TOKEN, { dbName: process.env.MONGO_DB || "scarlett" });
    await client.login(process.env.DISCORD_TOKEN);
    await new Promise((r) => client.once("clientReady", r));
    const guild = client.guilds.cache.get(process.env.GUILD_ID);
    const cfg = (await Guild.findById(guild.id)) || new Guild({ _id: guild.id });
    const ch = (id) => (id ? guild.channels.cache.get(id) : null);

    // cargos de cor e de novidades
    const entrada = require("../src/paineis/entrada");
    const roles = await guild.roles.fetch();
    const colorIds = [];
    for (const c of entrada.COLORS) {
        let role = roles.find((r) => r.name === c.name);
        if (!role) { role = await guild.roles.create({ name: c.name, colors: { primaryColor: c.color }, permissions: [], reason: "Cores da entrada" }); console.log(`cargo criado: ${c.name}`); }
        colorIds.push(role.id);
    }
    let ping = roles.find((r) => r.name === "🔔 novidades");
    if (!ping) { ping = await guild.roles.create({ name: "🔔 novidades", colors: { primaryColor: 0xf2c38b }, mentionable: true, permissions: [], reason: "Avisos de projetos" }); console.log("cargo criado: 🔔 novidades"); }
    cfg.colorRoles = colorIds;
    cfg.roles.projectsPing = ping.id;
    cfg.channels.birthdays = cfg.channels.welcome; // aniversários dos moradores na entrada
    await cfg.save();

    // tira as apresentações simples antigas (só mensagens da própria Scarlett)
    const OLD = ["🚪 A porta está aberta", "✨ Projetos"];
    for (const id of [cfg.channels.welcome, cfg.house.get("projects")]) {
        const c = ch(id);
        if (!c) continue;
        for (const m of (await c.messages.fetch({ limit: 50 })).values()) {
            if (m.author.id === client.user.id && OLD.includes(m.embeds[0]?.title)) { await m.delete(); console.log(`removido: ${m.embeds[0].title}`); }
        }
    }

    await entrada.publish(client, guild.id, ch(cfg.channels.welcome));
    console.log("painel: entrada");
    const projetos = require("../src/paineis/projetos");
    await projetos.publish(client, guild.id, ch(cfg.house.get("projects")));
    console.log("painel: oficina");
    await require("../src/paineis/memorias").publish(client, guild.id, ch(cfg.house.get("memories")), ch(cfg.channels.diary));
    console.log("painéis: memórias e diário");
    await require("../src/lofi").updatePanel(client, guild.id);
    console.log("painel: lofi");
    await projetos.syncTimeline(client, guild.id, { force: true });

    console.log("Painéis prontos ✨");
    client.destroy();
    process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
