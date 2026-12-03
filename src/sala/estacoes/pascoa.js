const { ButtonStyle } = require("discord.js");
const { pick } = require("../../persona");
const { easter, now, dayNum } = require("../../estacoes/calendario");
const b = require("../base");

const COELHO = [
    "🐰 O coelhinho apareceu na janela, mexeu o nariz e sumiu!",
    "🐰 Você ouviu pulinhos atrás do sofá… mas não viu ninguém 👀",
    "🐰 O coelhinho deixou uma pegadinha de chocolate no tapete 🍫",
    "🐰 O Biscoito e o coelhinho estão se encarando há 10 minutos 🐈",
];
const NADA = ["só achou uma meia do Biscoito 🧦", "achou um papel de bala vazio… alguém foi mais rápido 🍬", "achou poeira e um botão perdido"];

module.exports = {
    deco: "pascoa",
    async view(client, ctx) {
        const ev = await b.evento(ctx);
        const n = now();
        const e = easter(n.y);
        const falta = dayNum(n.y, e.m, e.d) - dayNum(n.y, n.m, n.d);
        const top = b.top(ev, 3, " 🥚");
        return {
            title: "🐰 Páscoa na casa!",
            desc: [
                "O coelhinho passou por aqui e escondeu ovos pela sala toda 🥚✨",
                "Atrás da planta, em cima da lareira, até embaixo do Biscoito…",
                "",
                falta > 0 ? `🍫 Faltam **${b.plural(falta, "dia", "dias")}** para a Páscoa` : falta === 0 ? "🍫 **Feliz Páscoa!**" : "🍫 A Páscoa passou, mas ainda tem ovo escondido!",
                `🥚 ${b.plural(b.counter(ev, "ovos"), "ovo encontrado", "ovos encontrados")}`,
                top.length && `\n**Caçadores de ovos**\n${top.join("\n")}`,
            ].filter(Boolean).join("\n"),
            color: 0xf3b6d0,
            gif: b.gif("pascoa", ctx.period),
            buttons: [b.button("pascoa", "procurar", "Procurar ovos", "🥚", ButtonStyle.Success), b.button("pascoa", "coelho", "Chamar o coelhinho", "🐰")],
        };
    },
    actions: {
        async procurar(client, i, ctx) {
            const wait = client.cooldown("pascoa-ovo", i.user.id, 20 * 60);
            if (wait) return { reply: `Você acabou de procurar! O coelhinho precisa de ${Math.ceil(wait / 60)} min pra esconder mais 🐰` };
            const r = Math.random();
            const found = r < 0.03 ? 5 : r < 0.1 ? 3 : r < 0.25 ? 2 : r < 0.6 ? 1 : 0;
            if (!found) return { reply: `🔍 Você procurou, procurou… e ${pick(NADA)}` };
            const total = await b.score(ctx, i, found);
            await b.inc(ctx, "ovos", found);
            const msg = found === 5 ? "🌟 UM OVO DOURADO! Vale 5 ovos!" : `🥚 Você achou ${b.plural(found, "ovo", "ovos")}!`;
            return { reply: `${msg} Agora você tem **${total}** 🥚`, refresh: true };
        },
        async coelho() { return { reply: pick(COELHO) }; },
    },
};
