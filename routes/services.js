const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { createService, getServices, getService } = require('../controllers/serviceController');
const { protect } = require('../middleware/auth');

// Multer storage for service images
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `service_${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const isValid = allowed.test(path.extname(file.originalname).toLowerCase()) &&
    allowed.test(file.mimetype);
  if (isValid) return cb(null, true);
  cb(new Error('Only image files (jpg, png, webp) are allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

router.use(protect);

router.route('/').get(getServices).post(upload.array('images', 5), createService);
router.route('/:id').get(getService);

module.exports = router;
