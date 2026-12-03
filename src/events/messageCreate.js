const Guild = require("../database/models/Guild");
const chat = require("../ai/chat");

// canal da IA em cache (o /casa canal muda no banco; recarrega a cada minuto)
let cache = { at: 0, ids: new Set() };
async function aiChannels() {
    if (Date.now() - cache.at > 60000) {
        const list = await Guild.find({ "channels.ai": { $ne: null } }, { "channels.ai": 1 }).lean();
        cache = { at: Date.now(), ids: new Set(list.map((g) => g.channels.ai)) };
    }
    return cache.ids;
}

module.exports = {
    async run(client, message) {
        if (message.author.bot || !message.guild) return;
        if (!(await aiChannels()).has(message.channel.id)) return;
        if (!client.isOwner(message.author.id)) return; // só o dono conversa com ela
        chat.handle(client, message);
    },
    invalidate: () => { cache.at = 0; },
};
