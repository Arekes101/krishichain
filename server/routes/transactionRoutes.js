const { Router } = require('express');
const transactions = require('../controllers/transactionController');
const { authenticate, authorize, ownId } = require('../middleware/auth');

const router = Router();
router.use(authenticate);

router.post('/request', authorize('trader', 'retailer'), transactions.createTransactionRequest);
router.post('/respond', transactions.respondToRequest);
router.get('/requests/seller/:sellerId', ownId('sellerId'), transactions.getSellerRequests);
router.get('/requests/buyer/:buyerId', ownId('buyerId'), transactions.getBuyerRequests);

module.exports = router;
