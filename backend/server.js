// Express server-ийн үндсэн файл
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

process.on('uncaughtException', (e) => console.error('Алдаа:', e));
process.on('unhandledRejection', (e) => console.error('Алдаа:', e));

const app = express();

const origins = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
if (origins.length === 0) console.warn('АНХААРУУЛГА: CORS_ORIGIN тохируулаагүй тул бүх origin зөвшөөрөгдөж байна');
app.use(cors(origins.length ? { origin: origins } : undefined));
app.use(express.json());

// Нууц эсвэл шаардлагагүй файлуудыг (мобайл төсөл, тохиргоо) нийтэд өгөхгүй
app.use((req, res, next) => {
  if (/^\/(android|ios|node_modules)(\/|$)|^\/(package(-lock)?\.json|capacitor\.config\.json)$/i.test(req.path)) {
    return res.status(404).end();
  }
  next();
});

// frontend хавтсыг статик файлаар үйлчилнэ
app.use(express.static(path.join(__dirname, '../frontend')));

// Серверийн төлөв шалгах route
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Бүртгэл, нэвтрэлт болон бусад route-ууд
app.use('/api', require('./routes/auth'));
app.use('/api/teachers', require('./routes/teachers'));
app.use('/api/classes', require('./routes/classes'));
app.use('/api/users', require('./routes/users'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/questions', require('./routes/questions'));
app.use('/api/files', require('./routes/files'));

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log('Server ажиллаж байна: http://localhost:' + PORT);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error('Сервер асаж чадсангүй: порт ' + PORT + ' өөр програмд эзлэгдсэн байна');
  } else {
    console.error('Сервер асаж чадсангүй:', err.message);
  }
  process.exit(1);
});