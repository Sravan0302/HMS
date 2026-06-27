const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load Models
const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const Appointment = require('../models/Appointment');
const Prescription = require('../models/Prescription');
const MedicalRecord = require('../models/MedicalRecord');
const LabTest = require('../models/LabTest');
const Medicine = require('../models/Medicine');
const Invoice = require('../models/Invoice');
const Staff = require('../models/Staff');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

// Load env
dotenv.config();

const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hms';

const seedData = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(mongoURI);
    console.log('Connected. Cleaning database collections...');

    // Clear existing data
    await User.deleteMany({});
    await Patient.deleteMany({});
    await Doctor.deleteMany({});
    await Department.deleteMany({});
    await Appointment.deleteMany({});
    await Prescription.deleteMany({});
    await MedicalRecord.deleteMany({});
    await LabTest.deleteMany({});
    await Medicine.deleteMany({});
    await Invoice.deleteMany({});
    await Staff.deleteMany({});
    await Notification.deleteMany({});
    await AuditLog.deleteMany({});

    console.log('Collections cleared. Seeding Departments...');

    // 1. Seed Departments
    const departments = await Department.insertMany([
      { name: 'Cardiology', description: 'Heart health, diagnostics, and cardiac surgical care.', head: 'Dr. Robert Chen' },
      { name: 'Neurology', description: 'Brain, nerves, and neurological wellness programs.', head: 'Dr. Sarah Jenkins' },
      { name: 'Orthopedics', description: 'Bone fractures, joint replacements, and muscle therapies.', head: 'Dr. Michael Chang' },
      { name: 'Dermatology', description: 'Skin pathology, cosmetics, and acne therapies.', head: 'Dr. Eliza Vance' },
      { name: 'Pediatrics', description: 'Childhood development and neonatal specialized diagnostics.', head: 'Dr. Henry Ford' },
      { name: 'ENT', description: 'Ear, Nose, Throat medical operations and diagnostic reviews.', head: 'Dr. Lisa Ray' },
      { name: 'Gynecology', description: 'Obstetrics, women health care, and maternity diagnostics.', head: 'Dr. Amanda Cole' },
      { name: 'Emergency', description: '24/7 immediate trauma and acute care response.', head: 'Dr. James Miller' },
    ]);

    console.log('Seeding Users & Staff login credentials...');

    // 2. Seed Users
    // Super Admin
    const superAdminUser = await User.create({
      name: 'Super Admin',
      email: 'superadmin@hms.com',
      password: 'adminpassword',
      role: 'Super Admin',
    });

    // Admin
    const adminUser = await User.create({
      name: 'Admin Manager',
      email: 'admin@hms.com',
      password: 'adminpassword',
      role: 'Admin',
    });

    // Doctors Users
    const docUser1 = await User.create({ name: 'Dr. Robert Chen', email: 'robert.chen@hms.com', password: 'doctorpassword', role: 'Doctor' });
    const docUser2 = await User.create({ name: 'Dr. Sarah Jenkins', email: 'sarah.jenkins@hms.com', password: 'doctorpassword', role: 'Doctor' });
    const docUser3 = await User.create({ name: 'Dr. Michael Chang', email: 'michael.chang@hms.com', password: 'doctorpassword', role: 'Doctor' });

    // Staff Users
    const nurseUser = await User.create({ name: 'Nurse Emily Watson', email: 'emily.nurse@hms.com', password: 'staffpassword', role: 'Nurse' });
    const receptionistUser = await User.create({ name: 'Receptionist John Doe', email: 'john.receptionist@hms.com', password: 'staffpassword', role: 'Receptionist' });
    const labUser = await User.create({ name: 'Technician Alice Brown', email: 'alice.lab@hms.com', password: 'staffpassword', role: 'Laboratory Staff' });
    const pharmacistUser = await User.create({ name: 'Pharmacist David Smith', email: 'david.pharm@hms.com', password: 'staffpassword', role: 'Pharmacist' });
    const accountantUser = await User.create({ name: 'Accountant Clara Webb', email: 'clara.bills@hms.com', password: 'staffpassword', role: 'Accountant' });

    // Patients Users
    const patientUser1 = await User.create({ name: 'James Carter', email: 'james.carter@gmail.com', password: 'patientpassword', role: 'Patient' });
    const patientUser2 = await User.create({ name: 'Linda Watson', email: 'linda.watson@gmail.com', password: 'patientpassword', role: 'Patient' });
    const patientUser3 = await User.create({ name: 'Henry Ford Junior', email: 'henry.ford@gmail.com', password: 'patientpassword', role: 'Patient' });

    console.log('Seeding Doctor Profiles...');

    // 3. Seed Doctor Profiles
    const docProfile1 = await Doctor.create({
      user: docUser1._id,
      name: 'Dr. Robert Chen',
      email: docUser1.email,
      phone: '+1 (555) 234-8831',
      specialization: 'Cardiologist',
      consultationFee: 150,
      department: departments[0]._id, // Cardiology
      schedule: [
        { day: 'Monday', slots: ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM'] },
        { day: 'Wednesday', slots: ['09:00 AM', '10:00 AM', '11:00 AM'] },
      ],
      available: true,
    });

    const docProfile2 = await Doctor.create({
      user: docUser2._id,
      name: 'Dr. Sarah Jenkins',
      email: docUser2.email,
      phone: '+1 (555) 345-9922',
      specialization: 'Neurologist',
      consultationFee: 180,
      department: departments[1]._id, // Neurology
      schedule: [
        { day: 'Tuesday', slots: ['10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM'] },
        { day: 'Thursday', slots: ['10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM'] },
      ],
      available: true,
    });

    const docProfile3 = await Doctor.create({
      user: docUser3._id,
      name: 'Dr. Michael Chang',
      email: docUser3.email,
      phone: '+1 (555) 456-7711',
      specialization: 'Orthopedist',
      consultationFee: 120,
      department: departments[2]._id, // Orthopedics
      schedule: [
        { day: 'Friday', slots: ['09:00 AM', '10:00 AM', '02:00 PM', '04:00 PM'] },
      ],
      available: true,
    });

    console.log('Seeding Patient Profiles...');

    // 4. Seed Patient Profiles
    const patientProfile1 = await Patient.create({
      user: patientUser1._id,
      name: 'James Carter',
      email: 'james.carter@gmail.com',
      phone: '+1 (555) 789-1122',
      age: 45,
      gender: 'Male',
      bloodGroup: 'A+',
      address: '742 Evergreen Terrace, Springfield',
      emergencyContact: { name: 'Marge Carter', phone: '+1 (555) 789-1123', relation: 'Spouse' },
      insuranceDetails: { provider: 'BlueCross Shield', policyNumber: 'BCS-992182', expiryDate: new Date('2028-12-31'), coverageAmount: 50000 },
      allergies: ['Penicillin', 'Peanuts'],
      medicalHistory: ['Hypertension (diagnosed 2021)', 'Mild Asthma'],
    });

    const patientProfile2 = await Patient.create({
      user: patientUser2._id,
      name: 'Linda Watson',
      email: 'linda.watson@gmail.com',
      phone: '+1 (555) 890-2233',
      age: 32,
      gender: 'Female',
      bloodGroup: 'O-',
      address: '221B Baker Street, London',
      emergencyContact: { name: 'Arthur Watson', phone: '+1 (555) 890-2234', relation: 'Brother' },
      insuranceDetails: { provider: 'UnitedHealth', policyNumber: 'UNH-108271', expiryDate: new Date('2027-06-30'), coverageAmount: 30000 },
      allergies: ['Sulfa drugs'],
      medicalHistory: ['Appendectomy (2018)'],
    });

    const patientProfile3 = await Patient.create({
      user: patientUser3._id,
      name: 'Henry Ford Junior',
      email: 'henry.ford@gmail.com',
      phone: '+1 (555) 901-3344',
      age: 28,
      gender: 'Male',
      bloodGroup: 'B+',
      address: '1600 Pennsylvania Ave, Washington DC',
      emergencyContact: { name: 'Henry Ford Senior', phone: '+1 (555) 901-3345', relation: 'Father' },
      allergies: [],
      medicalHistory: [],
    });

    console.log('Seeding Staff Profiles...');

    // 5. Seed Staff Profiles
    await Staff.create({
      user: nurseUser._id,
      name: 'Nurse Emily Watson',
      phone: '+1 (555) 678-0091',
      role: 'Nurse',
      department: departments[7]._id, // Emergency
      salary: 4200,
      shifts: [{ day: 'Monday', startTime: '08:00 AM', endTime: '04:00 PM' }, { day: 'Tuesday', startTime: '08:00 AM', endTime: '04:00 PM' }],
    });

    await Staff.create({
      user: receptionistUser._id,
      name: 'Receptionist John Doe',
      phone: '+1 (555) 678-0092',
      role: 'Receptionist',
      salary: 3000,
      shifts: [{ day: 'Wednesday', startTime: '09:00 AM', endTime: '05:00 PM' }, { day: 'Thursday', startTime: '09:00 AM', endTime: '05:00 PM' }],
    });

    await Staff.create({
      user: labUser._id,
      name: 'Technician Alice Brown',
      phone: '+1 (555) 678-0093',
      role: 'Laboratory Staff',
      salary: 3800,
      shifts: [{ day: 'Monday', startTime: '10:00 AM', endTime: '06:00 PM' }, { day: 'Friday', startTime: '10:00 AM', endTime: '06:00 PM' }],
    });

    await Staff.create({
      user: pharmacistUser._id,
      name: 'Pharmacist David Smith',
      phone: '+1 (555) 678-0094',
      role: 'Pharmacist',
      salary: 4000,
      shifts: [{ day: 'Tuesday', startTime: '09:00 AM', endTime: '05:00 PM' }, { day: 'Wednesday', startTime: '09:00 AM', endTime: '05:00 PM' }],
    });

    await Staff.create({
      user: accountantUser._id,
      name: 'Accountant Clara Webb',
      phone: '+1 (555) 678-0095',
      role: 'Accountant',
      salary: 4500,
      shifts: [{ day: 'Thursday', startTime: '08:00 AM', endTime: '04:00 PM' }, { day: 'Friday', startTime: '08:00 AM', endTime: '04:00 PM' }],
    });

    console.log('Seeding Medicine Inventory...');

    // 6. Seed Medicine Inventory
    await Medicine.insertMany([
      { name: 'Paracetamol 500mg', manufacturer: 'GSK Pharma', batchNumber: 'PARA-12981', stockQuantity: 200, purchasePrice: 0.5, sellingPrice: 1.5, expiryDate: new Date('2028-10-15'), minStockThreshold: 20 },
      { name: 'Amoxicillin 250mg', manufacturer: 'Pfizer Inc', batchNumber: 'AMOX-20892', stockQuantity: 15, purchasePrice: 2.0, sellingPrice: 4.5, expiryDate: new Date('2027-04-12'), minStockThreshold: 25 }, // Low Stock Alert
      { name: 'Lipitor 10mg', manufacturer: 'Pfizer Inc', batchNumber: 'LIPI-30922', stockQuantity: 120, purchasePrice: 3.5, sellingPrice: 7.0, expiryDate: new Date('2026-07-20'), minStockThreshold: 15 }, // Near Expiry Alert
      { name: 'Ibuprofen 400mg', manufacturer: 'Abbott Labs', batchNumber: 'IBU-99018', stockQuantity: 300, purchasePrice: 0.8, sellingPrice: 2.2, expiryDate: new Date('2029-01-30'), minStockThreshold: 30 },
      { name: 'Metformin 850mg', manufacturer: 'Merck Group', batchNumber: 'MET-88716', stockQuantity: 8, purchasePrice: 1.2, sellingPrice: 3.0, expiryDate: new Date('2027-11-05'), minStockThreshold: 10 }, // Low Stock
    ]);

    console.log('Seeding Appointments...');

    // 7. Seed Appointments (Past, Present, Future)
    const appt1 = await Appointment.create({
      patient: patientProfile1._id,
      doctor: docProfile1._id,
      department: departments[0]._id, // Cardiology
      date: new Date(), // Today
      timeSlot: '09:00 AM',
      status: 'Confirmed',
      queueNumber: 1,
      notes: 'Routine cardiovascular checkup following heart palpitation logs.',
    });

    const appt2 = await Appointment.create({
      patient: patientProfile2._id,
      doctor: docProfile2._id,
      department: departments[1]._id, // Neurology
      date: new Date(), // Today
      timeSlot: '10:00 AM',
      status: 'Pending',
      queueNumber: 1,
      notes: 'Recurring migraines study.',
    });

    const appt3 = await Appointment.create({
      patient: patientProfile3._id,
      doctor: docProfile3._id,
      department: departments[2]._id, // Orthopedics
      date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      timeSlot: '09:00 AM',
      status: 'Confirmed',
      queueNumber: 1,
      notes: 'Ankle pain inspection.',
    });

    const pastAppt = await Appointment.create({
      patient: patientProfile1._id,
      doctor: docProfile1._id,
      department: departments[0]._id, // Cardiology
      date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
      timeSlot: '02:00 PM',
      status: 'Completed',
      queueNumber: 3,
      notes: 'First consultation regarding high blood pressure.',
    });

    console.log('Seeding Prescriptions & Medical Records...');

    // 8. Seed Prescriptions
    await Prescription.create({
      appointment: pastAppt._id,
      patient: patientProfile1._id,
      doctor: docProfile1._id,
      diagnosis: 'Stage 1 Essential Hypertension',
      medicines: [
        { name: 'Lipitor 10mg', dosage: '1 tablet', frequency: 'Once daily', duration: '30 days', instructions: 'Night after dinner' },
        { name: 'Paracetamol 500mg', dosage: '1 tablet', frequency: 'As needed', duration: '5 days', instructions: 'For headaches' },
      ],
      advice: 'Reduce sodium intake. Walk 30 minutes daily. Monitor blood pressure twice a week.',
    });

    // 9. Seed Medical Records
    await MedicalRecord.create({
      patient: patientProfile1._id,
      doctor: docProfile1._id,
      recordType: 'Diagnosis',
      description: 'Patient presented with elevated BP of 145/95 mmHg. Initiated cardiovascular therapy program.',
      date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    });

    console.log('Seeding Lab Tests...');

    // 10. Seed Lab Tests
    await LabTest.create({
      patient: patientProfile1._id,
      testName: 'Lipid Profile & Cholesterol Panel',
      technician: labUser._id,
      status: 'Completed',
      resultNotes: 'Total cholesterol levels moderately high (240 mg/dL). Triglycerides: 160 mg/dL.',
      reportFile: '',
      date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
    });

    await LabTest.create({
      patient: patientProfile2._id,
      testName: 'Complete Blood Count (CBC)',
      technician: null,
      status: 'Pending',
      date: new Date(),
    });

    console.log('Seeding Invoices...');

    // 11. Seed Invoices
    await Invoice.create({
      patient: patientProfile1._id,
      appointment: pastAppt._id,
      billingItems: [
        { description: 'Cardiology Consultation Fee', amount: 150 },
        { description: 'Lipid Profile Lab Test Fee', amount: 80 },
        { description: 'Lipitor Pharmacy Medication charge', amount: 45 },
      ],
      subTotal: 275,
      taxRate: 18,
      taxAmount: 49.5,
      discount: 25,
      total: 299.5,
      paymentStatus: 'Paid',
      paymentMethod: 'UPI',
      date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
    });

    await Invoice.create({
      patient: patientProfile2._id,
      appointment: appt2._id,
      billingItems: [
        { description: 'Neurology Consultation Fee', amount: 180 },
      ],
      subTotal: 180,
      taxRate: 18,
      taxAmount: 32.4,
      discount: 0,
      total: 212.4,
      paymentStatus: 'Unpaid',
      paymentMethod: 'None',
      date: new Date(),
    });

    console.log('Seeding Notifications & Logs...');

    // 12. Seed Notifications
    await Notification.create({
      recipientRole: 'Pharmacist',
      title: 'Low Medicine Stock',
      message: 'Amoxicillin 250mg has fallen below the minimum stock threshold (15 remaining).',
      type: 'Inventory',
    });

    await Notification.create({
      recipientRole: 'Admin',
      title: 'New Patient Registration',
      message: 'James Carter registered online as a patient.',
      type: 'Registration',
    });

    // 13. Seed Audit Logs
    await AuditLog.create({
      actor: adminUser._id,
      action: 'CREATE',
      module: 'Doctors',
      details: 'Added Dr. Robert Chen to the hospital cardiology network.',
    });

    await AuditLog.create({
      actor: superAdminUser._id,
      action: 'LOGIN',
      module: 'Auth',
      details: 'Super Admin logged in from local workstation.',
    });

    console.log('Database Seeding Completed Successfully!');
    process.exit(0);
  } catch (error) {
    console.error(`Database Seeding Failed: ${error.message}`);
    process.exit(1);
  }
};

seedData();
