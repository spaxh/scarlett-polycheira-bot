// Ponto de entrada. Um único processo: o Home é um servidor só, sharding não faz falta.
require("dotenv").config({ quiet: true });
require("./utils/logger").install();

const missing = ["DISCORD_TOKEN", "DISCORD_ID", "MONGO_TOKEN"].filter((k) => !process.env[k]);
if (missing.length) {
    console.error(`Faltando no .env: ${missing.join(", ")}`);
    process.exit(1);
}

process.on("unhandledRejection", (e) => console.error("[unhandledRejection]", e));
process.on("uncaughtException", (e) => console.error("[uncaughtException]", e));

const client = require("./bot");

// desligar com calma: sai da call antes (o systemd manda SIGTERM)
for (const sig of ["SIGTERM", "SIGINT"]) {
    process.on(sig, () => {
        try { require("./lofi").stopAll(); } catch { /* nada tocando */ }
        client.destroy().finally(() => process.exit(0));
    });
}
