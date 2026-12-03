const persona = require("../persona");

module.exports = {
    async run(client, interaction) {
        if (interaction.isButton() || interaction.isModalSubmit() || interaction.isAnySelectMenu()) {
            const fn = client.routeComponent(interaction.customId);
            if (!fn) return;
            try { await fn(client, interaction); } catch (e) {
                console.error(`[componente ${interaction.customId}]`, e);
                if (!interaction.replied && !interaction.deferred) client.fail(interaction);
            }
            return;
        }
        if (!interaction.isChatInputCommand()) return;
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        if (command.owner && !client.isOwner(interaction.user.id)) {
            return client.fail(interaction, persona.say("semPermissao"));
        }
        if (command.cooldown) {
            const wait = client.cooldown(command.data.name, interaction.user.id, command.cooldown);
            if (wait) return client.fail(interaction, `Calminha~ espera ${wait}s pra usar de novo 🌷`);
        }

        try {
            await command.run(client, interaction);
        } catch (e) {
            console.error(`[/${interaction.commandName}]`, e);
            client.fail(interaction);
        }
    },
};
