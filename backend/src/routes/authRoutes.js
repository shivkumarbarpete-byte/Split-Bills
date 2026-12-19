// Auth routes: login (public), current user info and user list (protected).
const router = require('express').Router();
const auth = require('../middleware/auth');
const { login, me, listUsers } = require('../controllers/authController');

router.post('/login', login);
router.get('/me', auth, me);
router.get('/users', auth, listUsers);

module.exports = router;
