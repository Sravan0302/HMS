const mongoose = require('mongoose');

const InvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
    },
    billingItems: [
      {
        description: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
    subTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    taxRate: {
      type: Number,
      default: 18, // 18% GST by default
    },
    taxAmount: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0, // Discount amount in absolute currency
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Unpaid', 'Partially Paid'],
      default: 'Unpaid',
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Card', 'UPI', 'Net Banking', 'Insurance', 'None'],
      default: 'None',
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

// Pre-save hook to calculate taxes/totals and generate invoice number
InvoiceSchema.pre('save', async function () {
  // Generate invoice number
  if (!this.invoiceNumber) {
    const lastInvoice = await this.constructor.findOne({}, {}, { sort: { createdAt: -1 } });
    let newIdSuffix = 10001;
    if (lastInvoice && lastInvoice.invoiceNumber) {
      const match = lastInvoice.invoiceNumber.match(/INV-(\d+)/);
      if (match) {
        newIdSuffix = parseInt(match[1], 10) + 1;
      }
    }
    this.invoiceNumber = `INV-${newIdSuffix}`;
  }

  // Double check calculations
  this.subTotal = this.billingItems.reduce((acc, item) => acc + item.amount, 0);
  this.taxAmount = parseFloat(((this.subTotal - this.discount) * (this.taxRate / 100)).toFixed(2));
  this.total = parseFloat((this.subTotal - this.discount + this.taxAmount).toFixed(2));
  if (this.total < 0) this.total = 0;
});

module.exports = mongoose.model('Invoice', InvoiceSchema);
