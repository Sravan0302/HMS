const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // Can target a specific user
    },
    recipientRole: {
      type: String,
      enum: [
        'All',
        'Super Admin',
        'Admin',
        'Doctor',
        'Receptionist',
        'Nurse',
        'Laboratory Staff',
        'Pharmacist',
        'Accountant',
        'Patient',
      ],
      default: 'All', // Or target all users in a role
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['Appointment', 'Inventory', 'Billing', 'LabResult', 'System', 'Registration'],
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Notification', NotificationSchema);
