const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Department = require('../models/Department');
const User = require('../models/User');
const Medicine = require('../models/Medicine');
const Invoice = require('../models/Invoice');
const LabTest = require('../models/LabTest');
const { exportToExcel, exportToCSV } = require('../services/excelService');

/**
 * @desc    Get dashboard metrics and statistics
 * @route   GET /api/reports/dashboard
 * @access  Private (Admins, Doctors, Receptionists, Nurses, Accountants)
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Basic KPI counts
    const totalPatients = await Patient.countDocuments({});
    const totalDoctors = await Doctor.countDocuments({});
    const totalAppointments = await Appointment.countDocuments({});
    const totalDepartments = await Department.countDocuments({ active: true });
    const totalStaff = await User.countDocuments({ role: { $in: ['Nurse', 'Receptionist', 'Laboratory Staff', 'Pharmacist', 'Accountant'] } });

    // Today's specific statistics
    const todaysAppointments = await Appointment.countDocuments({
      date: { $gte: todayStart, $lte: todayEnd },
    });

    const pendingAppointments = await Appointment.countDocuments({
      status: 'Pending',
    });

    // Revenue calculations (Invoices paid)
    const paidInvoices = await Invoice.find({ paymentStatus: 'Paid' });
    const monthlyRevenue = paidInvoices.reduce((acc, curr) => acc + curr.total, 0);

    // Recent Activities (e.g. appointments booked today)
    const recentAppointments = await Appointment.find({})
      .populate('patient', 'name patientId')
      .populate('doctor', 'name specialization')
      .sort({ createdAt: -1 })
      .limit(5);

    // Charts Data: Appointments by department
    const departments = await Department.find({ active: true });
    const deptStats = await Promise.all(
      departments.map(async (dept) => {
        const count = await Appointment.countDocuments({ department: dept._id });
        return { name: dept.name, count };
      })
    );

    // Charts Data: Monthly revenue breakdown (last 6 months)
    const revenueStats = [];
    for (let i = 5; i >= 0; i--) {
      const startOfMonth = new Date();
      startOfMonth.setMonth(startOfMonth.getMonth() - i);
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const endOfMonth = new Date(startOfMonth);
      endOfMonth.setMonth(endOfMonth.getMonth() + 1);
      endOfMonth.setDate(0);
      endOfMonth.setHours(23, 59, 59, 999);

      const bills = await Invoice.find({
        date: { $gte: startOfMonth, $lte: endOfMonth },
        paymentStatus: 'Paid',
      });

      const totalRevenue = bills.reduce((acc, curr) => acc + curr.total, 0);
      
      revenueStats.push({
        month: startOfMonth.toLocaleString('default', { month: 'short' }),
        revenue: totalRevenue,
      });
    }

    // Appointment trends (last 7 days)
    const appointmentTrends = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setDate(dayStart.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const count = await Appointment.countDocuments({
        date: { $gte: dayStart, $lte: dayEnd },
      });

      appointmentTrends.push({
        day: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
        appointments: count,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalPatients,
          totalDoctors,
          totalAppointments,
          totalDepartments,
          totalStaff,
          todaysAppointments,
          pendingAppointments,
          monthlyRevenue,
        },
        recentActivities: recentAppointments,
        deptStats,
        revenueStats,
        appointmentTrends,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export Patients List
 * @route   GET /api/reports/patients/export
 * @access  Private (Admins only)
 */
const exportPatientsReport = async (req, res, next) => {
  try {
    const { format = 'xlsx' } = req.query;
    const patients = await Patient.find({});
    
    const data = patients.map(p => ({
      'Patient ID': p.patientId,
      Name: p.name,
      Age: p.age,
      Gender: p.gender,
      'Blood Group': p.bloodGroup,
      Phone: p.phone,
      Email: p.email || 'N/A',
      Address: p.address,
      'Registered Date': p.createdAt.toLocaleDateString(),
    }));

    if (format === 'csv') {
      return exportToCSV(res, data, 'patients_report');
    }
    return exportToExcel(res, data, 'Patients', 'patients_report');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export Doctors List
 * @route   GET /api/reports/doctors/export
 * @access  Private (Admins only)
 */
const exportDoctorsReport = async (req, res, next) => {
  try {
    const { format = 'xlsx' } = req.query;
    const doctors = await Doctor.find({}).populate('department', 'name');
    
    const data = doctors.map(d => ({
      Name: d.name,
      Email: d.email,
      Phone: d.phone,
      Specialization: d.specialization,
      'Consultation Fee ($)': d.consultationFee,
      Department: d.department ? d.department.name : 'Unassigned',
      Availability: d.available ? 'Active' : 'Inactive',
    }));

    if (format === 'csv') {
      return exportToCSV(res, data, 'doctors_report');
    }
    return exportToExcel(res, data, 'Doctors', 'doctors_report');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export Revenue Billings
 * @route   GET /api/reports/revenue/export
 * @access  Private (Admins, Accountants)
 */
const exportRevenueReport = async (req, res, next) => {
  try {
    const { format = 'xlsx' } = req.query;
    const invoices = await Invoice.find({}).populate('patient', 'name patientId');

    const data = invoices.map(inv => ({
      'Invoice No': inv.invoiceNumber,
      'Patient ID': inv.patient ? inv.patient.patientId : 'N/A',
      'Patient Name': inv.patient ? inv.patient.name : 'N/A',
      'Subtotal ($)': inv.subTotal,
      'Tax Rate (%)': inv.taxRate,
      'Tax Amount ($)': inv.taxAmount,
      'Discount ($)': inv.discount,
      'Total ($)': inv.total,
      Status: inv.paymentStatus,
      'Payment Method': inv.paymentMethod,
      Date: inv.date.toLocaleDateString(),
    }));

    if (format === 'csv') {
      return exportToCSV(res, data, 'revenue_report');
    }
    return exportToExcel(res, data, 'Revenue', 'revenue_report');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export Medicine Inventory
 * @route   GET /api/reports/medicines/export
 * @access  Private (Admins, Pharmacists)
 */
const exportMedicinesReport = async (req, res, next) => {
  try {
    const { format = 'xlsx' } = req.query;
    const medicines = await Medicine.find({});

    const data = medicines.map(m => ({
      Name: m.name,
      Manufacturer: m.manufacturer,
      'Batch No': m.batchNumber,
      'Stock Qty': m.stockQuantity,
      'Purchase Price ($)': m.purchasePrice,
      'Selling Price ($)': m.sellingPrice,
      'Expiry Date': m.expiryDate.toLocaleDateString(),
      'Min Stock Limit': m.minStockThreshold,
    }));

    if (format === 'csv') {
      return exportToCSV(res, data, 'medicines_report');
    }
    return exportToExcel(res, data, 'Medicines', 'medicines_report');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  exportPatientsReport,
  exportDoctorsReport,
  exportRevenueReport,
  exportMedicinesReport,
};
