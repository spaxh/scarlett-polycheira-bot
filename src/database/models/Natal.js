const { Schema, model } = require("mongoose");

// Uma temporada de Natal da sala (de dezembro até o Dia de Reis)
module.exports = model("Natal", new Schema({
    _id: String, // "<guildId>:<ano>"
    channelId: String,
    webhookId: String,
    webhookToken: String,
    messageId: String,
    star: { by: { type: String, default: null }, name: String, at: Date },
    settled: { type: Boolean, default: false }, // já trocou a animação da estrela pela sala acesa
    day: { type: String, default: null }, // último dia em que a contagem foi atualizada
    wishes: [{ _id: false, userId: String, name: String, text: String, at: Date }],
}, { versionKey: false }));
