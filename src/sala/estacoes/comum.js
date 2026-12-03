const { pick } = require("../../persona");
const { proxima, ESTACOES } = require("../../estacoes/calendario");
const b = require("../base");

const CENA = {
    dia: ["☀️ Bom dia, casa!", "A luz entra pela janela, o chá está fresquinho e o Biscoito tirou mais um cochilo no tapete 🐈"],
    tarde: ["🌇 Fim de tarde na sala", "O céu ficou laranjinha e a lareira acabou de ser acesa… hora perfeita para uma pescaria no lago 🎣"],
    noite: ["🌙 Boa noite, casa", "As velinhas estão acesas, a lareira crepita e o Biscoito já está sonhando 💤"],
};
const CHA = [
    "Você serviu um chá de camomila 🍵 O cheirinho tomou conta da sala",
    "Chá de hibisco, bem vermelhinho 🌺 com um biscoitinho do lado",
    "Um chá-mate gelado pra refrescar 🧊🍵",
    "Chá de canela com mel… a sala ficou com cheiro de vó 🍯💗",
    "Você fez chá pra todo mundo! A Scarlett agradece com um sorriso 🌷",
];
const GATO = [
    "O Biscoito ronronou bem alto 🐈💤",
    "O Biscoito esticou as patinhas e voltou a dormir 🐾",
    "O Biscoito abriu um olho, te olhou com carinho e fechou de novo 😽",
    "Prrrr… o Biscoito deitou de barriga pra cima. É uma armadilha? 🐾",
    "O Biscoito fez um pãozinho no tapete pra você 🍞🐈",
    "O Biscoito bocejou tão grande que deu pra ver todos os dentinhos 😺",
];
const JANELA = {
    dia: ["Lá fora tem um passarinho no varal 🐦", "O céu está azulzinho, com nuvens que parecem algodão ☁️", "Dá pra ver o lago brilhando de longe ✨"],
    tarde: ["O sol está se despedindo atrás das árvores 🌇", "As nuvens ficaram cor-de-rosa 🌸", "Tem gente indo pescar no lago 🎣"],
    noite: ["A lua está enorme hoje 🌕", "Uma estrela cadente! Faz um pedido rápido ✨", "Os vagalumes acenderam no quintal 🌟"],
};

module.exports = {
    deco: "comum",
    async view(client, ctx) {
        const ev = await b.evento(ctx);
        const [title, cena] = CENA[ctx.period];
        const next = proxima();
        return {
            title,
            desc: [
                cena,
                "",
                `🐈 O Biscoito já ganhou **${b.counter(ev, "gato")}** carinhos`,
                `☕ ${b.plural(b.counter(ev, "cha"), "chá servido", "chás servidos")}`,
                next && `📅 Próxima data especial: **${ESTACOES[next.id].nome}** ${ESTACOES[next.id].emoji} em ${b.plural(next.dias, "dia", "dias")}`,
            ].filter(Boolean).join("\n"),
            color: client.config.colors.normal,
            gif: b.gif("comum", ctx.period),
            buttons: [b.button("comum", "cha", "Fazer um chá", "☕"), b.button("comum", "gato", "Carinho no Biscoito", "🐈"), b.button("comum", "janela", "Olhar pela janela", "🪟")],
        };
    },
    actions: {
        async cha(client, i, ctx) { await b.inc(ctx, "cha"); return { reply: pick(CHA), refresh: true }; },
        async gato(client, i, ctx) { await b.inc(ctx, "gato"); return { reply: pick(GATO), refresh: true }; },
        async janela(client, i, ctx) { return { reply: `🪟 ${pick(JANELA[ctx.period])}` }; },
    },
};
