const express = require('express');
const {
  getMedicines,
  getMedicine,
  createMedicine,
  updateMedicine,
  deleteMedicine,
} = require('../controllers/medicineController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getMedicines)
  .post(authorizeRoles('Super Admin', 'Admin', 'Pharmacist'), createMedicine);

router.route('/:id')
  .get(getMedicine)
  .put(authorizeRoles('Super Admin', 'Admin', 'Pharmacist'), updateMedicine)
  .delete(authorizeRoles('Super Admin', 'Admin'), deleteMedicine);

module.exports = router;
