const jwt = require("jsonwebtoken");

const auth = (req, res, next) => {
  const authHeader = req.header("Authorization");
  
  if (!authHeader) {
    return res.status(401).json({ error: "Acesso negado. Token não fornecido." });
  }

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) {
    return res.status(401).json({ error: "Acesso negado. Formato de token inválido." });
  }

  try {
    const secret = process.env.JWT_SECRET || "qualitycontrol_default_secret_key_2026";
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }
};

// Middleware para autorização baseada em cargos (RBAC)
const checkRole = (allowedRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Usuário não autenticado." });
    }

    const userRole = req.user.role;
    // 'admin' tem acesso a tudo por convenção
    if (userRole === "admin" || allowedRoles.includes(userRole)) {
      return next();
    }

    return res.status(403).json({ 
      error: "Acesso negado. Seu perfil não possui permissão para executar esta ação.",
      requiredRoles: allowedRoles,
      currentRole: userRole
    });
  };
};

module.exports = auth;
module.exports.auth = auth;
module.exports.checkRole = checkRole;
