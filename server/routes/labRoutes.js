const express = require('express');
const {
  getLabTests,
  getLabTest,
  createLabTest,
  updateLabTest,
  uploadLabReport,
  deleteLabTest,
} = require('../controllers/labController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getLabTests)
  .post(authorizeRoles('Super Admin', 'Admin', 'Doctor'), createLabTest);

router.route('/:id')
  .get(getLabTest)
  .put(authorizeRoles('Super Admin', 'Admin', 'Laboratory Staff'), updateLabTest)
  .delete(authorizeRoles('Super Admin', 'Admin'), deleteLabTest);

router.post('/:id/upload', authorizeRoles('Super Admin', 'Admin', 'Laboratory Staff'), uploadSingle, uploadLabReport);

module.exports = router;
