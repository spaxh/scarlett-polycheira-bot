const { Schema, model } = require("mongoose");

// Estado de uma data especial numa temporada: contadores, pontuações e recadinhos
module.exports = model("Evento", new Schema({
    _id: String, // "<guildId>:<estacao>:<ano>"
    counters: { type: Map, of: Number, default: {} },
    scores: { type: Map, of: Number, default: {} }, // userId -> pontos
    names: { type: Map, of: String, default: {} }, // userId -> nome mostrado
    entries: [{ _id: false, userId: String, name: String, text: String, at: Date }],
}, { versionKey: false }));
