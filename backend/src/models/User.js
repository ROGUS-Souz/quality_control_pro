const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  // Níveis de abstração e perfis operacionais:
  // - 'manipulador': Operacional de cozinha (apenas aferições diárias, fotos de termômetro e recebimento)
  // - 'nutricionista': Responsável Técnica / RT (laudos, auditorias sanitárias RDC 216, fichas nutricionais e alergênicos RDC 727)
  // - 'gestor': Franqueador, proprietário, gerente geral (visão financeira, CMV, perdas e multi-unidades)
  // - 'admin' / 'supervisor' / 'user': compatibilidade legada
  role: {
    type: String,
    default: "manipulador",
    enum: ["admin", "supervisor", "user", "gestor", "nutricionista", "manipulador"],
  },
  // Registro profissional para nutricionistas / RT
  crn: {
    type: String,
    default: "",
    trim: true,
  },
  // Unidade ativa principal
  restaurantId: {
    type: String,
    default: "rest-1",
  },
  restaurantName: {
    type: String,
    default: "Restaurante Principal",
  },
  // Multi-loja para consultores e redes
  restaurants: [
    {
      id: { type: String, required: true },
      name: { type: String, required: true },
      cnpj: { type: String, default: "" },
      role: { type: String, default: "gestor" }
    }
  ],
  active: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Método para comparar senhas
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
