// npm run natal:montar — monta a sala de Natal da temporada: canal 🎄・sala (no topo da entrada),
// webhook "Sala de Natal" e a mensagem com a árvore e o botão "Coloque a estrela".
// Rodar de novo só atualiza a mensagem (não duplica). O bot precisa estar rodando para os botões.
require("dotenv").config({ quiet: true });
const fs = require("fs");
const path = require("path");
const { REST, Routes, ChannelType, WebhookClient, EmbedBuilder } = require("discord.js");
const mongoose = require("mongoose");
const Natal = require("../src/database/models/Natal");
const natal = require("../src/natal");

const guildId = process.env.GUILD_ID;
const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
const NAME = "🎄・sala";

// o payload usa client.embed/client.config: um "client" mínimo basta
const client = { config: require("../src/config") };
client.embed = (o) => {
    const e = new EmbedBuilder().setColor(o.color).setTitle(o.title).setDescription(o.desc).setImage(o.image);
    if (o.footer) e.setFooter({ text: o.footer });
    return e;
};

(async () => {
    await mongoose.connect(process.env.MONGO_TOKEN, { dbName: process.env.MONGO_DB || "scarlett" });
    const id = natal.seasonId(guildId);
    let state = await Natal.findById(id);
    const channels = await rest.get(Routes.guildChannels(guildId));

    let channel = channels.find((c) => c.id === state?.channelId) || channels.find((c) => c.name === NAME);
    if (!channel) {
        const entrada = channels.find((c) => c.type === ChannelType.GuildCategory && c.name === "🏡・entrada");
        channel = await rest.post(Routes.guildChannels(guildId), { body: {
            name: NAME, type: ChannelType.GuildText, parent_id: entrada?.id, position: 0,
            topic: "A sala da casa no Natal 🎄 Coloque a estrela, pendure um desejo, toque o sino ✨",
            permission_overwrites: entrada?.permission_overwrites || [],
        } });
        console.log(`canal criado: ${NAME}`);
    }

    // webhook (sempre um que o próprio bot criou: só esses aceitam botões)
    let hook = state?.webhookId && (await rest.get(Routes.webhook(state.webhookId)).catch(() => null));
    if (!hook?.token) {
        const avatar = `data:image/png;base64,${fs.readFileSync(path.join(__dirname, "..", "assets", "natal", "avatar.png")).toString("base64")}`;
        hook = await rest.post(Routes.channelWebhooks(channel.id), { body: { name: "Sala de Natal", avatar } });
        console.log("webhook criado: Sala de Natal");
    }

    if (!state) state = new Natal({ _id: id });
    state.channelId = channel.id;
    state.webhookId = hook.id;
    state.webhookToken = hook.token;

    const wh = new WebhookClient({ id: hook.id, token: hook.token });
    const lit = !!state.star?.by;
    const exists = state.messageId && (await wh.fetchMessage(state.messageId).catch(() => null));
    if (exists) {
        await wh.editMessage(state.messageId, { ...natal.payload(client, state, lit ? "acesa" : "escura"), withComponents: true });
        console.log("mensagem atualizada");
    } else {
        const msg = await wh.send({ ...natal.payload(client, state, lit ? "acesa" : "escura"), withComponents: true });
        state.messageId = msg.id;
        console.log("mensagem publicada");
    }
    state.settled = true;
    await state.save();
    console.log("Sala de Natal pronta 🎄");
    process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
