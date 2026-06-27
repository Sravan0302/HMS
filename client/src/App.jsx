import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider } from './context/SocketContext';
import { ToastContainer } from 'react-toastify';

// Import CSS
import 'react-toastify/dist/ReactToastify.css';
import './index.css';

// Layouts
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

import Dashboard from './pages/dashboard/Dashboard';
import Departments from './pages/departments/Departments';
import Doctors from './pages/doctors/Doctors';
import Patients from './pages/patients/Patients';
import Appointments from './pages/appointments/Appointments';
import Prescriptions from './pages/prescriptions/Prescriptions';
import MedicalRecords from './pages/records/MedicalRecords';
import Laboratory from './pages/laboratory/Laboratory';
import Inventory from './pages/inventory/Inventory';
import Billing from './pages/billing/Billing';
import Staff from './pages/staff/Staff';
import Reports from './pages/reports/Reports';
import Profile from './pages/profile/Profile';
import NotFound from './pages/error/NotFound';

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              {/* Redirect root to dashboard */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              {/* Public Auth Routes */}
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgotpassword" element={<ForgotPassword />} />
                <Route path="/resetpassword/:token" element={<ResetPassword />} />
              </Route>

              {/* Protected Dashboard Routes */}
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/departments" element={<Departments />} />
                <Route path="/doctors" element={<Doctors />} />
                <Route path="/patients" element={<Patients />} />
                <Route path="/appointments" element={<Appointments />} />
                <Route path="/prescriptions" element={<Prescriptions />} />
                <Route path="/records" element={<MedicalRecords />} />
                <Route path="/laboratory" element={<Laboratory />} />
                <Route path="/inventory" element={<Inventory />} />
                <Route path="/billing" element={<Billing />} />
                <Route path="/staff" element={<Staff />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/profile" element={<Profile />} />
                
                {/* 404 Route */}
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </BrowserRouter>
          
          {/* Toast notifications portal */}
          <ToastContainer />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
