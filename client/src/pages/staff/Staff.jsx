import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaUsers, FaPlus, FaCalendarAlt, FaDollarSign, FaUserClock, FaCheck, FaTimes } from 'react-icons/fa';

const Staff = () => {
  const { user } = useAuth();
  const [staff, setStaff] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'Nurse',
    department: '',
    salary: '',
  });

  useEffect(() => {
    loadStaff();
    loadDepartments();
  }, []);

  const loadStaff = async () => {
    setLoading(true);
    try {
      const response = await API.get('/staff');
      if (response.data.success) {
        setStaff(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load staff roster:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const response = await API.get('/departments');
      if (response.data.success) {
        setDepartments(response.data.data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newStaff,
        salary: parseFloat(newStaff.salary),
        department: newStaff.department || null,
      };

      const response = await API.post('/staff', payload);
      if (response.data.success) {
        toast.success('Staff profile and account provisioned!');
        setShowAddModal(false);
        setNewStaff({
          name: '',
          email: '',
          password: '',
          phone: '',
          role: 'Nurse',
          department: '',
          salary: '',
        });
        loadStaff();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Provisioning failed.');
    }
  };

  const handleAttendance = async (staffId, status) => {
    try {
      const response = await API.post(`/staff/${staffId}/attendance`, { status });
      if (response.data.success) {
        toast.success(`Attendance logged: ${status}`);
        loadStaff();
      }
    } catch (error) {
      toast.error('Failed to log attendance.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Staff Management</h1>
          <p className="text-slate-400 text-xs mt-0.5">Manage operational teams, shifts, and log daily attendance.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
        >
          <FaPlus /> Provision Staff
        </button>
      </div>

      {/* Staff list */}
      <div className="glass-card overflow-hidden text-xs">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading staff roster...</div>
        ) : staff.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No staff members registered.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-850 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Staff Member</th>
                  <th className="p-4">Role / Department</th>
                  <th className="p-4">Contact Phone</th>
                  <th className="p-4 text-center">Monthly Salary ($)</th>
                  <th className="p-4 text-center">Today's Attendance</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {staff.map((s) => {
                  // Check if today's attendance has been logged
                  const todayStr = new Date().toDateString();
                  const todayLog = s.attendance?.find(log => new Date(log.date).toDateString() === todayStr);
                  
                  return (
                    <tr key={s._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="p-4 font-bold text-slate-800 dark:text-slate-200">{s.name}</td>
                      <td className="p-4">
                        <div className="font-semibold text-blue-500">{s.role}</div>
                        <span className="text-[10px] text-slate-400">{s.department?.name || 'Administrative'}</span>
                      </td>
                      <td className="p-4 text-slate-500">{s.phone}</td>
                      <td className="p-4 text-center font-semibold text-slate-700 dark:text-slate-350">
                        ${s.salary}
                      </td>
                      <td className="p-4 text-center">
                        {todayLog ? (
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border
                            ${todayLog.status === 'Present' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : ''}
                            ${todayLog.status === 'Absent' ? 'bg-red-500/10 text-red-500 border-red-500/20' : ''}
                            ${todayLog.status === 'On Leave' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : ''}
                          `}>
                            {todayLog.status}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Not Logged</span>
                        )}
                      </td>
                      <td className="p-4 text-center flex items-center justify-center gap-1.5">
                        {/* Attendance triggers */}
                        <button
                          onClick={() => handleAttendance(s._id, 'Present')}
                          className="p-1 bg-emerald-500/10 hover:bg-emerald-500 hover:text-white border border-emerald-500/25 rounded text-emerald-600 transition-colors"
                          title="Mark Present"
                        >
                          <FaCheck size={10} />
                        </button>
                        <button
                          onClick={() => handleAttendance(s._id, 'Absent')}
                          className="p-1 bg-red-500/10 hover:bg-red-500 hover:text-white border border-red-500/25 rounded text-red-600 transition-colors"
                          title="Mark Absent"
                        >
                          <FaTimes size={10} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Provision Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-md flex flex-col p-6 animate-fadeIn">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Provision Staff Member</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddSubmit} className="space-y-4 py-4 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Staff Name</label>
                <input
                  type="text"
                  placeholder="Nurse Emily Watson"
                  value={newStaff.name}
                  onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="emily@hms.com"
                    value={newStaff.email}
                    onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Password</label>
                  <input
                    type="password"
                    placeholder="Temporary Password"
                    value={newStaff.password}
                    onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 009-8822"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Monthly Salary ($)</label>
                  <input
                    type="number"
                    placeholder="4200"
                    value={newStaff.salary}
                    onChange={(e) => setNewStaff({ ...newStaff, salary: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Staff Role</label>
                  <select
                    value={newStaff.role}
                    onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                    required
                  >
                    <option value="Nurse">Nurse</option>
                    <option value="Receptionist">Receptionist</option>
                    <option value="Laboratory Staff">Laboratory Staff</option>
                    <option value="Pharmacist">Pharmacist</option>
                    <option value="Accountant">Accountant</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Assigned Department</label>
                  <select
                    value={newStaff.department}
                    onChange={(e) => setNewStaff({ ...newStaff, department: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                  >
                    <option value="">No Clinical Dept (Admin)</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Provision Staff
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Staff;
