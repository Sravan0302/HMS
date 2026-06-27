const mongoose = require('mongoose');

const PatientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    patientId: {
      type: String,
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Please add name'],
      trim: true,
    },
    age: {
      type: Number,
      required: [true, 'Please add age'],
    },
    gender: {
      type: String,
      required: [true, 'Please add gender'],
      enum: ['Male', 'Female', 'Other'],
    },
    bloodGroup: {
      type: String,
      required: [true, 'Please add blood group'],
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    phone: {
      type: String,
      required: [true, 'Please add phone number'],
    },
    email: {
      type: String,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        'Please add a valid email',
      ],
      lowercase: true,
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Please add address'],
    },
    emergencyContact: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      relation: { type: String, required: true },
    },
    insuranceDetails: {
      provider: { type: String, default: '' },
      policyNumber: { type: String, default: '' },
      expiryDate: { type: Date },
      coverageAmount: { type: Number, default: 0 },
    },
    allergies: {
      type: [String],
      default: [],
    },
    medicalHistory: {
      type: [String],
      default: [],
    },
    photo: {
      type: String,
      default: '',
    },
    documents: [
      {
        name: { type: String },
        url: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Pre-save hook to generate incremental Patient ID
PatientSchema.pre('save', async function () {
  if (!this.patientId) {
    const lastPatient = await this.constructor.findOne({}, {}, { sort: { createdAt: -1 } });
    let newIdSuffix = 1001;
    if (lastPatient && lastPatient.patientId) {
      const match = lastPatient.patientId.match(/PATIENT-(\d+)/);
      if (match) {
        newIdSuffix = parseInt(match[1], 10) + 1;
      }
    }
    this.patientId = `PATIENT-${newIdSuffix}`;
  }
});

module.exports = mongoose.model('Patient', PatientSchema);
