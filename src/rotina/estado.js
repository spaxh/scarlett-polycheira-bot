// Um retrato do que está acontecendo na casa agora (usado pelo diário, pelo status e pela IA)
const cal = require("../estacoes/calendario");
const Evento = require("../database/models/Evento");
const Natal = require("../database/models/Natal");
const Lago = require("../database/models/Lago");
const Pescador = require("../database/models/Pescador");
const { byId } = require("../lago/peixes");

module.exports = async function estado(client, guildId) {
    const n = cal.now();
    const season = process.env.SALA_FORCAR || cal.estacao(n);
    const year = cal.temporada(season, n);
    const guild = client.guilds?.cache.get(guildId);
    const ev = await Evento.findById(`${guildId}:${season}:${year}`).lean();
    const natal = season === "natal" ? await Natal.findById(`${guildId}:${year}`).lean() : null;
    const lago = await Lago.findById(guildId).lean();
    const top = await Pescador.find({ guildId }).sort({ points: -1 }).limit(3).lean();
    let novos = [];
    if (guild) {
        const members = await guild.members.fetch().catch(() => guild.members.cache);
        const start = Date.now() - 24 * 3600 * 1000;
        novos = members.filter((m) => !m.user.bot && m.joinedTimestamp > start).map((m) => m.displayName);
    }
    const next = cal.proxima(n);
    return {
        agora: `${n.d}/${n.m}/${n.y} ${String(n.h).padStart(2, "0")}:${String(n.min).padStart(2, "0")}`,
        periodo: cal.periodo(n.h),
        data_especial: cal.ESTACOES[season].nome,
        proxima_data: next ? `${cal.ESTACOES[next.id].nome} em ${next.dias} dia(s)` : null,
        moradores: guild?.memberCount ?? null,
        chegaram_nas_ultimas_24h: novos,
        sala: ev ? { contadores: ev.counters, recados: (ev.entries || []).map((e) => ({ de: e.name, texto: e.text })) } : null,
        natal: natal ? { estrela_por: natal.star?.name || null, desejos: (natal.wishes || []).length, contagem: require("../natal").countdown().replace(/\*/g, "") } : null,
        lago: lago ? {
            pescados_hoje: lago.day === n.key ? lago.today : 0,
            ultimo_grande_peixe: lago.last?.fish ? `${lago.last.name} pescou ${byId[lago.last.fish]?.nome} (${lago.last.kg} kg)` : null,
            melhores_pescadores: top.map((p) => `${p.name} (${p.points} pts)`),
        } : null,
        lofi_tocando: require("../lofi").playing(guildId),
    };
};
