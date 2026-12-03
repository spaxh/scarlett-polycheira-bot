// Conversa no canal da Scarlett: recebe a mensagem, guarda anexos como pendentes,
// chama a IA com as ferramentas e responde.
const gemini = require("./gemini");
const tools = require("./tools");
const prompt = require("./prompt");
const Item = require("../database/models/Item");
const Counter = require("../database/models/Counter");
const AiMessage = require("../database/models/AiMessage");
const storage = require("../services/storage");

const HISTORY = 30;
const MAX_STEPS = 6;
const INLINE_MAX = 15 * 1024 * 1024; // limite prático para mandar o arquivo inline à IA
const SEES = (mime) => /^image\/(png|jpe?g|webp|heic|heif|gif)$/.test(mime) || mime === "application/pdf";

const split = (text, size = 1900) => {
    const out = [];
    let rest = text;
    while (rest.length > size) {
        let cut = rest.lastIndexOf("\n", size);
        if (cut < size / 2) cut = size;
        out.push(rest.slice(0, cut));
        rest = rest.slice(cut);
    }
    if (rest.trim()) out.push(rest);
    return out;
};

// fila por canal: uma mensagem por vez, na ordem
let queue = Promise.resolve();

async function handle(client, message) {
    const send = async (text) => { for (const part of split(text)) await message.channel.send({ content: part, allowedMentions: { parse: [] } }); };

    if (!gemini.enabled()) return send("Ai… ainda não tenho meu cérebro 🥺 Falta a `GEMINI_API_KEY` no `.env`.");

    const typing = setInterval(() => message.channel.sendTyping().catch(() => {}), 8000);
    message.channel.sendTyping().catch(() => {});
    try {
        // 1) anexos: baixa e salva como pendente
        const parts = [];
        const marks = [];
        for (const att of message.attachments.values()) {
            const id = await Counter.next("item");
            const mime = att.contentType?.split(";")[0] || "application/octet-stream";
            const { rel, buf } = await storage.download(att.url, id, att.name);
            await Item.create({ _id: id, kind: mime.startsWith("image/") ? "imagem" : "arquivo", file: { path: rel, mime, size: att.size, original: att.name } });
            marks.push(`[arquivo recebido e salvo como PENDENTE #${id}: ${att.name} (${mime}, ${Math.round(att.size / 1024)} KB)]`);
            if (SEES(mime) && buf.length <= INLINE_MAX) parts.push({ inlineData: { mimeType: mime, data: buf.toString("base64") } });
        }
        const userText = [message.content, ...marks].filter(Boolean).join("\n") || "(mensagem vazia)";
        parts.unshift({ text: userText });

        // 2) histórico + mensagem atual
        const history = (await AiMessage.find().sort({ createdAt: -1 }).limit(HISTORY).lean()).reverse();
        while (history.length && history[0].role !== "user") history.shift(); // a conversa tem que começar pelo usuário
        const contents = history.map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
        contents.push({ role: "user", parts });

        // 3) laço de ferramentas
        const ctx = { client, channel: message.channel, send, member: message.member, userId: message.author.id };
        let answer = "";
        let model = null; // o primeiro modelo que responder segue até o fim da mensagem
        for (let step = 0; step < MAX_STEPS; step++) {
            const out = await gemini.generate({ system: prompt(message.author.displayName), contents, tools: tools.declarations }, model);
            model = out.model;
            const reply = out.content;
            contents.push(reply);
            const calls = reply.parts.filter((p) => p.functionCall);
            answer = reply.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join("").trim();
            if (!calls.length) break;
            const responses = [];
            for (const { functionCall } of calls) {
                const result = await tools.run(functionCall.name, functionCall.args, ctx);
                console.log(`IA chamou ${functionCall.name}`, JSON.stringify(functionCall.args).slice(0, 200));
                responses.push({ functionResponse: { name: functionCall.name, response: { result } } });
            }
            contents.push({ role: "user", parts: responses });
        }
        if (!answer) answer = "Prontinho 💗";

        await AiMessage.insertMany([{ role: "user", text: userText }, { role: "model", text: answer }]);
        await send(answer);
    } catch (e) {
        console.error("[IA]", e);
        await send(`Ai, me enrolei aqui 🥺 (${e.message.slice(0, 300)})`);
    } finally {
        clearInterval(typing);
    }
}

module.exports = {
    handle: (client, message) => (queue = queue.then(() => handle(client, message)).catch(() => {})),
};
