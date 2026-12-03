const { Schema, model } = require("mongoose");

// O que já foi anunciado (repositórios e releases), para não repetir depois de reiniciar
module.exports = model("GithubSeen", new Schema({
    _id: String, // "repo:<id>" ou "release:<id>"
    at: { type: Date, default: Date.now },
}, { versionKey: false }));
