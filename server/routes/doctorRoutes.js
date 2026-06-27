const express = require('express');
const {
  getDoctors,
  getDoctor,
  createDoctor,
  updateDoctor,
  deleteDoctor,
} = require('../controllers/doctorController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
  .get(getDoctors)
  .post(protect, authorizeRoles('Super Admin', 'Admin'), createDoctor);

router.route('/:id')
  .get(getDoctor)
  .put(protect, updateDoctor)
  .delete(protect, authorizeRoles('Super Admin', 'Admin'), deleteDoctor);

module.exports = router;
