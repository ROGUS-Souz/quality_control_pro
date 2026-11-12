const cron = require("node-cron");
const TemperatureEquipment = require("../models/TemperatureEquipment");
const TemperatureOil = require("../models/TemperatureOil");
const Hygienization = require("../models/Hygienization");

// Executar todo dia à meia-noite
exports.start = () => {
  cron.schedule("0 0 * * *", async () => {
    console.log("🔄 Iniciando limpeza diária de dados...");

    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      // Excluir dados dos formulários (mas manter relatórios PDF)
      await TemperatureEquipment.deleteMany({
        date: { $lt: yesterday },
      });

      await TemperatureOil.deleteMany({
        date: { $lt: yesterday },
      });

      await Hygienization.deleteMany({
        date: { $lt: yesterday },
      });

      console.log("✅ Limpeza diária concluída");
    } catch (error) {
      console.error("❌ Erro na limpeza:", error);
    }
  });
};
