// Оруулсан файлыг зөвхөн эрхтэй хэрэглэгчид өгнө
const path = require('path');
const express = require('express');
const pool = require('../db');
const { authenticate } = require('../middleware/auth');
const { canReadAssignment, canReadSubmission } = require('../permissions');
const router = express.Router();

const DIR = path.join(__dirname, '..', 'uploads');

// GET /api/files/:name  (Authorization: Bearer token шаардана)
router.get('/:name', authenticate, async (req, res) => {
  const name = path.basename(req.params.name);
  try {
    let allowed = false;
    let found = false;

    const [asg] = await pool.query('SELECT id FROM assignments WHERE file_path = ?', [name]);
    if (asg.length) {
      found = true;
      allowed = await canReadAssignment(asg[0].id, req.user);
    }
    if (!allowed) {
      const [subs] = await pool.query('SELECT id FROM submissions WHERE file_path = ?', [name]);
      if (subs.length) {
        found = true;
        allowed = await canReadSubmission(subs[0].id, req.user);
      }
    }
    if (!found) return res.status(404).json({ error: 'Файл олдсонгүй' });
    if (!allowed) return res.status(403).json({ error: 'Танд энэ файлыг харах эрх байхгүй' });

    const inline = /\.(pdf|png|jpe?g)$/i.test(name);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', inline ? 'inline' : 'attachment');
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(path.join(DIR, name), (err) => {
      if (err && !res.headersSent) res.status(404).json({ error: 'Файл олдсонгүй' });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Серверийн алдаа' });
  }
});

module.exports = router;