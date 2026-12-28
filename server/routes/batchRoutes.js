const { Router } = require('express');
const multer = require('multer');
const batches = require('../controllers/batchController');
const { authenticate, authorize, ownId } = require('../middleware/auth');
const { uploadToIPFS } = require('../services/ipfsService');
const { HttpError } = require('../utils/httpError');

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, done) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
      ? done(null, true)
      : done(new HttpError(400, 'Only JPEG, PNG and WebP images are allowed'))
});

router.post('/create', authenticate, authorize('farmer'), batches.createBatch);
router.post('/upload-image', authenticate, authorize('farmer'), upload.single('image'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'image is required');
  res.json({ success: true, data: await uploadToIPFS(req.file.buffer, req.file.originalname) });
});
router.get('/search', batches.searchBatches);
router.get('/farmer/:farmerId', authenticate, ownId('farmerId'), batches.getFarmerBatches);
router.get('/owner/:userId', authenticate, ownId('userId'), batches.getOwnedBatches);
router.get('/:id/history', batches.getBatchHistory);

module.exports = router;
