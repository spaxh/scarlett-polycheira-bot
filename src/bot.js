const fs = require("fs");
const path = require("path");
const { Client, GatewayIntentBits, Partials, Collection } = require("discord.js");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates, // lofi: saber quem está na call
        GatewayIntentBits.MessageContent, // privilegiada: ligar no Developer Portal
    ],
    partials: [Partials.GuildMember, Partials.Message, Partials.Reaction, Partials.User],
    allowedMentions: { parse: ["users"], repliedUser: true },
});

client.config = require("./config");
client.commands = new Collection();

// Cada arquivo de src/handlers é uma função (client) => {...} que pendura helpers em client.*
const handlers = path.join(__dirname, "handlers");
for (const file of fs.readdirSync(handlers).filter((f) => f.endsWith(".js")).sort()) {
    require(path.join(handlers, file))(client);
}

require("./database/connect")()
    .then(() => client.login(process.env.DISCORD_TOKEN))
    .catch((e) => {
        console.error("Não consegui ligar:", e.message);
        process.exit(1);
    });

module.exports = client;
