const express = require('express');
const {
  getStaffMembers,
  getStaffMember,
  createStaffMember,
  updateStaffMember,
  recordAttendance,
  deleteStaffMember,
} = require('../controllers/staffController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(authorizeRoles('Super Admin', 'Admin'), getStaffMembers)
  .post(authorizeRoles('Super Admin', 'Admin'), createStaffMember);

router.route('/:id')
  .get(getStaffMember)
  .put(updateStaffMember)
  .delete(authorizeRoles('Super Admin', 'Admin'), deleteStaffMember);

router.post('/:id/attendance', authorizeRoles('Super Admin', 'Admin'), recordAttendance);

module.exports = router;
