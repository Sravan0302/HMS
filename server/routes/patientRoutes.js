const express = require('express');
const {
  getPatients,
  getPatient,
  createPatient,
  updatePatient,
  deletePatient,
  uploadDocument,
} = require('../controllers/patientController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(authorizeRoles('Super Admin', 'Admin', 'Doctor', 'Nurse', 'Receptionist', 'Laboratory Staff'), getPatients)
  .post(authorizeRoles('Super Admin', 'Admin', 'Receptionist'), createPatient);

router.route('/:id')
  .get(getPatient)
  .put(updatePatient)
  .delete(authorizeRoles('Super Admin', 'Admin'), deletePatient);

router.post('/:id/upload', uploadSingle, uploadDocument);

module.exports = router;
