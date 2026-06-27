const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { createAuditLog } = require('../utils/helpers');

/**
 * @desc    Get all doctors with filters
 * @route   GET /api/doctors
 * @access  Public
 */
const getDoctors = async (req, res, next) => {
  try {
    const { department, specialization, available, search } = req.query;
    const filter = {};

    if (department) filter.department = department;
    if (specialization) filter.specialization = new RegExp(specialization, 'i');
    if (available) filter.available = available === 'true';

    // Global Search (Doctor Name)
    if (search) {
      filter.name = new RegExp(search, 'i');
    }

    const doctors = await Doctor.find(filter).populate('department');
    res.status(200).json({ success: true, count: doctors.length, data: doctors });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single doctor details
 * @route   GET /api/doctors/:id
 * @access  Public
 */
const getDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id).populate('department');
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new doctor (Provision user login + doctor profile)
 * @route   POST /api/doctors
 * @access  Private/Admin
 */
const createDoctor = async (req, res, next) => {
  try {
    const { name, email, password, phone, specialization, consultationFee, department, schedule, photo } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Create User login account first
    const user = await User.create({
      name,
      email,
      password: password || 'Welcome@123', // Default temporary password
      role: 'Doctor',
    });

    // Create Doctor Profile
    const doctor = await Doctor.create({
      user: user._id,
      name,
      email,
      phone,
      specialization,
      consultationFee,
      department,
      schedule: schedule || [],
      photo: photo || '',
    });

    await createAuditLog(req.user.id, 'CREATE', 'Doctors', `Provisioned doctor ${name} and user login`);

    res.status(201).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update doctor details
 * @route   PUT /api/doctors/:id
 * @access  Private/Admin or Doctor owner
 */
const updateDoctor = async (req, res, next) => {
  try {
    let doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Ensure only Admins or the Doctor themselves can update
    if (req.user.role !== 'Admin' && req.user.role !== 'Super Admin' && req.user.id !== doctor.user.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this profile' });
    }

    doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('department');

    // Also update User name if provided
    if (req.body.name) {
      await User.findByIdAndUpdate(doctor.user, { name: req.body.name });
    }

    await createAuditLog(req.user.id, 'UPDATE', 'Doctors', `Updated doctor profile: ${doctor.name}`);

    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete doctor
 * @route   DELETE /api/doctors/:id
 * @access  Private/Admin
 */
const deleteDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    // Delete associated User login account
    await User.findByIdAndDelete(doctor.user);
    // Delete profile
    await doctor.deleteOne();

    await createAuditLog(req.user.id, 'DELETE', 'Doctors', `Removed doctor ${doctor.name} and associated login`);

    res.status(200).json({ success: true, message: 'Doctor removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDoctors,
  getDoctor,
  createDoctor,
  updateDoctor,
  deleteDoctor,
};
