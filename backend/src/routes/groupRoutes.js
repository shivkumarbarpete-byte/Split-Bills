// Group routes (all protected by JWT auth): groups, expenses, and settle-up payments.
const router = require('express').Router();
const auth = require('../middleware/auth');
const c = require('../controllers/groupController');

router.use(auth);
router.post('/', c.createGroup);
router.get('/', c.listGroups);
router.get('/:id', c.getGroup);
router.post('/:id/expenses', c.addExpense);
router.post('/:id/settlements', c.addSettlement);

module.exports = router;
