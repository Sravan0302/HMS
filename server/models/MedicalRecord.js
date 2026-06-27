const mongoose = require('mongoose');

const MedicalRecordSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    recordType: {
      type: String,
      enum: ['Diagnosis', 'Treatment', 'Surgery', 'LabReport', 'Imaging', 'PreviousVisit', 'Other'],
      required: [true, 'Please specify the record type'],
    },
    description: {
      type: String,
      required: [true, 'Please add a description/notes'],
    },
    attachments: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('MedicalRecord', MedicalRecordSchema);
