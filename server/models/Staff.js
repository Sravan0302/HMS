const mongoose = require('mongoose');

const StaffSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Please add staff name'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Please add phone number'],
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
    },
    role: {
      type: String,
      enum: ['Receptionist', 'Nurse', 'Laboratory Staff', 'Pharmacist', 'Accountant', 'Other Staff'],
      required: [true, 'Please specify the staff role'],
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'On Leave'],
      default: 'Active',
    },
    salary: {
      type: Number,
      required: [true, 'Please add salary details'],
      default: 0,
    },
    shifts: [
      {
        day: {
          type: String,
          enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          required: true,
        },
        startTime: { type: String, required: true }, // e.g. "08:00 AM"
        endTime: { type: String, required: true }, // e.g. "04:00 PM"
      },
    ],
    attendance: [
      {
        date: { type: Date, required: true },
        status: {
          type: String,
          enum: ['Present', 'Absent', 'On Leave'],
          default: 'Present',
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Staff', StaffSchema);
