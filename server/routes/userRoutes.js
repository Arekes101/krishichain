const { Router } = require('express');
const users = require('../controllers/userController');
const { authenticate, endSession } = require('../middleware/auth');

const router = Router();

router.post('/challenge', users.challenge);
router.post('/register', users.registerUser);
router.post('/login', users.loginUser);
router.post('/logout', (req, res) => {
  endSession(res);
  res.json({ success: true });
});
router.get('/me', authenticate, users.getCurrentUser);
router.get('/all', users.getAllUsers);

module.exports = router;
