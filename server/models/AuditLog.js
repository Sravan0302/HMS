const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true, // e.g. "CREATE", "UPDATE", "DELETE", "LOGIN"
    },
    module: {
      type: String,
      required: true, // e.g. "Patients", "Appointments", "Billing", "Inventory"
    },
    details: {
      type: String,
      default: '', // Detailed message e.g. "Updated Patient PATIENT-1002 details"
    },
    ipAddress: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Only log when it was created
  }
);

module.exports = mongoose.model('AuditLog', AuditLogSchema);
