// Carrega src/events/<evento>.js (nome do arquivo = nome do evento do discord.js)
const fs = require("fs");
const path = require("path");

module.exports = (client) => {
    const dir = path.join(__dirname, "..", "events");
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
        const event = require(path.join(dir, file));
        const name = file.slice(0, -3);
        const run = (...args) => Promise.resolve(event.run(client, ...args)).catch((e) => console.error(`[evento ${name}]`, e));
        if (event.once) client.once(name, run);
        else client.on(name, run);
    }
};
