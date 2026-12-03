const { Schema, model } = require("mongoose");

const Counter = model("Counter", new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false }));

Counter.next = async (name) => (await Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { upsert: true, new: true })).seq;

module.exports = Counter;
