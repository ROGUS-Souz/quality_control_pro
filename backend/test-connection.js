require("dotenv").config();
const mongoose = require("mongoose");

console.log("String de conexão:", process.env.MONGODB_URI);

async function test() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Conexão bem-sucedida!");
    await mongoose.disconnect();
  } catch (error) {
    console.error("❌ Erro de conexão:", error.message);
  }
}

test();