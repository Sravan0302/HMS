const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const { createAuditLog, createNotification } = require('../utils/helpers');
const { sendAppointmentEmail } = require('../services/emailService');

/**
 * @desc    Get all appointments with filters
 * @route   GET /api/appointments
 * @access  Private
 */
const getAppointments = async (req, res, next) => {
  try {
    const { doctor, patient, date, status, department } = req.query;
    const filter = {};

    // Apply filters based on roles
    if (req.user.role === 'Patient') {
      const patientProfile = await Patient.findOne({ user: req.user.id });
      if (!patientProfile) {
        return res.status(200).json({ success: true, count: 0, data: [] });
      }
      filter.patient = patientProfile._id;
    } else if (req.user.role === 'Doctor') {
      const doctorProfile = await Doctor.findOne({ user: req.user.id });
      if (!doctorProfile) {
        return res.status(200).json({ success: true, count: 0, data: [] });
      }
      filter.doctor = doctorProfile._id;
    } else {
      // Admins/Receptionists can filter dynamically
      if (doctor) filter.doctor = doctor;
      if (patient) filter.patient = patient;
    }

    if (department) filter.department = department;
    if (status) filter.status = status;
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    const appointments = await Appointment.find(filter)
      .populate('patient', 'name patientId phone age gender')
      .populate('doctor', 'name specialization consultationFee')
      .populate('department', 'name')
      .sort({ date: 1, timeSlot: 1 });

    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single appointment
 * @route   GET /api/appointments/:id
 * @access  Private
 */
const getAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'name patientId phone age gender bloodGroup address')
      .populate('doctor', 'name specialization consultationFee')
      .populate('department', 'name');

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Role check: Patient can only view their own appointment
    if (req.user.role === 'Patient') {
      const patient = await Patient.findById(appointment.patient);
      if (patient && patient.user && patient.user.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Book a new appointment
 * @route   POST /api/appointments
 * @access  Private (Admins, Receptionists, Patients)
 */
const bookAppointment = async (req, res, next) => {
  try {
    let { patient, doctor, department, date, timeSlot, notes } = req.body;

    // If booked by patient themselves, resolve their Patient Profile ID
    if (req.user.role === 'Patient') {
      const patientProfile = await Patient.findOne({ user: req.user.id });
      if (!patientProfile) {
        return res.status(400).json({ success: false, message: 'Patient profile not found' });
      }
      patient = patientProfile._id;
    }

    // Basic Validations
    if (!patient || !doctor || !department || !date || !timeSlot) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    // Check doctor availability
    const doctorObj = await Doctor.findById(doctor);
    if (!doctorObj || !doctorObj.available) {
      return res.status(400).json({ success: false, message: 'Doctor is currently not available' });
    }

    // Setup date objects
    const bookingDate = new Date(date);
    bookingDate.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Calculate queue number (total active bookings for this doctor today + 1)
    const activeBookingsCount = await Appointment.countDocuments({
      doctor,
      date: { $gte: bookingDate, $lte: endOfDay },
      status: { $ne: 'Cancelled' },
    });

    const queueNumber = activeBookingsCount + 1;

    // Create Appointment
    const appointment = await Appointment.create({
      patient,
      doctor,
      department,
      date: bookingDate,
      timeSlot,
      notes,
      queueNumber,
      status: 'Pending',
    });

    const populatedAppointment = await appointment.populate([
      { path: 'patient', select: 'name email patientId user' },
      { path: 'doctor', select: 'name specialization' },
      { path: 'department', select: 'name' }
    ]);

    // Send notifications (real-time + email)
    await createNotification({
      title: 'Appointment Booked',
      message: `Appointment registered for ${populatedAppointment.patient.name} with Dr. ${populatedAppointment.doctor.name}. Queue #: ${queueNumber}`,
      type: 'Appointment',
      recipientRole: 'Receptionist',
    });

    // Notify the Doctor
    if (doctorObj.user) {
      await createNotification({
        recipient: doctorObj.user,
        title: 'New Appointment Assigned',
        message: `You have a new patient appointment today. Queue #: ${queueNumber}`,
        type: 'Appointment',
      });
    }

    // Send confirmation email
    await sendAppointmentEmail(populatedAppointment.patient, populatedAppointment.doctor, populatedAppointment);

    await createAuditLog(
      req.user.id,
      'CREATE',
      'Appointments',
      `Booked appointment for Patient: ${populatedAppointment.patient.name} (Queue: ${queueNumber})`
    );

    res.status(201).json({ success: true, data: populatedAppointment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update appointment status (Confirm, Complete, Cancel)
 * @route   PUT /api/appointments/:id/status
 * @access  Private (Admins, Receptionists, Doctors, Nurses)
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    
    if (!['Pending', 'Confirmed', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment status' });
    }

    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'name email')
      .populate('doctor', 'name specialization user');

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    appointment.status = status;
    await appointment.save();

    // Notify Patient
    if (appointment.patient.user) {
      await createNotification({
        recipient: appointment.patient.user,
        title: 'Appointment Status Updated',
        message: `Your appointment with Dr. ${appointment.doctor.name} is now ${status}.`,
        type: 'Appointment',
      });
    }

    // Email notification
    await sendAppointmentEmail(appointment.patient, appointment.doctor, appointment);

    await createAuditLog(
      req.user.id,
      'UPDATE_STATUS',
      'Appointments',
      `Updated appointment status to ${status} for patient ${appointment.patient.name}`
    );

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reschedule appointment
 * @route   PUT /api/appointments/:id/reschedule
 * @access  Private (Admins, Receptionists, Patients)
 */
const rescheduleAppointment = async (req, res, next) => {
  try {
    const { date, timeSlot } = req.body;
    if (!date || !timeSlot) {
      return res.status(400).json({ success: false, message: 'Please provide new date and timeslot' });
    }

    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'name email')
      .populate('doctor', 'name specialization user');

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const bookingDate = new Date(date);
    bookingDate.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Calculate new queue number for the new date
    const activeBookingsCount = await Appointment.countDocuments({
      doctor: appointment.doctor._id,
      date: { $gte: bookingDate, $lte: endOfDay },
      status: { $ne: 'Cancelled' },
    });

    appointment.date = bookingDate;
    appointment.timeSlot = timeSlot;
    appointment.queueNumber = activeBookingsCount + 1;
    appointment.status = 'Pending'; // Reset to pending for re-confirmation if rescheduled

    await appointment.save();

    // Trigger emails & notifications
    await sendAppointmentEmail(appointment.patient, appointment.doctor, appointment);

    await createAuditLog(
      req.user.id,
      'UPDATE',
      'Appointments',
      `Rescheduled appointment for patient ${appointment.patient.name} to ${date}`
    );

    res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAppointments,
  getAppointment,
  bookAppointment,
  updateAppointmentStatus,
  rescheduleAppointment,
};
