
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, '../frontend')));
// Оруулсан файлууд (хөтөч дээр нээхгүй, зөвхөн татна)
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'attachment');
  }
}));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api', require('./routes/auth'));

app.use('/api/teachers', require('./routes/teachers'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/assignments', require('./routes/assignments'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/comments', require('./routes/comments'));

app.listen(process.env.PORT || 3000, () => {
  console.log('Server ажиллаж байна: http://localhost:' + (process.env.PORT || 3000));
});