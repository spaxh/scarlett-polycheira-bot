const mongoose = require("mongoose");

module.exports = async () => {
    mongoose.set("strictQuery", true);
    mongoose.connection.on("disconnected", () => console.warn("MongoDB desconectado"));
    mongoose.connection.on("reconnected", () => console.log("MongoDB reconectado"));
    await mongoose.connect(process.env.MONGO_TOKEN, {
        dbName: process.env.MONGO_DB || "scarlett",
        serverSelectionTimeoutMS: 15000,
    });
    console.log(`MongoDB conectado (banco ${mongoose.connection.name})`);
};
