// Tudo que pode sair do lago. peso em kg [min, max]; "sazonal" só aparece naquela data.
const RARIDADES = {
    comum: { nome: "comum", cor: "⚪", pontos: 1, peso: 55 },
    incomum: { nome: "incomum", cor: "🟢", pontos: 3, peso: 27 },
    raro: { nome: "raro", cor: "🔵", pontos: 8, peso: 12 },
    epico: { nome: "épico", cor: "🟣", pontos: 20, peso: 4.5 },
    lendario: { nome: "lendário", cor: "🟡", pontos: 60, peso: 1.5 },
};

const PEIXES = [
    { id: "lambari", nome: "Lambari", emoji: "🐟", raridade: "comum", kg: [0.05, 0.2] },
    { id: "tilapia", nome: "Tilápia", emoji: "🐟", raridade: "comum", kg: [0.3, 1.5] },
    { id: "piaba", nome: "Piaba", emoji: "🐟", raridade: "comum", kg: [0.02, 0.1] },
    { id: "carpa", nome: "Carpa", emoji: "🐟", raridade: "comum", kg: [1, 4] },
    { id: "bota", nome: "Bota velha", emoji: "👢", raridade: "comum", kg: [0.4, 0.9], lixo: true },
    { id: "meia", nome: "Meia do Biscoito", emoji: "🧦", raridade: "comum", kg: [0.01, 0.03], lixo: true },
    { id: "tucunare", nome: "Tucunaré", emoji: "🐠", raridade: "incomum", kg: [1, 5] },
    { id: "traira", nome: "Traíra", emoji: "🐠", raridade: "incomum", kg: [0.5, 3] },
    { id: "pacu", nome: "Pacu", emoji: "🐠", raridade: "incomum", kg: [1, 6] },
    { id: "bagre", nome: "Bagre", emoji: "🐡", raridade: "incomum", kg: [0.8, 4] },
    { id: "dourado", nome: "Dourado", emoji: "✨", raridade: "raro", kg: [3, 12] },
    { id: "pintado", nome: "Pintado", emoji: "🐠", raridade: "raro", kg: [4, 20] },
    { id: "tambaqui", nome: "Tambaqui", emoji: "🐠", raridade: "raro", kg: [5, 25] },
    { id: "garrafa", nome: "Carta numa garrafa", emoji: "💌", raridade: "raro", kg: [0.3, 0.5], lixo: true, carta: true },
    { id: "pirarucu", nome: "Pirarucu", emoji: "🐉", raridade: "epico", kg: [30, 120] },
    { id: "peixelua", nome: "Peixe-lua", emoji: "🌙", raridade: "epico", kg: [10, 40] },
    { id: "carpadourada", nome: "Carpa Dourada da Scarlett", emoji: "👑", raridade: "lendario", kg: [7, 9] },
    { id: "estrela", nome: "Peixe Estrela-Cadente", emoji: "🌠", raridade: "lendario", kg: [0.5, 1] },
    // das datas especiais
    { id: "rena", nome: "Peixe-rena", emoji: "🦌", raridade: "raro", kg: [2, 6], sazonal: "natal" },
    { id: "chocolate", nome: "Peixe de chocolate", emoji: "🍫", raridade: "raro", kg: [0.2, 0.8], sazonal: "pascoa" },
    { id: "bolo", nome: "Peixe-bolo", emoji: "🎂", raridade: "raro", kg: [1, 3], sazonal: "aniversario" },
    { id: "pipoca", nome: "Peixe-pipoca", emoji: "🍿", raridade: "raro", kg: [0.1, 0.4], sazonal: "junina" },
    { id: "fantasma", nome: "Peixe-fantasma", emoji: "👻", raridade: "raro", kg: [0, 0.01], sazonal: "halloween" },
];

const CARTAS = [
    "“Quem encontrar esta carta: você é muito querido(a) aqui. Volte sempre.” — S.",
    "“Hoje o pôr do sol estava lindo. Espero que o seu dia também tenha sido.” 🌇",
    "“O Biscoito come escondido os biscoitos da lata azul. Não conta pra ninguém.” 🐈",
    "“Um dia essa casa vai estar cheia de gente boa. Já está, né?” 💗",
    "“Se você está lendo isso, beba água e respire fundo.” 🌷",
];

module.exports = { RARIDADES, PEIXES, CARTAS, byId: Object.fromEntries(PEIXES.map((p) => [p.id, p])) };
