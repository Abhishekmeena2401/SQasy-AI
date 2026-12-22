const mongoose = require("mongoose");

// Single Mongoose schema to store all successful AI requests
const historySchema = new mongoose.Schema({
  tool: {
    type: String,
    required: true,
    enum: ["schema", "sql", "explain"],
  },
  input: {
    type: String,
    required: true,
  },
  response: {
    type: Object,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("History", historySchema);
