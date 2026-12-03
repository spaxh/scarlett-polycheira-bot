// npm run quintal:montar — cria o quintal (🎣 lago com webhook, 🎧 call de lofi) e o 📔 diário.
// Pode rodar de novo: reaproveita pelo nome e só publica a mensagem do lago se ela não existir.
require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const { REST, Routes, PermissionFlagsBits: P, ChannelType, WebhookClient, EmbedBuilder } = require("discord.js");
const mongoose = require("mongoose");
const Guild = require("../src/database/models/Guild");
const Lago = require("../src/database/models/Lago");
const lago = require("../src/lago");

const guildId = process.env.GUILD_ID;
const botId = process.env.DISCORD_ID;
const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
const bits = (...f) => f.reduce((a, b) => a | b, 0n).toString();
const BOT = bits(P.ViewChannel, P.SendMessages, P.EmbedLinks, P.AttachFiles, P.ReadMessageHistory, P.ManageMessages, P.ManageWebhooks, P.Connect, P.Speak, P.SetVoiceChannelStatus);
const readOnly = [
    { id: guildId, type: 0, allow: bits(P.ViewChannel, P.ReadMessageHistory, P.AddReactions), deny: bits(P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads, P.SendMessagesInThreads, P.SendPolls) },
    { id: botId, type: 1, allow: BOT },
];
const listenOnly = [
    { id: guildId, type: 0, allow: bits(P.ViewChannel, P.Connect), deny: bits(P.Speak, P.Stream, P.UseSoundboard, P.UseExternalSounds, P.SendMessages, P.SendVoiceMessages) },
    { id: botId, type: 1, allow: BOT },
];

const client = { config: require("../src/config") };
client.embed = (o) => {
    const e = new EmbedBuilder().setColor(o.color).setTitle(o.title).setDescription(o.desc).setImage(o.image);
    if (o.footer) e.setFooter({ text: o.footer });
    return e;
};

(async () => {
    await mongoose.connect(process.env.MONGO_TOKEN, { dbName: process.env.MONGO_DB || "scarlett" });
    const channels = await rest.get(Routes.guildChannels(guildId));
    const find = (name, type) => channels.find((c) => c.name === name && c.type === type);
    const ensure = async (name, type, body) => {
        let c = find(name, type);
        if (c) { await rest.patch(Routes.channel(c.id), { body }); console.log(`ajustado: ${name}`); }
        else { c = await rest.post(Routes.guildChannels(guildId), { body: { name, type, ...body } }); channels.push(c); console.log(`criado: ${name}`); }
        return c;
    };

    const quintal = await ensure("🌳・quintal", ChannelType.GuildCategory, { permission_overwrites: readOnly });
    const lagoCh = await ensure("🎣・lago", ChannelType.GuildText, { parent_id: quintal.id, permission_overwrites: readOnly, topic: "A pescaria abre todo fim de tarde, das 16h às 19h 🎣" });
    const lofiCh = await ensure("🎧・lofi", ChannelType.GuildVoice, { parent_id: quintal.id, permission_overwrites: listenOnly, bitrate: 96000 });
    const memorial = find("🕯️・memorial", ChannelType.GuildCategory);
    const diario = await ensure("📔・diario", ChannelType.GuildText, { parent_id: memorial?.id, permission_overwrites: readOnly, topic: "Todo fim de dia a Scarlett escreve aqui como foi o dia na casa 🕯️" });

    const cfg = (await Guild.findById(guildId)) || new Guild({ _id: guildId });
    cfg.channels.lofi = lofiCh.id;
    cfg.channels.diary = diario.id;
    cfg.house.set("diary", diario.id);
    await cfg.save();

    let doc = await Lago.findById(guildId);
    let hook = doc?.webhookId && (await rest.get(Routes.webhook(doc.webhookId)).catch(() => null));
    if (!hook?.token) {
        const avatar = `data:image/png;base64,${fs.readFileSync(path.join(__dirname, "..", "assets", "lago", "avatar.png")).toString("base64")}`;
        hook = await rest.post(Routes.channelWebhooks(lagoCh.id), { body: { name: "Lago", avatar } });
        console.log("webhook criado: Lago");
    }
    if (!doc) doc = new Lago({ _id: guildId });
    doc.channelId = lagoCh.id;
    doc.webhookId = hook.id;
    doc.webhookToken = hook.token;
    const wh = new WebhookClient({ id: hook.id, token: hook.token });
    if (!doc.messageId || !(await wh.fetchMessage(doc.messageId).catch(() => null))) {
        const { period, ...payload } = lago.view(client, doc);
        const msg = await wh.send({ ...payload, files: [{ attachment: path.join(__dirname, "..", "assets", "lago", `lago-${period}.gif`), name: "lago.gif" }], withComponents: true });
        doc.messageId = msg.id;
        doc.period = period;
        console.log("mensagem do lago publicada");
    }
    await doc.save();
    console.log("Quintal pronto 🌳");
    process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
