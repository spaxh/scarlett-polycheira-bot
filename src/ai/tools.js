// Ferramentas que a IA pode chamar para mexer no arquivo da casa.
const fs = require("fs");
const { AttachmentBuilder } = require("discord.js");
const Item = require("../database/models/Item");
const Guild = require("../database/models/Guild");
const Natal = require("../database/models/Natal");
const Counter = require("../database/models/Counter");
const storage = require("../services/storage");

const tags = { type: "array", items: { type: "string" }, description: "Etiquetas curtas em minúsculas" };

const declarations = [
    {
        name: "guardar_arquivo",
        description: "Confirma e identifica um arquivo pendente (imagem/documento já recebido) depois que o dono disse como quer guardar.",
        parameters: { type: "object", properties: {
            id: { type: "integer", description: "Número do item pendente" },
            nome: { type: "string", description: "Nome curto para achar depois" },
            descricao: { type: "string", description: "Descrição detalhada do conteúdo (o que você vê + o que o dono contou), para facilitar a busca" },
            etiquetas: tags,
        }, required: ["id", "nome", "descricao"] },
    },
    {
        name: "guardar_nota",
        description: "Guarda um texto, ideia, link ou informação que o dono pediu para lembrar.",
        parameters: { type: "object", properties: {
            nome: { type: "string" },
            conteudo: { type: "string", description: "O texto a guardar, completo e fiel" },
            etiquetas: tags,
        }, required: ["nome", "conteudo"] },
    },
    {
        name: "buscar",
        description: "Procura no arquivo da casa por palavras (nome, descrição, etiquetas, conteúdo). Use antes de enviar algo que o dono pediu.",
        parameters: { type: "object", properties: {
            consulta: { type: "string", description: "Palavras-chave" },
            tipo: { type: "string", enum: ["imagem", "arquivo", "nota"] },
        }, required: ["consulta"] },
    },
    {
        name: "listar",
        description: "Lista os itens mais recentes, ou só os pendentes (recebidos mas ainda não identificados).",
        parameters: { type: "object", properties: {
            pendentes: { type: "boolean" },
            quantidade: { type: "integer", description: "Até 25 (padrão 10)" },
        } },
    },
    {
        name: "enviar",
        description: "Envia no canal os itens pedidos (arquivos originais ou o texto das notas).",
        parameters: { type: "object", properties: { ids: { type: "array", items: { type: "integer" } } }, required: ["ids"] },
    },
    {
        name: "editar",
        description: "Muda nome, descrição ou etiquetas de um item.",
        parameters: { type: "object", properties: {
            id: { type: "integer" }, nome: { type: "string" }, descricao: { type: "string" }, etiquetas: tags,
        }, required: ["id"] },
    },
    {
        name: "publicar",
        description: "Publica uma mensagem (embed bonito) num canal público da casa, em nome da Scarlett. Pode anexar itens guardados (ex.: uma foto) pelos ids.",
        parameters: { type: "object", properties: {
            canal: { type: "string", enum: ["memorias", "projetos", "linha-do-tempo", "sobre-a-casa", "boas-vindas"] },
            titulo: { type: "string" },
            texto: { type: "string", description: "Texto final, exatamente como vai aparecer" },
            anexos: { type: "array", items: { type: "integer" }, description: "Ids de imagens/arquivos guardados para anexar" },
        }, required: ["canal", "texto"] },
    },
    {
        name: "natal",
        description: "Mostra como está a sala de Natal: quem colocou a estrela e os desejos que as pessoas penduraram na árvore.",
        parameters: { type: "object", properties: {} },
    },
    {
        name: "previa_boas_vindas",
        description: "Mostra aqui no chat como fica a mensagem de boas-vindas (com o cartão), usando o próprio dono como exemplo.",
        parameters: { type: "object", properties: {} },
    },
    {
        name: "estado_da_casa",
        description: "Retrato da casa agora: hora, data especial e quanto falta para a próxima, quem chegou nas últimas 24h, contadores e recados da sala (ex.: parabéns no aniversário), Natal, pescaria (peixes de hoje, último grande peixe, melhores pescadores) e se o lofi está tocando.",
        parameters: { type: "object", properties: {} },
    },
    {
        name: "escrever_diario",
        description: "Escreve agora a página de hoje do diário da Scarlett no canal 📔・diario (normalmente sai sozinha às 21h). Use só se ele pedir.",
        parameters: { type: "object", properties: {} },
    },
    {
        name: "apagar",
        description: "Apaga um item para sempre (inclusive o arquivo). SÓ chame depois de o dono confirmar explicitamente naquela conversa.",
        parameters: { type: "object", properties: { id: { type: "integer" } }, required: ["id"] },
    },
];

const summary = (i) => ({
    id: i._id, tipo: i.kind, status: i.status, nome: i.name || i.file?.original, descricao: i.description,
    etiquetas: i.tags, data: i.createdAt?.toISOString().slice(0, 10),
    ...(i.kind === "nota" ? { conteudo: i.content?.slice(0, 300) } : {}),
});
const cleanTags = (t) => [...new Set((t || []).map((s) => String(s).toLowerCase().trim()).filter(Boolean))].slice(0, 15);

const handlers = {
    async guardar_arquivo({ id, nome, descricao, etiquetas }) {
        const item = await Item.findByIdAndUpdate(id, { name: nome, description: descricao, tags: cleanTags(etiquetas), status: "guardado" }, { new: true });
        return item ? { ok: true, item: summary(item) } : { erro: `item #${id} não existe` };
    },
    async guardar_nota({ nome, conteudo, etiquetas }) {
        const item = await Item.create({ _id: await Counter.next("item"), kind: "nota", status: "guardado", name: nome, content: conteudo, tags: cleanTags(etiquetas) });
        return { ok: true, item: summary(item) };
    },
    async buscar({ consulta, tipo }) {
        const filter = tipo ? { kind: tipo } : {};
        let found = await Item.find({ ...filter, $text: { $search: consulta } }, { score: { $meta: "textScore" } })
            .sort({ score: { $meta: "textScore" } }).limit(10).lean();
        if (!found.length) {
            const words = consulta.split(/\s+/).filter((w) => w.length > 2).map((w) => new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"));
            if (words.length) found = await Item.find({ ...filter, $or: words.flatMap((r) => [{ name: r }, { description: r }, { tags: r }, { content: r }, { "file.original": r }]) }).sort({ createdAt: -1 }).limit(10).lean();
        }
        return { resultados: found.map(summary) };
    },
    async listar({ pendentes, quantidade }) {
        const items = await Item.find(pendentes ? { status: "pendente" } : {}).sort({ createdAt: -1 }).limit(Math.min(quantidade || 10, 25)).lean();
        return { itens: items.map(summary) };
    },
    async enviar({ ids }, ctx) {
        const items = await Item.find({ _id: { $in: (ids || []).slice(0, 10) } }).lean();
        const files = [];
        const notes = [];
        for (const i of items) {
            if (i.kind === "nota") notes.push(`📝 **#${i._id} ${i.name}**\n${i.content}`);
            else if (i.file?.path && fs.existsSync(storage.abs(i.file.path))) files.push(new AttachmentBuilder(storage.abs(i.file.path), { name: i.file.original }));
        }
        for (const n of notes) await ctx.send(n);
        if (files.length) await ctx.channel.send({ files });
        return { enviados: items.map((i) => i._id), faltando: ids.filter((id) => !items.some((i) => i._id === id)) };
    },
    async editar({ id, nome, descricao, etiquetas }) {
        const set = {};
        if (nome) set.name = nome;
        if (descricao) set.description = descricao;
        if (etiquetas) set.tags = cleanTags(etiquetas);
        const item = await Item.findByIdAndUpdate(id, set, { new: true });
        return item ? { ok: true, item: summary(item) } : { erro: `item #${id} não existe` };
    },
    async publicar({ canal, titulo, texto, anexos }, ctx) {
        const key = { memorias: "memories", projetos: "projects", "linha-do-tempo": "timeline", "sobre-a-casa": "about", "boas-vindas": "welcome" }[canal];
        const cfg = await Guild.findById(ctx.channel.guild?.id || ctx.client.config.guildId);
        const id = cfg?.house?.get(key);
        const target = id && ctx.client.channels.cache.get(id);
        if (!target) return { erro: `o canal ${canal} não está configurado (rode npm run casa:montar)` };
        const items = anexos?.length ? await Item.find({ _id: { $in: anexos }, kind: { $ne: "nota" } }).lean() : [];
        const present = items.filter((i) => fs.existsSync(storage.abs(i.file.path)));
        const files = present.map((i) => new AttachmentBuilder(storage.abs(i.file.path), { name: i.file.original }));
        const embed = ctx.client.embed({ title: titulo, desc: texto.slice(0, 4000), color: ctx.client.config.colors.warm, timestamp: true });
        const image = present.find((i) => i.kind === "imagem");
        if (image) embed.setImage(`attachment://${image.file.original}`);
        const msg = await target.send({ embeds: [embed], files });
        return { ok: true, link: msg.url };
    },
    async natal(_, ctx) {
        const { seasonId } = require("../natal");
        const s = await Natal.findById(seasonId(ctx.channel.guild?.id || ctx.client.config.guildId)).lean();
        if (!s) return { erro: "a sala de Natal desta temporada ainda não foi montada (npm run natal:montar)" };
        return { estrela: s.star?.by ? { por: s.star.name, quando: s.star.at } : null, desejos: s.wishes.map((w) => ({ de: w.name, desejo: w.text, quando: w.at })) };
    },
    async previa_boas_vindas(_, ctx) {
        const member = ctx.member || (await ctx.channel.guild?.members.fetch(ctx.userId).catch(() => null));
        if (!member) return { erro: "não achei você no servidor" };
        await ctx.channel.send(await require("../boasvindas").message(ctx.client, member, { preview: true }));
        return { ok: true, enviado: "prévia mostrada no chat" };
    },
    async estado_da_casa(_, ctx) {
        return require("../rotina/estado")(ctx.client, ctx.channel.guild?.id || ctx.client.config.guildId);
    },
    async escrever_diario(_, ctx) {
        const text = await require("../rotina").writeDiary(ctx.client, ctx.channel.guild?.id || ctx.client.config.guildId, { force: true });
        return text ? { ok: true, texto: text } : { erro: "o canal do diário não está configurado (npm run quintal:montar)" };
    },
    async apagar({ id }) {
        const item = await Item.findByIdAndDelete(id);
        if (!item) return { erro: `item #${id} não existe` };
        if (item.file?.path) await storage.remove(item.file.path);
        return { ok: true, apagado: id };
    },
};

async function run(name, args, ctx) {
    const fn = handlers[name];
    if (!fn) return { erro: `ferramenta ${name} não existe` };
    try { return await fn(args || {}, ctx); } catch (e) { console.error(`[ferramenta ${name}]`, e); return { erro: e.message }; }
}

module.exports = { declarations, run };
