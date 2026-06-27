const express = require('express');
const {
  getAppointments,
  getAppointment,
  bookAppointment,
  updateAppointmentStatus,
  rescheduleAppointment,
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getAppointments)
  .post(bookAppointment);

router.route('/:id')
  .get(getAppointment);

router.put('/:id/status', updateAppointmentStatus);
router.put('/:id/reschedule', rescheduleAppointment);

module.exports = router;
