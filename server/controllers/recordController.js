const MedicalRecord = require('../models/MedicalRecord');
const Patient = require('../models/Patient');
const { createAuditLog } = require('../utils/helpers');
const { cloudinary } = require('../config/cloudinary');
const fs = require('fs');

/**
 * @desc    Get medical records for a patient
 * @route   GET /api/records/patient/:patientId
 * @access  Private (Admins, Doctors, Nurses, Patient Owner)
 */
const getPatientRecords = async (req, res, next) => {
  try {
    const patient = await Patient.findById(req.params.patientId);
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    // Role Guard: Patient can only view their own records
    if (req.user.role === 'Patient' && patient.user && patient.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const records = await MedicalRecord.find({ patient: patient._id })
      .populate('doctor', 'name specialization')
      .sort({ date: -1 });

    res.status(200).json({ success: true, count: records.length, data: records });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single medical record
 * @route   GET /api/records/:id
 * @access  Private (Admins, Doctors, Nurses, Patient Owner)
 */
const getRecord = async (req, res, next) => {
  try {
    const record = await MedicalRecord.findById(req.params.id)
      .populate('patient', 'name patientId')
      .populate('doctor', 'name specialization');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    // Role Guard: Patient can only view their own records
    if (req.user.role === 'Patient') {
      const patient = await Patient.findById(record.patient);
      if (patient && patient.user && patient.user.toString() !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    res.status(200).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new medical record
 * @route   POST /api/records
 * @access  Private (Doctors, Nurses)
 */
const createRecord = async (req, res, next) => {
  try {
    const { patient, doctor, recordType, description, date } = req.body;

    const record = await MedicalRecord.create({
      patient,
      doctor: doctor || req.user.id, // Defaults to logged in user if doctor
      recordType,
      description,
      date: date || Date.now(),
    });

    const populatedRecord = await record.populate('patient', 'name patientId');

    await createAuditLog(
      req.user.id,
      'CREATE',
      'MedicalRecords',
      `Created medical record (${recordType}) for patient: ${populatedRecord.patient.name}`
    );

    res.status(201).json({ success: true, data: populatedRecord });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update medical record
 * @route   PUT /api/records/:id
 * @access  Private (Doctors, Nurses)
 */
const updateRecord = async (req, res, next) => {
  try {
    let record = await MedicalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    record = await MedicalRecord.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    await createAuditLog(
      req.user.id,
      'UPDATE',
      'MedicalRecords',
      `Updated medical record (${record.recordType})`
    );

    res.status(200).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete medical record
 * @route   DELETE /api/records/:id
 * @access  Private (Admins, Doctors)
 */
const deleteRecord = async (req, res, next) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    await record.deleteOne();

    await createAuditLog(
      req.user.id,
      'DELETE',
      'MedicalRecords',
      `Deleted medical record of type ${record.recordType}`
    );

    res.status(200).json({ success: true, message: 'Medical record deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload attachment document to a medical record
 * @route   POST /api/records/:id/upload
 * @access  Private (Doctors, Nurses)
 */
const uploadRecordAttachment = async (req, res, next) => {
  try {
    const record = await MedicalRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    let fileUrl = `/uploads/${req.file.filename}`;

    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          resource_type: 'auto',
          folder: 'hms_medical_records',
        });
        fileUrl = result.secure_url;
        fs.unlinkSync(req.file.path);
      } catch (err) {
        console.error(`Cloudinary Upload Failed. Saving locally: ${err.message}`);
      }
    }

    record.attachments.push({
      name: req.body.name || req.file.originalname,
      url: fileUrl,
    });

    await record.save();

    res.status(200).json({ success: true, data: record });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatientRecords,
  getRecord,
  createRecord,
  updateRecord,
  deleteRecord,
  uploadRecordAttachment,
};
