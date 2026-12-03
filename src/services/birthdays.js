// Uma vez por dia (horário de Brasília) parabeniza quem faz aniversário.
const Guild = require("../database/models/Guild");
const Member = require("../database/models/Member");

const TZ = "America/Sao_Paulo";
const today = () => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date());
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    return { y: get("year"), m: get("month"), d: get("day") };
};

let lastRun = null;
async function check(client) {
    const { y, m, d } = today();
    const key = `${y}-${m}-${d}`;
    if (lastRun === key) return;
    lastRun = key;

    for (const cfg of await Guild.find({ "channels.birthdays": { $ne: null } }).lean()) {
        const channel = client.channels.cache.get(cfg.channels.birthdays);
        if (!channel) continue;
        const people = await Member.find({ guildId: cfg._id, "birthday.day": d, "birthday.month": m }).lean();
        for (const p of people) {
            await channel.send({
                content: `<@${p.userId}>`,
                embeds: [client.embed({
                    title: "🎂 Feliz aniversário!",
                    desc: `Hoje é o dia de <@${p.userId}>! 🎉\nA casa toda deseja muita luz, carinho e bolo 💗🕯️`,
                    color: client.config.colors.warm,
                })],
            }).catch(() => {});
        }
    }
}

module.exports = {
    check,
    start(client) {
        const tick = () => check(client).catch((e) => console.warn("Aniversários:", e.message));
        tick();
        setInterval(tick, 30 * 60 * 1000);
    },
};
