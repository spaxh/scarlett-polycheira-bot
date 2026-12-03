const { ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, MessageFlags } = require("discord.js");
const { pick } = require("../../persona");
const { birthday, now, dayNum } = require("../../estacoes/calendario");
const b = require("../base");

const CONFETE = ["🎉 *Pof!* Confete pra todo lado!", "🎊 Você jogou confete no Biscoito. Ele não gostou nem um pouco 🐈", "🎉 Choveu confete colorido na sala! ✨", "🥳 Confete + serpentina = festa de verdade!"];

module.exports = {
    deco: "aniversario",
    async view(client, ctx) {
        const ev = await b.evento(ctx);
        const n = now();
        const bd = birthday();
        const falta = dayNum(n.y, bd.m, bd.d) - dayNum(n.y, n.m, n.d);
        const idade = bd.y ? n.y - bd.y : null;
        const quando = `${String(bd.d).padStart(2, "0")}/${String(bd.m).padStart(2, "0")}`;
        const head = falta > 0
            ? ["🎈 Preparando a festa…", `Faltam **${b.plural(falta, "dia", "dias")}** para o aniversário do Spaxh (${quando})!\nJá tem bolo, balão e confete, só falta o seu parabéns 💌`]
            : falta === 0
                ? ["🎂 Hoje é aniversário do Spaxh!", `${idade ? `**${idade} aninhos!** ` : ""}A sala está cheia de balões, o bolo está na mesa e as velinhas estão acesas 🕯️\nDeixe um parabéns, ele vai amar 💗`]
                : ["🎉 A festa foi linda!", "Ainda tem bolo na mesa e confete no tapete… dá tempo de deixar um parabéns 💗"];
        return {
            title: head[0],
            desc: [head[1], "", `💌 ${b.plural(ev.entries?.length || 0, "parabéns deixado", "parabéns deixados")}`, `🎉 ${b.plural(b.counter(ev, "confete"), "punhado de confete", "punhados de confete")}`].join("\n"),
            color: 0xff8fb1,
            gif: b.gif("aniversario", ctx.period),
            buttons: [b.button("aniversario", "parabens", "Deixar um parabéns", "🎂", ButtonStyle.Success), b.button("aniversario", "confete", "Soltar confete", "🎉")],
        };
    },
    actions: {
        async parabens(client, i) {
            await i.showModal(new ModalBuilder().setCustomId("sala:aniversario:parabens-modal").setTitle("🎂 Parabéns pro Spaxh")
                .addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("texto").setLabel("Sua mensagem de aniversário")
                    .setStyle(TextInputStyle.Paragraph).setMaxLength(500).setRequired(true).setPlaceholder("Eu entrego pra ele com um laço bem bonito 🎁"))));
            return { handled: true };
        },
        async "parabens-modal"(client, i, ctx) {
            await b.entry(ctx, i, i.fields.getTextInputValue("texto").trim());
            await i.reply({ content: "💌 Recebido! Guardei seu parabéns numa caixinha com laço, ele vai ler tudinho 🎁💗", flags: MessageFlags.Ephemeral });
            return { handled: true, refresh: true };
        },
        async confete(client, i, ctx) { await b.inc(ctx, "confete"); return { reply: pick(CONFETE), refresh: true }; },
    },
};
