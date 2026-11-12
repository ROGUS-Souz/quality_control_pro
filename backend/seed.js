require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs"); // Adicione esta linha
const User = require("./src/models/User");

async function seedAdmin() {
  try {
    console.log("🔗 Conectando...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Conectado ao MongoDB");

    const adminExists = await User.findOne({
      email: "admin@qualitycontrol.com",
    });

    if (!adminExists) {
      console.log("Criando usuário admin...");

      // Criptografa a senha MANUALMENTE
      const hashedPassword = await bcrypt.hash("123456", 10);

      const admin = new User({
        email: "admin@qualitycontrol.com",
        password: hashedPassword, // Use a senha criptografada
        name: "Administrador",
        role: "admin",
      });

      await admin.save();
      console.log(
        "✅ Admin criado! Email: admin@qualitycontrol.com | Senha: 123456"
      );
    } else {
      console.log("⚠️ Admin já existe");
    }

    await mongoose.disconnect();
    console.log("✅ Finalizado");
    process.exit(0);
  } catch (error) {
    console.error("❌ Erro:", error.message);
    process.exit(1);
  }
}

seedAdmin();
