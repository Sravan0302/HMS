import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  FaHeartbeat,
  FaThLarge,
  FaUserInjured,
  FaUserMd,
  FaHospital,
  FaCalendarCheck,
  FaPrescription,
  FaFileMedical,
  FaMicroscope,
  FaPills,
  FaFileInvoiceDollar,
  FaUsers,
  FaChartLine,
  FaUserCircle,
  FaChevronLeft,
  FaChevronRight,
} from 'react-icons/fa';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user } = useAuth();
  if (!user) return null;

  // Define menu structure with allowed roles
  const menuItems = [
    { path: '/dashboard', name: 'Dashboard', icon: FaThLarge, roles: ['All'] },
    { path: '/departments', name: 'Departments', icon: FaHospital, roles: ['Super Admin', 'Admin', 'Receptionist', 'Doctor'] },
    { path: '/doctors', name: 'Doctors', icon: FaUserMd, roles: ['Super Admin', 'Admin', 'Receptionist', 'Patient'] },
    { path: '/patients', name: 'Patients', icon: FaUserInjured, roles: ['Super Admin', 'Admin', 'Receptionist', 'Nurse', 'Doctor', 'Laboratory Staff'] },
    { path: '/appointments', name: 'Appointments', icon: FaCalendarCheck, roles: ['Super Admin', 'Admin', 'Receptionist', 'Nurse', 'Doctor', 'Patient'] },
    { path: '/prescriptions', name: 'Prescriptions', icon: FaPrescription, roles: ['Super Admin', 'Admin', 'Doctor', 'Pharmacist', 'Patient'] },
    { path: '/records', name: 'Medical Records', icon: FaFileMedical, roles: ['Super Admin', 'Admin', 'Doctor', 'Nurse', 'Patient'] },
    { path: '/laboratory', name: 'Lab Tests', icon: FaMicroscope, roles: ['Super Admin', 'Admin', 'Doctor', 'Laboratory Staff', 'Patient'] },
    { path: '/inventory', name: 'Pharmacy Stock', icon: FaPills, roles: ['Super Admin', 'Admin', 'Pharmacist'] },
    { path: '/billing', name: 'Invoices & Bills', icon: FaFileInvoiceDollar, roles: ['Super Admin', 'Admin', 'Accountant', 'Patient'] },
    { path: '/staff', name: 'Staff Management', icon: FaUsers, roles: ['Super Admin', 'Admin'] },
    { path: '/reports', name: 'Reports & Export', icon: FaChartLine, roles: ['Super Admin', 'Admin', 'Accountant', 'Pharmacist'] },
    { path: '/profile', name: 'Profile Settings', icon: FaUserCircle, roles: ['All'] },
  ];

  // Filter menu items by user role
  const filteredMenuItems = menuItems.filter(
    (item) => item.roles.includes('All') || item.roles.includes(user.role)
  );

  return (
    <aside
      className={`fixed top-0 left-0 z-20 h-screen transition-all duration-300 sidebar-gradient text-slate-300 flex flex-col border-r border-slate-800/80
        ${isOpen ? 'w-64' : 'w-20'}
      `}
    >
      {/* Sidebar Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/60 bg-slate-950/40">
        <Link to="/dashboard" className="flex items-center gap-2 overflow-hidden">
          <div className="p-2 bg-blue-600 rounded-lg text-white shrink-0">
            <FaHeartbeat className="text-xl" />
          </div>
          {isOpen && (
            <span className="font-bold text-white tracking-wider text-sm whitespace-nowrap animate-fadeIn">
              METROPOLITAN
            </span>
          )}
        </Link>
        <button
          onClick={toggleSidebar}
          className="hidden md:flex p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 hover:text-white text-slate-400 border border-slate-700/50"
        >
          {isOpen ? <FaChevronLeft size={12} /> : <FaChevronRight size={12} />}
        </button>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {filteredMenuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-4 px-3 py-3 rounded-lg text-sm font-medium transition-all group duration-200
                ${isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-900/30'
                  : 'hover:bg-slate-800/50 hover:text-slate-100 text-slate-400'
                }
              `}
            >
              <Icon className="text-lg shrink-0" />
              {isOpen && <span className="whitespace-nowrap">{item.name}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* User Quick Info */}
      <div className="p-4 border-t border-slate-800/60 bg-slate-950/20">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-10 h-10 rounded-full bg-slate-800 shrink-0 border border-slate-700 flex items-center justify-center text-blue-400 font-bold">
            {user.name.charAt(0).toUpperCase()}
          </div>
          {isOpen && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-white truncate">{user.name}</span>
              <span className="text-xs text-slate-500 truncate capitalize">{user.role}</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
