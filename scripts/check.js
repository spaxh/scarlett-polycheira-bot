// npm test — confere sintaxe, carga dos módulos e definição dos comandos (sem Discord nem banco)
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const walk = (d, out = []) => {
    for (const f of fs.readdirSync(d)) {
        const p = path.join(d, f);
        if (fs.statSync(p).isDirectory()) walk(p, out);
        else if (p.endsWith(".js")) out.push(p);
    }
    return out;
};
const problems = [];
const files = walk(path.join(root, "src"));
for (const f of [...files, ...walk(path.join(root, "scripts"))]) {
    try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
    catch (e) { problems.push(`sintaxe ${path.relative(root, f)}: ${String(e.stderr).split("\n")[4] || "erro"}`); }
}
for (const f of files) {
    if (/src[\\/](index|bot)\.js$/.test(f)) continue;
    try { require(f); } catch (e) { problems.push(`carga ${path.relative(root, f)}: ${e.message.split("\n")[0]}`); }
}
const names = new Set();
for (const f of walk(path.join(root, "src", "commands"))) {
    const c = require(f);
    if (!c.data || typeof c.run !== "function") { problems.push(`comando ${f}: falta data/run`); continue; }
    try { c.data.toJSON(); } catch (e) { problems.push(`comando ${c.data.name}: ${e.message}`); }
    if (names.has(c.data.name)) problems.push(`comando duplicado: ${c.data.name}`);
    names.add(c.data.name);
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`OK: ${files.length} arquivos, ${names.size} comandos`);
