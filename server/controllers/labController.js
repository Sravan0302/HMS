const LabTest = require('../models/LabTest');
const Patient = require('../models/Patient');
const { createAuditLog, createNotification } = require('../utils/helpers');
const { cloudinary } = require('../config/cloudinary');
const fs = require('fs');

/**
 * @desc    Get all lab tests
 * @route   GET /api/lab
 * @access  Private
 */
const getLabTests = async (req, res, next) => {
  try {
    const { patient, status, technician } = req.query;
    const filter = {};

    if (req.user.role === 'Patient') {
      const patientProfile = await Patient.findOne({ user: req.user.id });
      if (!patientProfile) {
        return res.status(200).json({ success: true, count: 0, data: [] });
      }
      filter.patient = patientProfile._id;
    } else if (req.user.role === 'Laboratory Staff') {
      // Tech can see all or only their assigned
      if (technician === 'me') {
        filter.technician = req.user.id;
      }
    } else {
      if (patient) filter.patient = patient;
      if (technician) filter.technician = technician;
    }

    if (status) filter.status = status;

    const tests = await LabTest.find(filter)
      .populate('patient', 'name patientId age gender phone')
      .populate('technician', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: tests.length, data: tests });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single lab test
 * @route   GET /api/lab/:id
 * @access  Private
 */
const getLabTest = async (req, res, next) => {
  try {
    const test = await LabTest.findById(req.params.id)
      .populate('patient', 'name patientId age gender phone')
      .populate('technician', 'name email');

    if (!test) {
      return res.status(404).json({ success: false, message: 'Lab test not found' });
    }

    res.status(200).json({ success: true, data: test });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new lab test order (Doctors or Admins)
 * @route   POST /api/lab
 * @access  Private (Admins, Doctors)
 */
const createLabTest = async (req, res, next) => {
  try {
    const { patient, testName, technician, date } = req.body;

    const test = await LabTest.create({
      patient,
      testName,
      technician: technician || null,
      date: date || Date.now(),
      status: 'Pending',
    });

    const populatedTest = await test.populate('patient', 'name patientId');

    await createNotification({
      title: 'New Lab Test Ordered',
      message: `Test "${testName}" ordered for ${populatedTest.patient.name}.`,
      type: 'LabResult',
      recipientRole: 'Laboratory Staff',
    });

    await createAuditLog(
      req.user.id,
      'CREATE',
      'Laboratory',
      `Ordered lab test "${testName}" for patient: ${populatedTest.patient.name}`
    );

    res.status(201).json({ success: true, data: populatedTest });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Assign technician or update status
 * @route   PUT /api/lab/:id
 * @access  Private (Admins, Lab Staff)
 */
const updateLabTest = async (req, res, next) => {
  try {
    let test = await LabTest.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Lab test not found' });
    }

    test = await LabTest.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('patient', 'name patientId');

    res.status(200).json({ success: true, data: test });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload lab report and complete test
 * @route   POST /api/lab/:id/upload
 * @access  Private (Lab Staff, Admins)
 */
const uploadLabReport = async (req, res, next) => {
  try {
    const test = await LabTest.findById(req.params.id).populate('patient', 'name user');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Lab test not found' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF report' });
    }

    let fileUrl = `/uploads/${req.file.filename}`;

    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          resource_type: 'auto',
          folder: 'hms_lab_reports',
        });
        fileUrl = result.secure_url;
        fs.unlinkSync(req.file.path);
      } catch (err) {
        console.error(`Cloudinary Upload Failed. Saving locally: ${err.message}`);
      }
    }

    test.reportFile = fileUrl;
    test.status = 'Completed';
    test.resultNotes = req.body.resultNotes || 'Report compiled successfully.';
    test.technician = req.user.id; // Assign logged-in technician who completed it

    await test.save();

    // Notify Patient
    if (test.patient.user) {
      await createNotification({
        recipient: test.patient.user,
        title: 'Lab Report Ready',
        message: `Your report for test "${test.testName}" is now ready and available for download.`,
        type: 'LabResult',
      });
    }

    await createAuditLog(
      req.user.id,
      'UPLOAD_FILE',
      'Laboratory',
      `Uploaded lab result for test "${test.testName}" (Patient: ${test.patient.name})`
    );

    res.status(200).json({ success: true, data: test });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete lab test order
 * @route   DELETE /api/lab/:id
 * @access  Private/Admin
 */
const deleteLabTest = async (req, res, next) => {
  try {
    const test = await LabTest.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Lab test not found' });
    }

    await test.deleteOne();

    await createAuditLog(req.user.id, 'DELETE', 'Laboratory', `Cancelled lab order ID ${req.params.id}`);

    res.status(200).json({ success: true, message: 'Lab test removed' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLabTests,
  getLabTest,
  createLabTest,
  updateLabTest,
  uploadLabReport,
  deleteLabTest,
};
