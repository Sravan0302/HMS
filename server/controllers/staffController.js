const Staff = require('../models/Staff');
const User = require('../models/User');
const { createAuditLog } = require('../utils/helpers');

/**
 * @desc    Get all staff members
 * @route   GET /api/staff
 * @access  Private (Admins only)
 */
const getStaffMembers = async (req, res, next) => {
  try {
    const { role, status } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (status) filter.status = status;

    const staff = await Staff.find(filter)
      .populate('department', 'name')
      .sort({ name: 1 });

    res.status(200).json({ success: true, count: staff.length, data: staff });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single staff profile
 * @route   GET /api/staff/:id
 * @access  Private (Admins or Staff owner)
 */
const getStaffMember = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id)
      .populate('department', 'name')
      .populate('user', 'email avatar');

    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    res.status(200).json({ success: true, data: staff });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new staff member (Admin registers staff + login account)
 * @route   POST /api/staff
 * @access  Private/Admin
 */
const createStaffMember = async (req, res, next) => {
  try {
    const { name, email, password, phone, role, department, salary, shifts } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    // Determine mapped system login role
    let systemRole = 'Receptionist';
    if (['Nurse', 'Laboratory Staff', 'Pharmacist', 'Accountant'].includes(role)) {
      systemRole = role;
    }

    // Create User login credentials
    const user = await User.create({
      name,
      email,
      password: password || 'Staff@123',
      role: systemRole,
    });

    // Create Staff Profile
    const staff = await Staff.create({
      user: user._id,
      name,
      phone,
      role,
      department: department || null,
      salary: salary || 0,
      shifts: shifts || [],
    });

    await createAuditLog(
      req.user.id,
      'CREATE',
      'Staff',
      `Provisioned staff profile and account for ${name} (${role})`
    );

    res.status(201).json({ success: true, data: staff });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update staff profile / settings
 * @route   PUT /api/staff/:id
 * @access  Private (Admins or Staff owner)
 */
const updateStaffMember = async (req, res, next) => {
  try {
    let staff = await Staff.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    // Role Guard: Staff can only edit their own profile details
    if (req.user.role !== 'Admin' && req.user.role !== 'Super Admin' && req.user.id !== staff.user.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this profile' });
    }

    staff = await Staff.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('department');

    if (req.body.name) {
      await User.findByIdAndUpdate(staff.user, { name: req.body.name });
    }

    await createAuditLog(
      req.user.id,
      'UPDATE',
      'Staff',
      `Updated staff profile for ${staff.name}`
    );

    res.status(200).json({ success: true, data: staff });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Record attendance log for staff member
 * @route   POST /api/staff/:id/attendance
 * @access  Private/Admin
 */
const recordAttendance = async (req, res, next) => {
  try {
    const { date, status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Please provide attendance status' });
    }

    const staff = await Staff.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    const logDate = date ? new Date(date) : new Date();
    logDate.setHours(0, 0, 0, 0);

    // Remove existing log for this date if present to prevent duplicates
    staff.attendance = staff.attendance.filter(
      (log) => new Date(log.date).toDateString() !== logDate.toDateString()
    );

    // Push new log
    staff.attendance.push({
      date: logDate,
      status,
    });

    await staff.save();

    res.status(200).json({ success: true, message: 'Attendance recorded successfully', data: staff });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete staff profile and user login
 * @route   DELETE /api/staff/:id
 * @access  Private/Admin
 */
const deleteStaffMember = async (req, res, next) => {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found' });
    }

    // Delete associated User login account
    await User.findByIdAndDelete(staff.user);
    // Delete profile
    await staff.deleteOne();

    await createAuditLog(
      req.user.id,
      'DELETE',
      'Staff',
      `Removed staff profile and user login for ${staff.name}`
    );

    res.status(200).json({ success: true, message: 'Staff member removed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStaffMembers,
  getStaffMember,
  createStaffMember,
  updateStaffMember,
  recordAttendance,
  deleteStaffMember,
};
