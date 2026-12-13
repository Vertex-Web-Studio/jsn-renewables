const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = process.env.VERCEL
  ? path.resolve('/tmp', 'uploads')
  : path.resolve(__dirname, '../../public/uploads');
const PROJECTS_DIR = path.join(UPLOAD_ROOT, 'projects');
const GALLERY_DIR = path.join(UPLOAD_ROOT, 'gallery');
const BROCHURE_DIR = path.join(UPLOAD_ROOT, 'brochures');

[PROJECTS_DIR, GALLERY_DIR, BROCHURE_DIR].forEach((dir) => {
  try {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  } catch (_) {}
});

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const sub = file.fieldname === 'galleryImages' ? GALLERY_DIR : PROJECTS_DIR;
    cb(null, sub);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTS.has(ext) ? ext : '.jpg';
    const unique = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`;
    cb(null, unique);
  }
});

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
    return cb(new Error('Invalid file type. Only JPG, JPEG, PNG, and WebP images are allowed.'));
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 12
  }
});

const brochureStorage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, BROCHURE_DIR);
  },
  filename(req, file, cb) {
    const unique = `jsn-brochure-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.pdf`;
    cb(null, unique);
  }
});

const brochureUpload = multer({
  storage: brochureStorage,
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype !== 'application/pdf' || ext !== '.pdf') {
      return cb(new Error('Invalid brochure file. Only PDF files (.pdf) are allowed.'));
    }
    return cb(null, true);
  },
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 1
  }
});

function toPublicUploadPath(file) {
  if (file.fieldname === 'brochureFile') return `/uploads/brochures/${file.filename}`;
  const folder = file.fieldname === 'galleryImages' ? 'gallery' : 'projects';
  return `/uploads/${folder}/${file.filename}`;
}

function deleteLocalUpload(publicPath) {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return false;
  const rel = publicPath.replace(/^\/uploads\//, '');
  const full = path.resolve(UPLOAD_ROOT, rel);
  if (!full.startsWith(UPLOAD_ROOT)) return false;
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    fs.unlinkSync(full);
    return true;
  }
  return false;
}

module.exports = { upload, brochureUpload, toPublicUploadPath, deleteLocalUpload };
