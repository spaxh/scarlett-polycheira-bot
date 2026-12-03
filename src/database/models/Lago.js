const { Schema, model } = require("mongoose");

// A mensagem do lago e o que aconteceu nele hoje
module.exports = model("Lago", new Schema({
    _id: String, // id do servidor
    channelId: String,
    webhookId: String,
    webhookToken: String,
    messageId: String,
    period: { type: String, default: null },
    day: { type: String, default: null },
    today: { type: Number, default: 0 }, // peixes pescados hoje
    noticeId: { type: String, default: null }, // aviso "a pescaria abriu"
    last: { name: String, fish: String, kg: Number, at: Date }, // último grande peixe
}, { versionKey: false }));
