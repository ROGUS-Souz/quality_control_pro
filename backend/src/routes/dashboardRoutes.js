const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const { checkRole } = require("../middleware/auth");
const { getGestaoMetrics, getQualidadeMetrics } = require("../controllers/dashboardController");

// Rotas protegidas por autenticação e RBAC
router.get("/gestao", auth, checkRole(["admin", "supervisor", "gestor"]), getGestaoMetrics);
router.get("/qualidade", auth, checkRole(["admin", "supervisor", "gestor", "nutricionista"]), getQualidadeMetrics);

module.exports = router;
