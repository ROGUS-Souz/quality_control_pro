const express = require("express");
const router = express.Router();
const { register, login, getMe } = require("../controllers/authController");
const auth = require("../middleware/auth");

// @route   POST /api/auth/register
// @desc    Registrar novo usuário
// @access  Public
router.post("/register", register);

// @route   POST /api/auth/login
// @desc    Login de usuário
// @access  Public
router.post("/login", login);

// @route   GET /api/auth/me
// @desc    Carregar usuário logado e permissões RBAC
// @access  Private
router.get("/me", auth, getMe);

module.exports = router;
