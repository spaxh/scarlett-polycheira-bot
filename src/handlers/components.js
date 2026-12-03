// Botões, menus e modais: client.onComponent("prefixo:acao", fn(client, interaction)).
// O customId precisa ser igual ao registrado (ou começar com ele seguido de ":").
module.exports = (client) => {
    const routes = new Map();
    client.onComponent = (id, fn) => routes.set(id, fn);
    client.routeComponent = (customId) => routes.get(customId)
        || [...routes].find(([id]) => customId.startsWith(`${id}:`))?.[1];

    require("../natal").register(client);
    require("../sala").register(client);
    require("../lago").register(client);
    require("../lofi").register(client);
    require("../paineis/entrada").register(client);
    require("../paineis/projetos").register(client);
};
