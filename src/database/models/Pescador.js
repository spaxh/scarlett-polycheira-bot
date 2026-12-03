const { Schema, model } = require("mongoose");

module.exports = model("Pescador", new Schema({
    _id: String, // "<guildId>:<userId>"
    guildId: { type: String, index: true },
    userId: String,
    name: String,
    total: { type: Number, default: 0 },
    points: { type: Number, default: 0, index: true },
    fish: { type: Map, of: Number, default: {} },
    best: { fish: String, kg: Number },
}, { versionKey: false, timestamps: true }));
