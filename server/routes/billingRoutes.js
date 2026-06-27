const express = require('express');
const {
  getInvoices,
  getInvoice,
  createInvoice,
  processPayment,
  printInvoice,
} = require('../controllers/billingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getInvoices)
  .post(authorizeRoles('Super Admin', 'Admin', 'Accountant'), createInvoice);

router.route('/:id')
  .get(getInvoice);

router.put('/:id/pay', authorizeRoles('Super Admin', 'Admin', 'Accountant'), processPayment);
router.get('/:id/print', printInvoice);

module.exports = router;
