const Invoice = require('../models/Invoice');
const Patient = require('../models/Patient');
const { generateInvoicePDF } = require('../services/pdfService');
const { createAuditLog, createNotification } = require('../utils/helpers');

/**
 * @desc    Get all invoices
 * @route   GET /api/billing
 * @access  Private
 */
const getInvoices = async (req, res, next) => {
  try {
    const { patient, paymentStatus } = req.query;
    const filter = {};

    if (req.user.role === 'Patient') {
      const patientProfile = await Patient.findOne({ user: req.user.id });
      if (!patientProfile) {
        return res.status(200).json({ success: true, count: 0, data: [] });
      }
      filter.patient = patientProfile._id;
    } else {
      if (patient) filter.patient = patient;
    }

    if (paymentStatus) filter.paymentStatus = paymentStatus;

    const invoices = await Invoice.find(filter)
      .populate('patient', 'name patientId phone age address')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: invoices.length, data: invoices });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single invoice
 * @route   GET /api/billing/:id
 * @access  Private
 */
const getInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('patient', 'name patientId phone age address email')
      .populate({
        path: 'appointment',
        populate: { path: 'doctor', select: 'name specialization' }
      });

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    res.status(200).json({ success: true, data: invoice });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new invoice (Accountants, Admins)
 * @route   POST /api/billing
 * @access  Private (Admins, Accountants)
 */
const createInvoice = async (req, res, next) => {
  try {
    const { patient, appointment, billingItems, taxRate, discount, paymentStatus, paymentMethod } = req.body;

    if (!patient || !billingItems || billingItems.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide patient and billing items' });
    }

    // Pre-save hook does calculations automatically, but let's pass parameters to schema constructor
    const invoice = await Invoice.create({
      patient,
      appointment,
      billingItems,
      taxRate: taxRate || 18,
      discount: discount || 0,
      paymentStatus: paymentStatus || 'Unpaid',
      paymentMethod: paymentMethod || 'None',
      subTotal: 0, // calculated in pre-save hook
      total: 0,    // calculated in pre-save hook
    });

    const populatedInv = await invoice.populate('patient', 'name patientId user');

    // Notify Patient
    if (populatedInv.patient.user) {
      await createNotification({
        recipient: populatedInv.patient.user,
        title: 'New Bill Generated',
        message: `An invoice (${populatedInv.invoiceNumber}) of $${populatedInv.total} has been issued. Status: ${populatedInv.paymentStatus}`,
        type: 'Billing',
      });
    }

    await createAuditLog(
      req.user.id,
      'CREATE',
      'Billing',
      `Issued invoice ${populatedInv.invoiceNumber} for patient ${populatedInv.patient.name} (Total: $${populatedInv.total})`
    );

    res.status(201).json({ success: true, data: populatedInv });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update invoice status / payments (Process payment)
 * @route   PUT /api/billing/:id/pay
 * @access  Private (Admins, Accountants)
 */
const processPayment = async (req, res, next) => {
  try {
    const { paymentStatus, paymentMethod } = req.body;

    if (!['Paid', 'Unpaid', 'Partially Paid'].includes(paymentStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid payment status' });
    }

    let invoice = await Invoice.findById(req.params.id).populate('patient', 'name user');
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    invoice.paymentStatus = paymentStatus;
    invoice.paymentMethod = paymentMethod || 'Cash';
    await invoice.save();

    // Trigger Notification
    if (paymentStatus === 'Paid' && invoice.patient.user) {
      await createNotification({
        recipient: invoice.patient.user,
        title: 'Payment Received Successfully',
        message: `Your payment of $${invoice.total} for invoice ${invoice.invoiceNumber} has been received. Thank you!`,
        type: 'Billing',
      });
    }

    await createAuditLog(
      req.user.id,
      'UPDATE_STATUS',
      'Billing',
      `Processed payment for invoice ${invoice.invoiceNumber}. Status: ${paymentStatus}`
    );

    res.status(200).json({ success: true, data: invoice });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Print/Download Invoice PDF
 * @route   GET /api/billing/:id/print
 * @access  Private
 */
const printInvoice = async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate('patient', 'name patientId phone age address');

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice_${invoice.invoiceNumber}.pdf`);

    // Stream PDF directly to Express response stream
    generateInvoicePDF(res, invoice, invoice.patient);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInvoices,
  getInvoice,
  createInvoice,
  processPayment,
  printInvoice,
};
