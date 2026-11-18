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

// Серверийн төлөв шалгах route
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Бүртгэл, нэвтрэлтийн route-ууд (/api/register, /api/login)
app.use('/api', require('./routes/auth'));

// Багш, хичээл, даалгавар, илгээлт, сэтгэгдлийн route-уудыг холбоно
app.use('/api/teachers', require('./routes/teachers'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/comments', require('./routes/comments'));

app.listen(process.env.PORT || 3000, () => {
  console.log('Server ажиллаж байна: http://localhost:' + (process.env.PORT || 3000));
});