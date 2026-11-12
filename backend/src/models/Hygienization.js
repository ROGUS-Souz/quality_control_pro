const mongoose = require("mongoose");

const hygienizationSchema = new mongoose.Schema({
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
      productName: String,
      supplier: String,
      batchNumber: String,
      temperature: Number,
      appearance: String,
      smell: String,
      color: String,
      firstImage: String,
      firstCorrectiveMeasure: String,
      secondImage: String,
      secondCorrectiveMeasure: String,
      observations: String,
      blockIndex: Number,
      status: {
        type: String,
        default: "conforme",
        enum: ["conforme", "nao-conforme", "pendente"],
      },
    },
  ],
  generalObservations: String,
  inspectorName: String,
  inspectorSignature: String,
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

module.exports = mongoose.model("Hygienization", hygienizationSchema);
