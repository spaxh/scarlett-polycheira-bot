const { Schema, model } = require("mongoose");

// Onde a sala mora (canal, webhook, mensagem) e o que ela está mostrando agora
module.exports = model("Sala", new Schema({
    _id: String, // id do servidor
    channelId: String,
    webhookId: String,
    webhookToken: String,
    messageId: String,
    season: { type: String, default: null }, // estação mostrada
    period: { type: String, default: null }, // dia | tarde | noite mostrado
    day: { type: String, default: null }, // dia em que o texto foi atualizado
    icon: { type: String, default: null }, // estação do ícone do servidor
    look: { type: String, default: null }, // estação do avatar/banner da Scarlett
}, { versionKey: false }));
