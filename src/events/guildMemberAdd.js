const boasvindas = require("../boasvindas");

module.exports = {
    async run(client, member) {
        if (member.user.bot) return;
        await boasvindas.welcome(client, member);
    },
};
