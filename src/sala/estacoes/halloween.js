const { ButtonStyle } = require("discord.js");
const { pick } = require("../../persona");
const b = require("../base");

const DOCE = ["🍬 Doce! Uma bala de morango", "🍫 Doce! Um bombom inteirinho", "🍭 Doce! Um pirulito em espiral", "🧁 Doce! Um cupcake com aranha de açúcar"];
const TRAVESSURA = ["👻 Travessura! Um fantasminha apagou a vela do seu lado", "🕷️ Travessura! A aranha desceu bem na sua frente", "🐈‍⬛ Travessura! O Biscoito pulou do escuro: BU!", "🎃 Travessura! A abóbora piscou pra você 👀"];
const HISTORIA = [
    "👻 Dizem que toda meia-noite alguém toca o sino da sala… e que é só o Biscoito com saudade 🔔",
    "🕯️ Uma vez uma vela acendeu sozinha. Era a Scarlett, mas ela gosta de fingir que não 🌙",
    "🎃 A abóbora da lareira já está lá desde 2019. Ninguém sabe como ela continua inteira…",
    "🦇 Os morcegos da janela são, na verdade, muito educados. Sempre dão boa noite.",
];

module.exports = {
    deco: "halloween",
    async view(client, ctx) {
        const ev = await b.evento(ctx);
        const top = b.top(ev, 3, " 🍬");
        return {
            title: "🎃 Noite das bruxinhas",
            desc: ["Abóboras acesas, teias nos cantos e uma aranha curiosa descendo do teto 🕷️", "O Biscoito diz que está fantasiado de gato preto (ele é laranja, mas tudo bem)", "", `🍬 ${b.plural(b.counter(ev, "doces"), "doce distribuído", "doces distribuídos")} · 👻 ${b.plural(b.counter(ev, "sustos"), "susto", "sustos")}`, top.length && `\n**Quem mais ganhou doce**\n${top.join("\n")}`].filter(Boolean).join("\n"),
            color: 0x9b5de5,
            gif: b.gif("halloween", ctx.period),
            buttons: [b.button("halloween", "doce", "Doces ou travessuras", "🍬", ButtonStyle.Primary), b.button("halloween", "historia", "Contar uma história", "👻")],
        };
    },
    actions: {
        async doce(client, i, ctx) {
            if (Math.random() < 0.7) {
                const total = await b.score(ctx, i, 1);
                await b.inc(ctx, "doces");
                return { reply: `${pick(DOCE)} (você tem ${total} 🍬)`, refresh: true };
            }
            await b.inc(ctx, "sustos");
            return { reply: pick(TRAVESSURA), refresh: true };
        },
        async historia() { return { reply: pick(HISTORIA) }; },
    },
};
