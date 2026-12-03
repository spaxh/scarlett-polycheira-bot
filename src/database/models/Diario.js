const { Schema, model } = require("mongoose");

// Uma página do diário da Scarlett por dia
module.exports = model("Diario", new Schema({
    _id: String, // "<guildId>:<AAAA-M-D>"
    guildId: String,
    text: String,
    messageId: String,
}, { versionKey: false, timestamps: true }));
