// Logs com horário no terminal e em logs/AAAA-MM-DD.log
const fs = require("fs");
const path = require("path");
const util = require("util");

const dir = path.join(__dirname, "..", "..", "logs");

function install() {
    fs.mkdirSync(dir, { recursive: true });
    for (const level of ["log", "info", "warn", "error"]) {
        const original = console[level].bind(console);
        console[level] = (...args) => {
            const now = new Date();
            const line = `[${now.toLocaleTimeString("pt-BR")}] ${level === "log" ? "" : `${level.toUpperCase()} `}${util.format(...args)}`;
            original(line);
            const file = path.join(dir, `${now.toISOString().slice(0, 10)}.log`);
            fs.appendFile(file, line + "\n", () => {});
        };
    }
}

module.exports = { install };
