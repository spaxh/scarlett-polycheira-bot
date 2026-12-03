const { Schema, model } = require("mongoose");

// Configuração do servidor: quais canais/cargos fazem o quê
module.exports = model("Guild", new Schema({
    _id: String, // id do servidor
    channels: {
        welcome: { type: String, default: null }, // boas-vindas
        projects: { type: String, default: null }, // anúncios do GitHub
        birthdays: { type: String, default: null }, // aniversários
        ai: { type: String, default: null }, // conversa com a Scarlett (IA)
        lofi: { type: String, default: null }, // canal de voz da rádio lofi
        diary: { type: String, default: null }, // diário da Scarlett
    },
    // canais da casa onde a Scarlett pode publicar pela conversa (chave -> id)
    house: { type: Map, of: String, default: {} },
    // mensagens-painel fixas da Scarlett em cada canal (chave -> "canalId/mensagemId")
    panels: { type: Map, of: String, default: {} },
    // cargos de cor que as pessoas escolhem na entrada (ordem de exibição)
    colorRoles: { type: [String], default: [] },
    roles: {
        member: { type: String, default: null }, // cargo dado ao entrar
        projectsPing: { type: String, default: null }, // marcado nos anúncios
    },
}, { versionKey: false }));
