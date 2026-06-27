const express = require('express');
const {
  getDepartments,
  getDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
  .get(getDepartments)
  .post(protect, authorizeRoles('Super Admin', 'Admin'), createDepartment);

router.route('/:id')
  .get(getDepartment)
  .put(protect, authorizeRoles('Super Admin', 'Admin'), updateDepartment)
  .delete(protect, authorizeRoles('Super Admin', 'Admin'), deleteDepartment);

module.exports = router;
