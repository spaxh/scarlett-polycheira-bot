// 🎧 Rádio lofi no canal de voz do quintal. A Scarlett entra quando alguém chega e sai quando
// a call fica vazia (poupa o PC). O áudio: fetch da rádio -> ffmpeg (stdin, MP3 -> Ogg/Opus)
// -> @discordjs/voice. O ffmpeg não abre a URL sozinho de propósito (ele trava nesta máquina).
const { spawn } = require("child_process");
const { Readable } = require("stream");
const ffmpegPath = require("ffmpeg-static");
const {
    joinVoiceChannel, createAudioPlayer, createAudioResource, getVoiceConnection,
    AudioPlayerStatus, StreamType, NoSubscriberBehavior, VoiceConnectionStatus, entersState,
} = require("@discordjs/voice");
const Guild = require("../database/models/Guild");

const STREAMS = (process.env.LOFI_STREAMS || [
    "https://boxradio-edge-00.streamafrica.net/lofi",
    "https://live.hunter.fm/lofi_stream",
    "https://play.streamafrica.net/lofiradio",
    "https://stream.zeno.fm/0r0xa792kwzuv",
].join(",")).split(",").map((s) => s.trim()).filter(Boolean);
const LEAVE_MS = 60 * 1000;
const NAMES = {
    "boxradio-edge-00.streamafrica.net": "Box Lofi",
    "live.hunter.fm": "Hunter.FM Lofi",
    "play.streamafrica.net": "Lofi Radio",
    "stream.zeno.fm": "Zeno Lofi",
};
const stationName = (url) => NAMES[new URL(url).hostname] || new URL(url).hostname;

const state = new Map(); // guildId -> { player, ffmpeg, abort, idx, retries, leaveTimer }

function stopSource(s) {
    s.abort?.abort();
    s.ffmpeg?.kill("SIGKILL");
    s.abort = null;
    s.ffmpeg = null;
}

async function playNext(guildId) {
    const s = state.get(guildId);
    if (!s) return;
    stopSource(s);
    const url = STREAMS[s.idx % STREAMS.length];
    try {
        s.abort = new AbortController();
        const res = await fetch(url, { signal: s.abort.signal, headers: { "User-Agent": "scarlett-home-bot", "Icy-MetaData": "0" } });
        if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
        const ff = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-i", "pipe:0", "-vn", "-c:a", "libopus", "-b:a", "96k", "-ar", "48000", "-ac", "2", "-f", "ogg", "pipe:1"], { stdio: ["pipe", "pipe", "ignore"] });
        s.ffmpeg = ff;
        const input = Readable.fromWeb(res.body);
        input.on("error", () => {});
        ff.stdin.on("error", () => {});
        input.pipe(ff.stdin);
        ff.on("exit", () => { if (s.ffmpeg === ff) setTimeout(() => retry(guildId), 1000); });
        s.player.play(createAudioResource(ff.stdout, { inputType: StreamType.OggOpus }));
        s.retries = 0;
        s.station = stationName(url);
        s.since = Date.now();
        console.log(`🎧 Lofi tocando (${s.station})`);
        updatePanel(s.client, guildId).catch(() => {});
    } catch (e) {
        if (e.name === "AbortError") return;
        console.warn(`Lofi: ${new URL(url).hostname} falhou (${e.message})`);
        retry(guildId);
    }
}

function retry(guildId) {
    const s = state.get(guildId);
    if (!s) return;
    s.idx++;
    s.retries++;
    const wait = Math.min(60000, 2000 * 2 ** Math.min(s.retries, 5));
    setTimeout(() => state.get(guildId) === s && playNext(guildId), wait);
}

async function join(client, channel) {
    if (state.has(channel.guild.id)) return;
    const connection = joinVoiceChannel({ channelId: channel.id, guildId: channel.guild.id, adapterCreator: channel.guild.voiceAdapterCreator, selfDeaf: true });
    const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Play } });
    const s = { player, ffmpeg: null, abort: null, idx: 0, retries: 0, leaveTimer: null, channelId: channel.id, client, station: null, since: null };
    state.set(channel.guild.id, s);
    connection.subscribe(player);
    player.on("error", (e) => { console.warn("Lofi (player):", e.message); retry(channel.guild.id); });
    player.on(AudioPlayerStatus.Idle, () => { if (state.get(channel.guild.id) === s && !s.ffmpeg) retry(channel.guild.id); });
    connection.on(VoiceConnectionStatus.Disconnected, async () => {
        try {
            await Promise.race([entersState(connection, VoiceConnectionStatus.Signalling, 5000), entersState(connection, VoiceConnectionStatus.Connecting, 5000)]);
        } catch { leave(channel.guild.id); }
    });
    try {
        await entersState(connection, VoiceConnectionStatus.Ready, 20000);
    } catch (e) {
        console.warn("Lofi: não consegui entrar na call:", e.message);
        return leave(channel.guild.id);
    }
    // status do canal de voz (aparece embaixo do nome)
    await client.rest.put(`/channels/${channel.id}/voice-status`, { body: { status: "🎧 lofi para relaxar e estudar · com a Scarlett 💗" } }).catch(() => {});
    playNext(channel.guild.id);
}

function leave(guildId) {
    const s = state.get(guildId);
    const client = s?.client;
    if (s) {
        clearTimeout(s.leaveTimer);
        stopSource(s);
        s.player.stop(true);
        state.delete(guildId);
    }
    getVoiceConnection(guildId)?.destroy();
    console.log("🎧 Lofi: a call esvaziou, a Scarlett saiu");
    if (client) updatePanel(client, guildId).catch(() => {});
}

// ---------- painel no chat da call ----------
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const panel = require("../paineis/util");

function panelPayload(client, guildId, channel) {
    const s = state.get(guildId);
    const ouvintes = channel ? humans(channel) : 0;
    return {
        embeds: [client.embed({
            title: s ? "🎧 Rádio lofi da casa · no ar" : "🎧 Rádio lofi da casa",
            desc: s
                ? [`📻 Tocando: **${s.station || "sintonizando…"}**`, `👥 ${ouvintes} pessoa(s) ouvindo${s.since ? ` · no ar desde <t:${Math.floor(s.since / 1000)}:t>` : ""}`, "", "Fica à vontade: estuda, trabalha, descansa 🌙", "Se a rádio não estiver legal, troca aqui embaixo 💗"].join("\n")
                : ["💤 A rádio está desligada agora.", "", "É só entrar na call que eu chego em seguida e coloco um lofi bem gostosinho pra você 🎶"].join("\n"),
            color: s ? 0x9cc9f0 : 0x6c7a99,
            footer: "Home 🏡 quintal · lofi",
        })],
        components: [new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("lofi:trocar").setLabel("Trocar de rádio").setEmoji("📻").setStyle(ButtonStyle.Secondary).setDisabled(!s),
        )],
    };
}

async function updatePanel(client, guildId) {
    const channel = await lofiChannel(client, guildId);
    if (!channel) return;
    await panel.upsert(client, guildId, "lofi", channel, panelPayload(client, guildId, channel));
}

async function trocar(client, i) {
    const s = state.get(i.guild.id);
    if (!s) return i.reply({ content: "A rádio está desligada… entra na call primeiro 🎧", flags: MessageFlags.Ephemeral });
    if (i.member.voice?.channelId !== s.channelId) return i.reply({ content: "Só quem está na call pode trocar a rádio 🎧", flags: MessageFlags.Ephemeral });
    if (client.cooldown("lofi-trocar", i.guild.id, 15)) return i.reply({ content: "Calma, acabei de trocar 📻 espera uns segundinhos", flags: MessageFlags.Ephemeral });
    s.idx++;
    await i.reply({ content: "📻 Trocando de rádio…", flags: MessageFlags.Ephemeral });
    playNext(i.guild.id);
}

const humans = (channel) => channel?.members.filter((m) => !m.user.bot).size || 0;

async function lofiChannel(client, guildId) {
    const cfg = await Guild.findById(guildId).lean();
    return cfg?.channels?.lofi ? client.channels.cache.get(cfg.channels.lofi) : null;
}

// alguém entrou/saiu de uma call
async function onVoice(client, oldState, newState) {
    const guildId = (newState || oldState).guild.id;
    const channel = await lofiChannel(client, guildId);
    if (!channel) return;
    const count = humans(channel);
    const s = state.get(guildId);
    if (count > 0) {
        if (s) { clearTimeout(s.leaveTimer); s.leaveTimer = null; updatePanel(client, guildId).catch(() => {}); } else await join(client, channel);
    } else if (s && !s.leaveTimer) {
        updatePanel(client, guildId).catch(() => {});
        s.leaveTimer = setTimeout(() => humans(channel) === 0 && leave(guildId), LEAVE_MS);
    }
}

module.exports = {
    onVoice,
    updatePanel,
    register(client) { client.onComponent("lofi:trocar", trocar); },
    playing: (guildId) => state.has(guildId),
    async start(client) {
        // se já tinha gente na call quando o bot ligou
        for (const guild of client.guilds.cache.values()) {
            const channel = await lofiChannel(client, guild.id);
            if (channel && humans(channel) > 0) join(client, channel);
        }
    },
    stopAll: () => [...state.keys()].forEach(leave),
};
