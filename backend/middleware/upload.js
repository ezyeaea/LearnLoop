// Файл хүлээн авах (multer) ба файл устгах туслах функцүүд
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(DIR, { recursive: true });

// Зөвшөөрөгдсөн өргөтгөлүүд. html, svg, js зэргийг хориглосон
const ALLOWED = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.zip', '.png', '.jpg', '.jpeg'];

// Файлыг санамсаргүй нэрээр хадгална (хэрэглэгчийн өгсөн нэрийг ашиглахгүй)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DIR),
  filename: (req, file, cb) =>
    cb(null, Date.now() + '-' + crypto.randomBytes(6).toString('hex') + path.extname(file.originalname).toLowerCase())
});

const uploader = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED.includes(ext)) return cb(new Error('BAD_TYPE'));
    cb(null, true);
  }
});

// Заасан нэртэй нэг файлыг хүлээн авна. Алдааг ойлгомжтой JSON болгоно
function upload(field) {
  return (req, res, next) => {
    uploader.single(field)(req, res, (err) => {
      if (!err) return next();
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Файл 5MB-аас бага байх ёстой' });
      if (err.message === 'BAD_TYPE') return res.status(400).json({ error: 'Зөвшөөрөгдсөн файл: ' + ALLOWED.join(' ') });
      console.error(err);
      res.status(400).json({ error: 'Файл хүлээн авч чадсангүй' });
    });
  };
}

// Файлыг дискээс устгана (алдаа гарвал үл тоомсорлоно)
function removeFile(name) {
  if (!name) return;
  fs.unlink(path.join(DIR, path.basename(name)), () => {});
}

module.exports = { upload, removeFile };