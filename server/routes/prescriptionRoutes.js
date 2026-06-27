const express = require('express');
const {
  getPrescriptions,
  getPrescription,
  createPrescription,
  updatePrescription,
  deletePrescription,
  printPrescription,
} = require('../controllers/prescriptionController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getPrescriptions)
  .post(authorizeRoles('Super Admin', 'Admin', 'Doctor'), createPrescription);

router.route('/:id')
  .get(getPrescription)
  .put(authorizeRoles('Super Admin', 'Admin', 'Doctor'), updatePrescription)
  .delete(authorizeRoles('Super Admin', 'Admin', 'Doctor'), deletePrescription);

router.get('/:id/print', printPrescription);

module.exports = router;
