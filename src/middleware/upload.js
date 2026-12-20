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
  if (!full.startsWith(UPLOAD_ROOT + path.sep)) return false;
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    fs.unlinkSync(full);
    return true;
  }
  return false;
}

function hasValidMagicBytes(filePath, allowedType) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;
    if (allowedType === 'pdf') {
      return buf.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const isWebp =
      bytesRead >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';
    return isJpeg || isPng || isWebp;
  } catch (_) {
    return false;
  }
}

function verifyUploadedFiles(allowedType = 'image') {
  return (req, res, next) => {
    const files = [];
    if (req.file) files.push(req.file);
    if (Array.isArray(req.files)) files.push(...req.files);
    else if (req.files && typeof req.files === 'object') {
      Object.values(req.files).forEach((arr) => {
        if (Array.isArray(arr)) files.push(...arr);
      });
    }

    for (const file of files) {
      if (!file.path || !hasValidMagicBytes(file.path, allowedType)) {
        for (const f of files) {
          try {
            if (f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path);
          } catch (_) {}
        }
        const msg =
          allowedType === 'pdf'
            ? 'Invalid file type. Uploaded file is not a valid PDF document.'
            : 'Invalid file type. Uploaded file is not a valid JPG, PNG, or WebP image.';
        return res.status(400).json({ error: msg });
      }
    }
    return next();
  };
}

module.exports = { upload, brochureUpload, toPublicUploadPath, deleteLocalUpload, verifyUploadedFiles };
