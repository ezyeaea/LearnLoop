// Token шалгах ба эрх шалгах middleware
const jwt = require('jsonwebtoken');
require('dotenv').config();

if (!process.env.JWT_SECRET) throw new Error('.env файлд JWT_SECRET тохируулаагүй байна');

// Authorization: Bearer <token> header-ийг шалгана. Зөв бол req.user-д хадгална
function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Нэвтрэх шаардлагатай' });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id: p.id, username: p.username, role: p.role };
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token хүчингүй эсвэл хугацаа дууссан' });
  }
}

// Зөвхөн заасан үүрэгтэй хэрэглэгчийг нэвтрүүлнэ (authenticate-ийн дараа ашиглана)
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Танд энэ үйлдлийг хийх эрх байхгүй' });
    next();
  };
}

module.exports = { authenticate, requireRole };