const Report = require("../models/Report");
const TemperatureEquipment = require("../models/TemperatureEquipment");
const TemperatureOil = require("../models/TemperatureOil");
const Hygienization = require("../models/Hygienization");

// Gerar relatório (versão básica - sem PDF ainda)
exports.generateReport = async (req, res) => {
  try {
    const { reportType, startDate, endDate } = req.body;

    // Buscar formulários no período
    const [equipmentForms, oilForms, hygienizationForms] = await Promise.all([
      TemperatureEquipment.find({
        "user.userId": req.user.userId,
        date: { $gte: new Date(startDate), $lte: new Date(endDate) },
      }),
      TemperatureOil.find({
        "user.userId": req.user.userId,
        date: { $gte: new Date(startDate), $lte: new Date(endDate) },
      }),
      Hygienization.find({
        "user.userId": req.user.userId,
        date: { $gte: new Date(startDate), $lte: new Date(endDate) },
      }),
    ]);

    // Criar relatório
    const report = new Report({
      reportId: `REP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      reportType,
      user: req.user,
      includedForms: {
        temperatureEquipment: equipmentForms.map((f) => f._id),
        temperatureOil: oilForms.map((f) => f._id),
        hygienization: hygienizationForms.map((f) => f._id),
      },
      summary: {
        totalForms:
          equipmentForms.length + oilForms.length + hygienizationForms.length,
        temperatureEquipmentCount: equipmentForms.length,
        temperatureOilCount: oilForms.length,
        hygienizationCount: hygienizationForms.length,
      },
    });

    await report.save();

    res.status(201).json({
      success: true,
      message: "Relatório gerado com sucesso!",
      data: report,
    });
  } catch (error) {
    res.status(500).json({ error: "Erro ao gerar relatório" });
  }
};

// Listar relatórios do usuário
exports.getUserReports = async (req, res) => {
  try {
    const reports = await Report.find({ "user.userId": req.user.userId }).sort({
      generatedAt: -1,
    });

    res.json({ success: true, data: reports });
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar relatórios" });
  }
};
