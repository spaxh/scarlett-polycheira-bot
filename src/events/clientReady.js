const github = require("../services/github");
const birthdays = require("../services/birthdays");
const cleaner = require("../services/cleaner");
const sala = require("../sala");
const lago = require("../lago");
const lofi = require("../lofi");

module.exports = {
    once: true,
    async run(client) {
        console.log(`Scarlett acordou como ${client.user.tag} 💗 (${client.guilds.cache.size} servidor(es))`);
        await client.deployCommands().catch((e) => console.error("Falha ao registrar comandos:", e.message));

        require("../rotina").start(client);

        github.start(client);
        birthdays.start(client);
        cleaner.start(client);
        sala.start(client);
        lago.start(client);
        require("../paineis/projetos").start(client);
        require("../paineis/memorias").start(client);
        lofi.start(client).catch((e) => console.warn("Lofi:", e.message));
    },
};
