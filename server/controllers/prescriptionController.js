const Prescription = require('../models/Prescription');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const MedicalRecord = require('../models/MedicalRecord');
const { generatePrescriptionPDF } = require('../services/pdfService');
const { createAuditLog } = require('../utils/helpers');

/**
 * @desc    Get all prescriptions
 * @route   GET /api/prescriptions
 * @access  Private
 */
const getPrescriptions = async (req, res, next) => {
  try {
    const { patient, doctor } = req.query;
    const filter = {};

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
      if (patient) filter.patient = patient;
      if (doctor) filter.doctor = doctor;
    }

    const prescriptions = await Prescription.find(filter)
      .populate('patient', 'name patientId age gender bloodGroup')
      .populate('doctor', 'name specialization')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: prescriptions.length, data: prescriptions });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single prescription details
 * @route   GET /api/prescriptions/:id
 * @access  Private
 */
const getPrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patient', 'name patientId age gender bloodGroup address phone')
      .populate('doctor', 'name specialization phone email');

    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    res.status(200).json({ success: true, data: prescription });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new prescription (Doctors only)
 * @route   POST /api/prescriptions
 * @access  Private/Doctor
 */
const createPrescription = async (req, res, next) => {
  try {
    const { appointment, patient, diagnosis, medicines, advice } = req.body;

    // Resolve doctor profile
    const doctorProfile = await Doctor.findOne({ user: req.user.id });
    if (!doctorProfile) {
      return res.status(400).json({ success: false, message: 'Doctor profile not found' });
    }

    // Create Prescription
    const prescription = await Prescription.create({
      appointment,
      patient,
      doctor: doctorProfile._id,
      diagnosis,
      medicines,
      advice,
    });

    // Also auto-append to Patient's Medical History Record
    await MedicalRecord.create({
      patient,
      doctor: doctorProfile._id,
      recordType: 'Diagnosis',
      description: `Diagnosed with: ${diagnosis}. Prescribed medicines: ${medicines.map(m => m.name).join(', ')}.`,
      date: Date.now(),
    });

    const populatedPres = await prescription.populate([
      { path: 'patient', select: 'name patientId' },
      { path: 'doctor', select: 'name specialization' }
    ]);

    await createAuditLog(
      req.user.id,
      'CREATE',
      'Prescriptions',
      `Issued prescription for Patient: ${populatedPres.patient.name}`
    );

    res.status(201).json({ success: true, data: populatedPres });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update prescription details
 * @route   PUT /api/prescriptions/:id
 * @access  Private/Doctor
 */
const updatePrescription = async (req, res, next) => {
  try {
    let prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    // Validate Doctor Owner
    const doctorProfile = await Doctor.findOne({ user: req.user.id });
    if (!doctorProfile || prescription.doctor.toString() !== doctorProfile._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this prescription' });
    }

    prescription = await Prescription.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: prescription });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete prescription
 * @route   DELETE /api/prescriptions/:id
 * @access  Private (Admins or Doctor owner)
 */
const deletePrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    await prescription.deleteOne();

    await createAuditLog(req.user.id, 'DELETE', 'Prescriptions', `Deleted prescription ${req.params.id}`);

    res.status(200).json({ success: true, message: 'Prescription deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Print/Download Prescription PDF
 * @route   GET /api/prescriptions/:id/print
 * @access  Private
 */
const printPrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('patient', 'name patientId age gender bloodGroup address')
      .populate('doctor', 'name specialization');

    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=prescription_${prescription.patient.patientId}.pdf`);

    // Stream PDF directly to client response
    generatePrescriptionPDF(res, prescription, prescription.patient, prescription.doctor);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPrescriptions,
  getPrescription,
  createPrescription,
  updatePrescription,
  deletePrescription,
  printPrescription,
};
