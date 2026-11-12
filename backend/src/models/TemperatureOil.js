// backend/src/models/TemperatureOil.js
const mongoose = require("mongoose");

const temperatureOilSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
  formattedDate: String,
  user: {
    userId: String,
    email: String,
    name: String,
    role: String,
  },
  blocks: [
    {
      equipmentName: String,
      firstTemperature: Number,
      firstCorrectiveMeasure: String,
      firstImage: String,
      secondTemperature: Number,
      secondCorrectiveMeasure: String,
      secondImage: String,
      observations: String,
      blockIndex: Number,
    },
  ],
  status: {
    type: String,
    default: "pending",
    enum: ["pending", "completed", "approved", "rejected"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("TemperatureOil", temperatureOilSchema);
