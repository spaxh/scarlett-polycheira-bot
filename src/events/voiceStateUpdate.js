const lofi = require("../lofi");

module.exports = {
    async run(client, oldState, newState) {
        if ((newState.member || oldState.member)?.user.bot) return;
        await lofi.onVoice(client, oldState, newState);
    },
};
