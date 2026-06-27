const mongoose = require('mongoose');

const DoctorSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Please add doctor name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please add email'],
      unique: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: [true, 'Please add phone number'],
    },
    specialization: {
      type: String,
      required: [true, 'Please add doctor specialization'],
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: [true, 'Please add consultation fee'],
      default: 0,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    schedule: [
      {
        day: {
          type: String,
          enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          required: true,
        },
        slots: {
          type: [String], // Array of time strings like ["09:00 AM", "10:00 AM", ...]
          default: [],
        },
      },
    ],
    available: {
      type: Boolean,
      default: true,
    },
    photo: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Doctor', DoctorSchema);
