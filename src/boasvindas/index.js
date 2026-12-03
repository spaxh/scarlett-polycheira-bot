// Boas-vindas: cartão em pixel art + mensagem da Scarlett com o caminho da casa.
const { AttachmentBuilder } = require("discord.js");
const card = require("./card");
const Guild = require("../database/models/Guild");
const Natal = require("../database/models/Natal");
const persona = require("../persona");

const REPEAT_MS = 6 * 60 * 60 * 1000; // quem sai e volta em menos de 6h não é recebido de novo
const recent = new Map();

async function message(client, member, { preview = false } = {}) {
    const guild = member.guild;
    const cfg = await Guild.findById(guild.id).lean();
    const house = cfg?.house || {};
    const { seasonId } = require("../natal");
    const natal = await Natal.findById(seasonId(guild.id)).lean();
    const { m } = (() => { const d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })); return { m: d.getMonth() + 1, d: d.getDate() }; })();
    const isNatal = !!natal?.channelId && (m === 12 || m === 1);

    const name = member.displayName || member.user.displayName;
    const png = await card.build({
        name,
        avatarURL: member.displayAvatarURL({ extension: "png", size: 128, forceStatic: true }),
        number: guild.memberCount,
        natal: isNatal,
    });

    const guide = [
        house.about && `📌 Comece por <#${house.about}>, lá eu conto como a casa funciona`,
        house.projects && `📢 As novidades dos projetos chegam em <#${house.projects}>`,
        house.timeline && `📜 E a história toda está em <#${house.timeline}>`,
        isNatal && `🎄 A casa está enfeitada! Passa na <#${natal.channelId}> e pendura um desejo na árvore`,
    ].filter(Boolean);

    return {
        content: preview ? undefined : `${member}`,
        embeds: [client.embed({
            desc: `${persona.say("boasVindas", { user: `**${name}**` })}\n\n${guide.join("\n")}`,
            image: "attachment://boas-vindas.png",
            color: client.config.colors.warm,
            footer: preview ? "prévia das boas-vindas" : `Home 🏡 ${guild.memberCount} moradores`,
        })],
        files: [new AttachmentBuilder(png, { name: "boas-vindas.png" })],
        allowedMentions: { users: preview ? [] : [member.id] },
    };
}

async function welcome(client, member) {
    const key = `${member.guild.id}:${member.id}`;
    if (Date.now() - (recent.get(key) || 0) < REPEAT_MS) return;
    recent.set(key, Date.now());

    const cfg = await Guild.findById(member.guild.id).lean();
    const channel = cfg?.channels?.welcome && member.guild.channels.cache.get(cfg.channels.welcome);
    if (!channel) return;
    if (cfg.roles?.member) await member.roles.add(cfg.roles.member, "Novo morador").catch(() => {});
    const msg = await channel.send(await message(client, member));
    await msg.react("💗").catch(() => {});
}

module.exports = { welcome, message };
