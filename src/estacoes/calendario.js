// O relógio e o calendário da casa (sempre no horário de Brasília).
const TZ = "America/Sao_Paulo";

function now(date = new Date()) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
        timeZone: TZ, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", weekday: "short", hourCycle: "h23",
    }).formatToParts(date).filter((x) => x.type !== "literal").map((x) => [x.type, x.value]));
    const n = { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute, weekday: p.weekday };
    n.key = `${n.y}-${n.m}-${n.d}`;
    return n;
}

// Domingo de Páscoa (algoritmo de Meeus/Butcher)
function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return { m: month, d: day };
}

const dayNum = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);

// Aniversário do dono: OWNER_BIRTHDAY=DD/MM/AAAA (o ano é opcional)
function birthday() {
    const [d, m, y] = (process.env.OWNER_BIRTHDAY || "").split("/").map(Number);
    return d && m ? { d, m, y: y || null } : null;
}

function periodo(h) {
    if (h >= 6 && h < 16) return "dia";
    if (h >= 16 && h < 19) return "tarde";
    return "noite";
}

const ESTACOES = {
    comum: { nome: "dias comuns", emoji: "🛋️" },
    natal: { nome: "Natal", emoji: "🎄" },
    pascoa: { nome: "Páscoa", emoji: "🐰" },
    aniversario: { nome: "aniversário do Spaxh", emoji: "🎂" },
    junina: { nome: "Festa Junina", emoji: "🔥" },
    halloween: { nome: "Halloween", emoji: "🎃" },
};

function estacao(n = now()) {
    const { y, m, d } = n;
    const today = dayNum(y, m, d);
    if (m === 12 || (m === 1 && d <= 6)) return "natal";
    const e = easter(y);
    const ed = dayNum(y, e.m, e.d);
    if (today >= ed - 6 && today <= ed + 1) return "pascoa";
    const b = birthday();
    if (b) {
        const bd = dayNum(y, b.m, b.d);
        if (today >= bd - 3 && today <= bd + 1) return "aniversario";
    }
    if (m === 6) return "junina";
    if ((m === 10 && d >= 25) || (m === 11 && d === 1)) return "halloween";
    return "comum";
}

// "ano" da temporada (o Natal que entra em janeiro ainda é do ano anterior)
const temporada = (id, n = now()) => (id === "natal" && n.m === 1 ? n.y - 1 : n.y);

module.exports = { TZ, now, easter, dayNum, birthday, periodo, estacao, temporada, ESTACOES };

// Próxima data especial a partir de hoje (para a sala comum contar quanto falta)
module.exports.proxima = function proxima(n = now()) {
    const base = Date.UTC(n.y, n.m - 1, n.d);
    const cur = module.exports.estacao(n); // pula a data em que já estamos
    for (let k = 1; k <= 400; k++) {
        const dt = new Date(base + k * 86400000);
        const id = module.exports.estacao({ y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() });
        if (id !== "comum" && id !== cur) return { id, dias: k };
    }
    return null;
};
