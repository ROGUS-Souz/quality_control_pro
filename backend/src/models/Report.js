const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema({
  reportId: {
    type: String,
    required: true,
    unique: true,
  },
  date: {
    type: Date,
    required: true,
    default: Date.now,
  },
  formattedDate: String,
  reportDate: String, // Data do relatório (ex: "15 de dezembro de 2025")
  user: {
    userId: String,
    email: String,
    name: String,
    role: String,
  },
  reportType: {
    type: String,
    required: true,
    enum: ["daily", "weekly", "monthly", "custom"],
  },
  includedForms: {
    temperatureEquipment: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "TemperatureEquipment",
      },
    ],
    temperatureOil: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "TemperatureOil",
      },
    ],
    hygienization: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Hygienization",
      },
    ],
  },
  pdfUrl: String, // URL do PDF no Cloudinary
  pdfPath: String, // Caminho local do arquivo
  fileName: String,
  fileSize: Number,
  pages: Number,
  summary: {
    totalForms: Number,
    temperatureEquipmentCount: Number,
    temperatureOilCount: Number,
    hygienizationCount: Number,
    conformItems: Number,
    nonConformItems: Number,
    pendingItems: Number,
  },
  generatedAt: {
    type: Date,
    default: Date.now,
  },
  expiresAt: {
    type: Date,
    // Relatórios expiram após 30 dias (dados crus são apagados, PDFs persistem)
    default: () => new Date(+new Date() + 30 * 24 * 60 * 60 * 1000),
  },
  status: {
    type: String,
    default: "generated",
    enum: ["generating", "generated", "downloaded", "archived", "expired"],
  },
});

module.exports = mongoose.model("Report", reportSchema);
