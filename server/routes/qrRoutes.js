const { Router } = require('express');
const { generateQR } = require('../controllers/qrController');
const { authenticate, authorize } = require('../middleware/auth');

const router = Router();

router.post('/generate', authenticate, authorize('retailer'), generateQR);

module.exports = router;
