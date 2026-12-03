// Mensagens-painel: uma mensagem fixa da Scarlett por canal, que ela edita quando algo muda.
const Guild = require("../database/models/Guild");

async function get(client, guildId, key) {
    const cfg = await Guild.findById(guildId).lean();
    const ref = cfg?.panels?.[key];
    if (!ref) return null;
    const [channelId, messageId] = ref.split("/");
    const channel = client.channels.cache.get(channelId);
    const message = channel && (await channel.messages.fetch(messageId).catch(() => null));
    return message ? { channel, message } : null;
}

// publica (e fixa) ou edita o painel
async function upsert(client, guildId, key, channel, payload) {
    const found = await get(client, guildId, key);
    if (found) {
        await found.message.edit(payload);
        return found.message;
    }
    const message = await channel.send(payload);
    await message.pin().catch(() => {});
    await Guild.updateOne({ _id: guildId }, { $set: { [`panels.${key}`]: `${channel.id}/${message.id}` } }, { upsert: true });
    return message;
}

module.exports = { get, upsert };
