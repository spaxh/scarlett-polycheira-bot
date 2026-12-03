// Cliente mínimo da API do Gemini (REST, sem SDK). Trocar de IA = trocar este arquivo.
// GEMINI_MODEL aceita uma lista separada por vírgula: tenta na ordem e, se um modelo estiver
// lotado (503/429) ou indisponível, cai para o próximo.
const API = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT = "gemini-3.8-flash,gemini-3.5-flash,gemini-3-flash-preview,gemini-3.5-flash-lite";

const models = () => (process.env.GEMINI_MODEL || DEFAULT).split(",").map((s) => s.trim()).filter(Boolean);
const retryable = (status, msg) => status === 503 || status === 429 || status === 500 || (status === 404) || /no longer available|high demand|overloaded/i.test(msg);

async function call(model, { system, contents, tools }) {
    const res = await fetch(`${API}/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            tools: tools?.length ? [{ functionDeclarations: tools }] : undefined,
            generationConfig: { temperature: 0.8 },
        }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error(`Gemini ${res.status} (${model}): ${data.error?.message || "sem detalhes"}`);
        err.retry = retryable(res.status, data.error?.message || "");
        throw err;
    }
    const content = data.candidates?.[0]?.content || { parts: [] };
    return { role: "model", parts: content.parts || [] };
}

// modelo lotado fica de molho por 5 min (evita gastar tempo tentando a cada mensagem)
const resting = new Map();
const REST_MS = 5 * 60 * 1000;

// model: quando já se sabe qual modelo está respondendo nesta conversa, fica nele
// (as assinaturas de raciocínio das chamadas de ferramenta são de cada modelo)
async function generate(opts, model = null) {
    const all = models();
    const awake = all.filter((m) => (resting.get(m) || 0) < Date.now());
    const list = model ? [model] : awake.length ? awake : all;
    let last;
    for (const m of list) {
        try {
            return { content: await call(m, opts), model: m };
        } catch (e) {
            last = e;
            if (!e.retry) throw e;
            if (!model) resting.set(m, Date.now() + REST_MS);
            console.warn(e.message.slice(0, 160));
        }
    }
    throw last;
}

module.exports = { generate, enabled: () => !!process.env.GEMINI_API_KEY };
