const cron = require("node-cron");
const TemperatureEquipment = require("../models/TemperatureEquipment");
const TemperatureOil = require("../models/TemperatureOil");
const Hygienization = require("../models/Hygienization");

// Executar todo dia à meia-noite
exports.start = () => {
  cron.schedule("0 0 * * *", async () => {
    console.log("🔄 Iniciando limpeza diária de dados...");

    try {
      // ANVISA RDC 216/04: Registros sanitários devem ser guardados por no mínimo 90 dias
      const retentionLimit = new Date();
      retentionLimit.setDate(retentionLimit.getDate() - 90);

      // Excluir apenas dados anteriores ao limite regulamentar de 90 dias
      await TemperatureEquipment.deleteMany({
        date: { $lt: retentionLimit },
      });

      await TemperatureOil.deleteMany({
        date: { $lt: retentionLimit },
      });

      await Hygienization.deleteMany({
        date: { $lt: retentionLimit },
      });

      console.log("✅ Limpeza de registros (>90 dias) concluída conforme RDC 216");
    } catch (error) {
      console.error("❌ Erro na limpeza:", error);
    }
  });
};
