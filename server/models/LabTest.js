const mongoose = require('mongoose');

const LabTestSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    testName: {
      type: String,
      required: [true, 'Please add test name'],
      trim: true,
    },
    technician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Technician is a User with 'Laboratory Staff' role
    },
    status: {
      type: String,
      enum: ['Pending', 'Processing', 'Completed', 'Cancelled'],
      default: 'Pending',
    },
    resultNotes: {
      type: String,
      default: '',
    },
    reportFile: {
      type: String, // PDF URL
      default: '',
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('LabTest', LabTestSchema);
