const mongoose = require("mongoose");

// Schema para cada bloco (subdocumento)
const equipmentBlockSchema = new mongoose.Schema(
  {
    equipmentName: {
      type: String,
      required: false, // Temporariamente não obrigatório para teste
    },
    type: {
      type: String,
      required: false,
    },
    firstTemperature: {
      type: Number,
      required: false,
    },
    firstCorrectiveMeasure: {
      type: String,
      required: false,
    },
    firstImage: {
      type: String,
      required: false,
    },
    secondTemperature: {
      type: Number,
      required: false,
    },
    secondCorrectiveMeasure: {
      type: String,
      required: false,
    },
    secondImage: {
      type: String,
      required: false,
    },
    observations: {
      type: String,
      required: false,
    },
    blockIndex: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
); // Não criar _id para cada bloco

// Schema principal
const temperatureEquipmentSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
  formattedDate: {
    type: String,
    required: false,
  },
  user: {
    userId: String,
    email: String,
    name: String,
    role: String,
  },
  // ✅ DEFININDO CORRETAMENTE como array de subdocumentos
  blocks: {
    type: [equipmentBlockSchema],
    default: [],
  },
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

module.exports = mongoose.model(
  "TemperatureEquipment",
  temperatureEquipmentSchema
);
