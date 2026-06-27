const mongoose = require('mongoose');

const MedicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add medicine name'],
      unique: true,
      trim: true,
    },
    manufacturer: {
      type: String,
      required: [true, 'Please add manufacturer'],
      trim: true,
    },
    batchNumber: {
      type: String,
      required: [true, 'Please add batch number'],
      trim: true,
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Please add stock quantity'],
      min: 0,
      default: 0,
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Please add purchase price'],
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Please add selling price'],
      min: 0,
    },
    expiryDate: {
      type: Date,
      required: [true, 'Please add expiry date'],
    },
    minStockThreshold: {
      type: Number,
      default: 10, // Generates alert if stock falls below this number
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Medicine', MedicineSchema);
