// Express server-ийн үндсэн файл
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Серверийн төлөв шалгах route
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Хичээл, даалгавар, илгээлтийн route-уудыг холбоно
app.use('/api/courses', require('./routes/courses'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/comments', require('./routes/comments'));
app.listen(process.env.PORT || 3000, () => {
  console.log('Server ажиллаж байна: http://localhost:' + (process.env.PORT || 3000));
});