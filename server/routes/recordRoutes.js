const express = require('express');
const {
  getPatientRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
  uploadRecordAttachment,
} = require('../controllers/recordController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .post(authorizeRoles('Super Admin', 'Admin', 'Doctor', 'Nurse'), createRecord);

router.route('/:id')
  .get(getRecord)
  .put(authorizeRoles('Super Admin', 'Admin', 'Doctor', 'Nurse'), updateRecord)
  .delete(authorizeRoles('Super Admin', 'Admin', 'Doctor'), deleteRecord);

router.get('/patient/:patientId', getPatientRecords);

router.post('/:id/upload', authorizeRoles('Super Admin', 'Admin', 'Doctor', 'Nurse'), uploadSingle, uploadRecordAttachment);

module.exports = router;
