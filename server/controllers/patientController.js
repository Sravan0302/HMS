const Patient = require('../models/Patient');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const MedicalRecord = require('../models/MedicalRecord');
const { createAuditLog } = require('../utils/helpers');
const { cloudinary } = require('../config/cloudinary');
const fs = require('fs');

/**
 * @desc    Get all patients with pagination & filters
 * @route   GET /api/patients
 * @access  Private (Admins, Doctors, Receptionists, Nurses, Lab Staff)
 */
const getPatients = async (req, res, next) => {
  try {
    const { search, gender, bloodGroup, page = 1, limit = 10 } = req.query;
    const filter = {};

    // Advanced search
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { patientId: new RegExp(search, 'i') },
        { phone: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
      ];
    }

    if (gender) filter.gender = gender;
    if (bloodGroup) filter.bloodGroup = bloodGroup;

    // Pagination
    const pg = parseInt(page, 10);
    const lim = parseInt(limit, 10);
    const skipIndex = (pg - 1) * lim;

    const total = await Patient.countDocuments(filter);
    const patients = await Patient.find(filter)
      .sort({ createdAt: -1 })
      .limit(lim)
      .skip(skipIndex);

    res.status(200).json({
      success: true,
      count: patients.length,
      pagination: {
        total,
        page: pg,
        limit: lim,
        pages: Math.ceil(total / lim),
      },
      data: patients,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single patient details
 * @route   GET /api/patients/:id
 * @access  Private (Admins, Doctors, Nurses, Receptionists, Patient Owner)
 */
const getPatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    // Role Guard: Patient can only view their own profile
    if (req.user.role === 'Patient' && patient.user && patient.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied to this patient profile' });
    }

    // Fetch related appointments and medical history
    const appointments = await Appointment.find({ patient: patient._id }).populate('doctor', 'name specialization').sort({ date: -1 });
    const medicalRecords = await MedicalRecord.find({ patient: patient._id }).populate('doctor', 'name specialization').sort({ date: -1 });

    res.status(200).json({
      success: true,
      data: patient,
      appointments,
      medicalRecords,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new patient
 * @route   POST /api/patients
 * @access  Private (Admins, Receptionists)
 */
const createPatient = async (req, res, next) => {
  try {
    const { name, email, password, phone, age, gender, bloodGroup, address, emergencyContact, insuranceDetails, allergies, medicalHistory } = req.body;

    let user = null;
    if (email) {
      const userExists = await User.findOne({ email });
      if (userExists) {
        return res.status(400).json({ success: false, message: 'Email already registered' });
      }

      // Provision user account for Patient login
      user = await User.create({
        name,
        email,
        password: password || 'Patient@123',
        role: 'Patient',
      });
    }

    // Create Patient Profile
    const patient = await Patient.create({
      user: user ? user._id : null,
      name,
      email,
      phone,
      age,
      gender,
      bloodGroup,
      address,
      emergencyContact,
      insuranceDetails,
      allergies: allergies || [],
      medicalHistory: medicalHistory || [],
    });

    await createAuditLog(req.user.id, 'CREATE', 'Patients', `Created patient record: ${patient.name} (${patient.patientId})`);

    res.status(201).json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update patient details
 * @route   PUT /api/patients/:id
 * @access  Private (Admins, Receptionists, Doctors, Nurses, Patient Owner)
 */
const updatePatient = async (req, res, next) => {
  try {
    let patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    // Role Guard: Patient can only update their own profile
    if (req.user.role === 'Patient' && patient.user && patient.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    patient = await Patient.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // Sync user login name if email account is linked
    if (patient.user && req.body.name) {
      await User.findByIdAndUpdate(patient.user, { name: req.body.name });
    }

    await createAuditLog(req.user.id, 'UPDATE', 'Patients', `Updated patient details: ${patient.name}`);

    res.status(200).json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete patient
 * @route   DELETE /api/patients/:id
 * @access  Private/Admin
 */
const deletePatient = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    // Delete associated User login account if exists
    if (patient.user) {
      await User.findByIdAndDelete(patient.user);
    }

    // Delete patient profile
    await patient.deleteOne();

    await createAuditLog(req.user.id, 'DELETE', 'Patients', `Removed patient ${patient.name} (${patient.patientId})`);

    res.status(200).json({ success: true, message: 'Patient removed successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload medical document / photo to patient profile
 * @route   POST /api/patients/:id/upload
 * @access  Private (Admins, Doctors, Nurses, Receptionists, Patient Owner)
 */
const uploadDocument = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.id);
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    // Default: Local File URL path
    let fileUrl = `/uploads/${req.file.filename}`;

    // Upload to Cloudinary if configuration keys are present
    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          resource_type: 'auto',
          folder: 'hms_patient_documents',
        });
        fileUrl = result.secure_url;
        
        // Remove file from local uploads folder since it is on the cloud
        fs.unlinkSync(req.file.path);
      } catch (cloudinaryError) {
        console.error(`Cloudinary Upload Failed. Saving locally: ${cloudinaryError.message}`);
      }
    }

    const { docType, docName } = req.body;

    if (docType === 'photo') {
      patient.photo = fileUrl;
    } else {
      patient.documents.push({
        name: docName || req.file.originalname,
        url: fileUrl,
      });
    }

    await patient.save();

    await createAuditLog(
      req.user.id,
      'UPLOAD_FILE',
      'Patients',
      `Uploaded file to patient profile: ${patient.name}`
    );

    res.status(200).json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatients,
  getPatient,
  createPatient,
  updatePatient,
  deletePatient,
  uploadDocument,
};
