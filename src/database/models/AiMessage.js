const { Schema, model } = require("mongoose");

// Histórico da conversa no canal da Scarlett (só texto; imagens viram uma marcação)
module.exports = model("AiMessage", new Schema({
    role: { type: String, enum: ["user", "model"], required: true },
    text: { type: String, required: true },
}, { versionKey: false, timestamps: true }));
