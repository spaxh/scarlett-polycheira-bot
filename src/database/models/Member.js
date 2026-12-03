const { Schema, model } = require("mongoose");

// Um morador da casa
const schema = new Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    bio: { type: String, default: null, maxlength: 200 },
    birthday: { day: Number, month: Number }, // sem ano, de propósito
    hearts: { type: Number, default: 0 }, // carinhos recebidos
    given: { type: Number, default: 0 }, // carinhos dados
    lastDaily: { type: Date, default: null }, // último /carinho diario
    streak: { type: Number, default: 0 },
}, { versionKey: false, timestamps: true });

schema.index({ guildId: 1, userId: 1 }, { unique: true });
schema.index({ guildId: 1, hearts: -1 });

schema.statics.get = function (guildId, userId) {
    return this.findOneAndUpdate({ guildId, userId }, { $setOnInsert: { guildId, userId } }, { upsert: true, new: true });
};

module.exports = model("Member", schema);
