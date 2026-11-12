const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const {
  generateReport,
  getUserReports,
} = require("../controllers/reportController");

// Todas as rotas de relatório requerem autenticação
router.use(authMiddleware);

// @route   POST /api/reports/generate
// @desc    Gerar novo relatório
// @access  Private
router.post("/generate", generateReport);

// @route   GET /api/reports
// @desc    Listar relatórios do usuário
// @access  Private
router.get("/", getUserReports);

// @route   GET /api/reports/:id
// @desc    Baixar relatório PDF
// @access  Private
router.get("/:id", (req, res) => {
  res.json({
    success: true,
    message: "Endpoint de download funcionando",
    reportId: req.params.id,
  });
});

module.exports = router;
