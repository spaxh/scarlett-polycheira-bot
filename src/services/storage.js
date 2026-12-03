// Arquivos guardados no disco (os links de anexo do Discord expiram).
// Pasta: STORAGE_DIR ou data/arquivos, organizada por mês.
const fs = require("fs");
const path = require("path");

const root = path.resolve(process.env.STORAGE_DIR || path.join(__dirname, "..", "..", "data", "arquivos"));

const safe = (name) => name.normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-80) || "arquivo";

module.exports = {
    root,
    abs: (rel) => path.join(root, rel),

    async download(url, id, originalName) {
        const month = new Date().toISOString().slice(0, 7);
        const rel = path.join(month, `${id}-${safe(originalName)}`);
        fs.mkdirSync(path.join(root, month), { recursive: true });
        const res = await fetch(url);
        if (!res.ok) throw new Error(`download ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        await fs.promises.writeFile(path.join(root, rel), buf);
        return { rel, buf };
    },

    remove: (rel) => fs.promises.rm(path.join(root, rel), { force: true }),
};
