const express = require('express');
const {
  getDashboardStats,
  exportPatientsReport,
  exportDoctorsReport,
  exportRevenueReport,
  exportMedicinesReport,
} = require('../controllers/reportController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Dashboard stats endpoint (Accessible to hospital staff)
router.get('/dashboard', authorizeRoles('Super Admin', 'Admin', 'Doctor', 'Nurse', 'Receptionist', 'Laboratory Staff', 'Pharmacist', 'Accountant'), getDashboardStats);

// Exporters (restricted to admin, pharmacist, or accountant role)
router.get('/patients/export', authorizeRoles('Super Admin', 'Admin'), exportPatientsReport);
router.get('/doctors/export', authorizeRoles('Super Admin', 'Admin'), exportDoctorsReport);
router.get('/revenue/export', authorizeRoles('Super Admin', 'Admin', 'Accountant'), exportRevenueReport);
router.get('/medicines/export', authorizeRoles('Super Admin', 'Admin', 'Pharmacist'), exportMedicinesReport);

module.exports = router;
