const { ButtonStyle } = require("discord.js");
const { pick } = require("../../persona");
const b = require("../base");

const PULO = [
    "🔥 Você pulou a fogueira com estilo! Anarriê! 💃",
    "🔥 Pulou… e quase deixou o chapéu de palha cair 👒",
    "🔥 Pulo perfeito! O Biscoito aplaudiu (com o rabo) 🐈",
    "🔥 Você pulou de mãos dadas com a Scarlett! Olha a cobra! É mentira! 🐍",
];
const COMIDA = ["🌽 Uma pamonha quentinha pra você!", "🥜 Paçoca! Cuidado que esfarela", "🍚 Canjica com canela por cima 💗", "🍬 Pé de moleque crocante!", "🌽 Milho cozido com manteiga 🧈", "🍿 Pipoca doce no saquinho de papel!"];

module.exports = {
    deco: "junina",
    async view(client, ctx) {
        const ev = await b.evento(ctx);
        return {
            title: "🔥 Arraiá da casa!",
            desc: ["Bandeirinhas no teto, milho na lareira e o fogo bem forte 🌽", "Pega o chapéu de palha e vem dançar quadrilha! Anarriê! 💃", "", `🔥 A fogueira já foi pulada **${b.counter(ev, "pulos")}** vezes`, `🌽 ${b.plural(b.counter(ev, "comidas"), "comidinha servida", "comidinhas servidas")}`].join("\n"),
            color: 0xf2a541,
            gif: b.gif("junina", ctx.period),
            buttons: [b.button("junina", "pular", "Pular a fogueira", "🔥", ButtonStyle.Danger), b.button("junina", "comida", "Pegar uma comidinha", "🌽")],
        };
    },
    actions: {
        async pular(client, i, ctx) { await b.inc(ctx, "pulos"); return { reply: pick(PULO), refresh: true }; },
        async comida(client, i, ctx) { await b.inc(ctx, "comidas"); return { reply: pick(COMIDA), refresh: true }; },
    },
};
