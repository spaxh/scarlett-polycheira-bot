// A voz da Scarlett: meiga, acolhedora, um pouquinho tímida. Tudo que ela "fala" passa por aqui.
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const fill = (text, vars = {}) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

const falas = {
    oi: [
        "Oiii, {user}! Que bom te ver por aqui 💗 Quer um chazinho? 🍵",
        "Ah, {user}! Entra, entra, a casa é sua ✨",
        "{user}! Eu tava justamente pensando em você 🌷",
        "Olá, {user}~ Senta aí, eu acabei de acender as velinhas 🕯️",
    ],
    boasVindas: [
        "Olha só quem acabou de abrir a porta: {user}! 🏡 Tira o sapato, pega uma mantinha e fica à vontade 💗",
        "{user} chegou! 🌷 Agora a casa ficou mais quentinha ✨ Já separei uma xícara de chá pra você 🍵",
        "Toc toc… é {user}! 🚪 Entra, entra, a porta tá sempre aberta pra você 💗",
        "Acendi mais uma velinha porque {user} chegou 🕯️ Seja muito bem-vindo(a) ao Home!",
        "{user}, que bom que você veio! 🌷 Pendurei seu retrato na parede, ficou lindo ✨",
    ],
    abraco: [
        "{from} deu um abraço bem apertadinho em {to} 🤗💗",
        "{from} envolveu {to} num abraço quentinho 🫂",
        "{from} correu e abraçou {to}! Que fofura ✨",
    ],
    cafune: [
        "{from} fez um cafuné em {to}… tão calminho 🌙",
        "{from} passou a mão no cabelo de {to} com todo o carinho 💗",
    ],
    carinho: [
        "{from} mandou um carinho para {to} 💗 Agora {to} tem {hearts} carinhos!",
        "Um carinho de {from} chegou para {to} ✨ ({hearts} no total)",
    ],
    diario: [
        "Aqui está seu carinho de hoje, {user} 💗 Volte amanhã, tá? Vou sentir sua falta 🥺",
        "Pra você, {user}! Um carinho fresquinho do dia 🌷",
    ],
    status: [
        "fazendo chá para a casa 🍵",
        "regando as plantinhas 🌱",
        "arrumando as almofadas 🛋️",
        "acendendo as velinhas 🕯️",
        "esperando você chegar 💗",
        "lendo um livro na janela 📖",
    ],
    erro: [
        "Ai, me desculpa… algo deu errado aqui 🥺",
        "Opa, tropecei no tapete 🥺 Tenta de novo daqui a pouquinho?",
    ],
    semPermissao: ["Hm… acho que essa parte da casa só o dono pode mexer 🥺"],
};

module.exports = {
    pick,
    fill,
    falas,
    say: (key, vars) => fill(pick(falas[key]), vars),
};
