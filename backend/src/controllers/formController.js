const TemperatureEquipment = require("../models/TemperatureEquipment.js");
const TemperatureOil = require("../models/TemperatureOil.js");
const Hygienization = require("../models/Hygienization.js");

// Salvar formulário de temperatura de equipamento
exports.saveTemperatureEquipment = async (req, res) => {
  try {
    const formData = req.body;
    formData.user = req.user;

    const form = new TemperatureEquipment(formData);
    await form.save();

    res.status(201).json({
      success: true,
      message: "Formulário de temperatura de equipamento salvo!",
      data: { id: form._id },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Erro ao salvar formulário",
      details: error.message,
    });
  }
};

// Salvar formulário de temperatura do óleo
exports.saveTemperatureOil = async (req, res) => {
  try {
    const formData = req.body;
    formData.user = req.user;

    const form = new TemperatureOil(formData);
    await form.save();

    res.status(201).json({
      success: true,
      message: "Formulário de temperatura do óleo salvo!",
      data: { id: form._id },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Erro ao salvar formulário",
      details: error.message,
    });
  }
};

// Salvar formulário de higienização
exports.saveHygienization = async (req, res) => {
  try {
    const formData = req.body;
    formData.user = req.user;

    const form = new Hygienization(formData);
    await form.save();

    res.status(201).json({
      success: true,
      message: "Formulário de higienização salvo!",
      data: { id: form._id },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: "Erro ao salvar formulário",
      details: error.message,
    });
  }
};

// Listar formulários por tipo (com paginação)
exports.getForms = async (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;
    let Model;

    switch (type) {
      case "temperature-equipment":
        Model = TemperatureEquipment;
        break;
      case "temperature-oil":
        Model = TemperatureOil;
        break;
      case "hygienization":
        Model = Hygienization;
        break;
      default:
        return res.status(400).json({ error: "Tipo de formulário inválido" });
    }

    const forms = await Model.find({ "user.userId": req.user.userId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Model.countDocuments({
      "user.userId": req.user.userId,
    });

    res.json({
      success: true,
      data: forms,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Erro ao buscar formulários" });
  }
};
