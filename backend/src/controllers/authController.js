const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const JWT_SECRET = process.env.JWT_SECRET || "qualitycontrol_default_secret_key_2026";

// Registrar novo usuário
exports.register = async (req, res) => {
  try {
    const { email, password, name, role, crn, restaurantId, restaurantName } = req.body;

    // Verificar se usuário já existe
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "Email já cadastrado" });
    }

    // Criptografar senha
    const hashedPassword = await bcrypt.hash(password, 10);

    // Criar usuário com senha criptografada e role
    const user = new User({
      email,
      password: hashedPassword,
      name,
      role: role || "manipulador",
      crn: crn || "",
      restaurantId: restaurantId || "rest-1",
      restaurantName: restaurantName || "Restaurante Principal",
      restaurants: [
        {
          id: restaurantId || "rest-1",
          name: restaurantName || "Restaurante Principal",
          cnpj: "12.345.678/0001-90",
          role: role || "manipulador"
        }
      ]
    });

    await user.save();

    // Gerar token JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.status(201).json({
      success: true,
      message: "Usuário criado com sucesso",
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        crn: user.crn,
        restaurantId: user.restaurantId,
        restaurantName: user.restaurantName,
        restaurants: user.restaurants
      },
    });
  } catch (error) {
    console.error("Erro ao registrar usuário:", error);
    res.status(500).json({ error: "Erro ao registrar usuário" });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar usuário
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Credenciais inválidas",
      });
    }

    // Verificar senha
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        error: "Credenciais inválidas",
      });
    }

    // Gerar token JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      success: true,
      message: "Login realizado com sucesso",
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        crn: user.crn,
        restaurantId: user.restaurantId,
        restaurantName: user.restaurantName,
        restaurants: user.restaurants
      },
    });
  } catch (error) {
    console.error("Erro ao fazer login:", error);
    res.status(500).json({ error: "Erro ao fazer login" });
  }
};

// Obter dados do usuário logado (Perfil & RBAC)
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ error: "Erro ao carregar perfil" });
  }
};
