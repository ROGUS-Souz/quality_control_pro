const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const {
  saveTemperatureEquipment,
  saveTemperatureOil,
  saveHygienization,
  getForms,
} = require("../controllers/formController");

// Todas as rotas de formulário requerem autenticação
router.use(authMiddleware);

// Salvar formulários
router.post("/temperature-equipment", saveTemperatureEquipment);
router.post("/temperature-oil", saveTemperatureOil);
router.post("/hygienization", saveHygienization);

// Listar formulários
router.get("/", getForms);

module.exports = router;
