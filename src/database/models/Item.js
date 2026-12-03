const { Schema, model } = require("mongoose");

// Algo guardado pela Scarlett: arquivo (imagem/documento) ou nota de texto
const schema = new Schema({
    _id: Number, // número curto e legível (#12)
    kind: { type: String, enum: ["imagem", "arquivo", "nota"], required: true },
    status: { type: String, enum: ["pendente", "guardado"], default: "pendente" },
    name: { type: String, default: null },
    description: { type: String, default: null },
    tags: { type: [String], default: [] },
    content: { type: String, default: null }, // texto da nota
    file: {
        path: String, // relativo à pasta de armazenamento
        mime: String,
        size: Number,
        original: String, // nome original do anexo
    },
}, { versionKey: false, timestamps: true });

schema.index({ name: "text", description: "text", tags: "text", content: "text" }, { default_language: "portuguese", weights: { name: 5, tags: 4, description: 2, content: 1 } });
schema.index({ status: 1, createdAt: -1 });

module.exports = model("Item", schema);
