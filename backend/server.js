// Express server-ийн үндсэн файл
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// frontend хавтсыг статик файлаар үйлчилнэ
app.use(express.static(path.join(__dirname, '../frontend')));

// Оруулсан файлууд (PDF болон зургийг хөтөч дээр шууд нээж харна, бусад нь татагдана)
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res, filePath) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const inline = /\.(pdf|png|jpe?g)$/i.test(filePath);
    res.setHeader('Content-Disposition', inline ? 'inline' : 'attachment');
  }
}));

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

app.listen(process.env.PORT || 3000, () => {
  console.log('Server ажиллаж байна: http://localhost:' + (process.env.PORT || 3000));
});