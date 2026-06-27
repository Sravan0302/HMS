const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Staff = require('../models/Staff');
const { createAuditLog, createNotification } = require('../utils/helpers');
const { sendPasswordResetEmail, sendWelcomeEmail } = require('../services/emailService');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_jwt_secret_key_12345', {
    expiresIn: process.env.JWT_EXPIRE || '30d',
  });
};

/**
 * @desc    Register a new user (Primarily Patients; Admin creates doctors/staff)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, age, gender, bloodGroup, phone, address } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Determine role (Default to Patient if not admin/superadmin registering)
    const userRole = role || 'Patient';

    // Create User
    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
    });

    let patientProfile = null;

    // If role is Patient, create patient profile
    if (userRole === 'Patient') {
      patientProfile = await Patient.create({
        user: user._id,
        name,
        email,
        phone: phone || '0000000000',
        age: age || 0,
        gender: gender || 'Other',
        bloodGroup: bloodGroup || 'O+',
        address: address || 'N/A',
        emergencyContact: {
          name: 'N/A',
          phone: '0000000000',
          relation: 'N/A',
        },
      });

      // Notify Admins
      await createNotification({
        title: 'New Patient Registered',
        message: `Patient ${name} registered successfully. Patient ID: ${patientProfile.patientId}`,
        type: 'Registration',
        recipientRole: 'Admin',
      });
    }

    // Send welcome email
    await sendWelcomeEmail(user);

    // Create audit log
    await createAuditLog(user._id, 'REGISTER', 'Auth', `User registered as ${userRole}`);

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      profile: patientProfile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Fetch sub-profiles if applicable
    let profile = null;
    if (user.role === 'Patient') {
      profile = await Patient.findOne({ user: user._id });
    } else if (user.role === 'Doctor') {
      profile = await Doctor.findOne({ user: user._id }).populate('department');
    } else if (user.role !== 'Super Admin' && user.role !== 'Admin') {
      profile = await Staff.findOne({ user: user._id }).populate('department');
    }

    // Log action
    await createAuditLog(user._id, 'LOGIN', 'Auth', `User logged in successfully`);

    res.status(200).json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged in user & profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    let profile = null;

    if (user.role === 'Patient') {
      profile = await Patient.findOne({ user: user._id });
    } else if (user.role === 'Doctor') {
      profile = await Doctor.findOne({ user: user._id }).populate('department');
    } else if (user.role !== 'Super Admin' && user.role !== 'Admin') {
      profile = await Staff.findOne({ user: user._id }).populate('department');
    }

    res.status(200).json({
      success: true,
      user,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Forgot Password
 * @route   POST /api/auth/forgotpassword
 * @access  Public
 */
const forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
      return res.status(404).json({ success: false, message: 'There is no user with that email' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Set expire
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save({ validateBeforeSave: false });

    // Create reset url
    const resetUrl = `${req.protocol}://${req.get('host')}/resetpassword/${resetToken}`;

    // Send email
    const emailSent = await sendPasswordResetEmail(user.email, resetUrl);
    if (!emailSent) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(500).json({ success: false, message: 'Email could not be sent' });
    }

    res.status(200).json({ success: true, message: 'Email sent' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password
 * @route   PUT /api/auth/resetpassword/:resettoken
 * @access  Public
 */
const resetPassword = async (req, res, next) => {
  try {
    // Get hashed token
    const resetPasswordToken = crypto.createHash('sha256').update(req.params.resettoken).digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }

    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    await createAuditLog(user._id, 'RESET_PASSWORD', 'Auth', `User password reset using email token`);

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change logged in user's password
 * @route   PUT /api/auth/changepassword
 * @access  Private
 */
const changePassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+password');

    // Check if current password matches
    if (!(await user.matchPassword(req.body.currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    // Update password
    user.password = req.body.newPassword;
    await user.save();

    await createAuditLog(user._id, 'CHANGE_PASSWORD', 'Auth', `User changed password`);

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Profile Settings
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const fieldsToUpdate = { name: req.body.name };
    if (req.body.avatar) fieldsToUpdate.avatar = req.body.avatar;

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
      new: true,
      runValidators: true,
    });

    let profile = null;

    if (user.role === 'Patient') {
      profile = await Patient.findOneAndUpdate(
        { user: user._id },
        {
          name: req.body.name,
          phone: req.body.phone,
          age: req.body.age,
          gender: req.body.gender,
          bloodGroup: req.body.bloodGroup,
          address: req.body.address,
          emergencyContact: req.body.emergencyContact,
          insuranceDetails: req.body.insuranceDetails,
        },
        { new: true, runValidators: true }
      );
    } else if (user.role === 'Doctor') {
      profile = await Doctor.findOneAndUpdate(
        { user: user._id },
        {
          name: req.body.name,
          phone: req.body.phone,
          specialization: req.body.specialization,
          consultationFee: req.body.consultationFee,
          schedule: req.body.schedule,
        },
        { new: true, runValidators: true }
      ).populate('department');
    } else if (user.role !== 'Super Admin' && user.role !== 'Admin') {
      profile = await Staff.findOneAndUpdate(
        { user: user._id },
        {
          name: req.body.name,
          phone: req.body.phone,
          shifts: req.body.shifts,
        },
        { new: true, runValidators: true }
      ).populate('department');
    }

    await createAuditLog(user._id, 'UPDATE_PROFILE', 'Auth', `User updated profile information`);

    res.status(200).json({
      success: true,
      user,
      profile,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
};
