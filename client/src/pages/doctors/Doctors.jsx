import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaUserMd, FaHospital, FaPhone, FaDollarSign, FaCalendarAlt, FaPlus } from 'react-icons/fa';

const Doctors = () => {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [loading, setLoading] = useState(true);

  // Admin provision modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDoctor, setNewDoctor] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialization: '',
    consultationFee: '',
    department: '',
  });

  useEffect(() => {
    loadDoctors();
    loadDepartments();
  }, [search, selectedDept]);

  const loadDoctors = async () => {
    setLoading(true);
    try {
      const response = await API.get('/doctors', {
        params: { search, department: selectedDept },
      });
      if (response.data.success) {
        setDoctors(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load doctors:', error.message);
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
      console.error('Failed to load departments:', error.message);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newDoctor,
        consultationFee: parseFloat(newDoctor.consultationFee),
      };

      const response = await API.post('/doctors', payload);
      if (response.data.success) {
        toast.success('Doctor account provisioned successfully!');
        setShowAddModal(false);
        setNewDoctor({
          name: '',
          email: '',
          password: '',
          phone: '',
          specialization: '',
          consultationFee: '',
          department: '',
        });
        loadDoctors();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Provisioning failed.');
    }
  };

  const toggleAvailability = async (id, currentStatus) => {
    try {
      const response = await API.put(`/doctors/${id}`, { available: !currentStatus });
      if (response.data.success) {
        toast.success('Doctor availability updated.');
        loadDoctors();
      }
    } catch (error) {
      toast.error('Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Doctor Directory</h1>
          <p className="text-slate-400 text-xs mt-0.5">Explore medical specializations and scheduling slots.</p>
        </div>
        {['Super Admin', 'Admin'].includes(user?.role) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Provision Doctor
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <input
          type="text"
          placeholder="Search by doctor name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-80 px-3.5 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <select
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
          className="w-full sm:w-60 px-3.5 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {/* Grid of Doctor Cards */}
      {loading ? (
        <div className="text-center text-xs text-slate-400 py-12">Loading doctor roster...</div>
      ) : doctors.length === 0 ? (
        <div className="text-center text-xs text-slate-400 py-12">No doctors found matching filters.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <div key={doc._id} className="glass-card p-5 flex flex-col justify-between relative overflow-hidden group">
              {/* Availability tag */}
              <div className="absolute top-4 right-4">
                <button
                  disabled={!['Super Admin', 'Admin'].includes(user?.role)}
                  onClick={() => toggleAvailability(doc._id, doc.available)}
                  className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold tracking-wider cursor-pointer border
                    ${doc.available
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : 'bg-red-500/10 text-red-500 border-red-500/20'
                    }
                  `}
                >
                  {doc.available ? 'AVAILABLE' : 'OFFLINE'}
                </button>
              </div>

              {/* Bio details */}
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center shrink-0">
                    <FaUserMd size={26} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 dark:text-white truncate">{doc.name}</h3>
                    <p className="text-[11px] text-blue-500 font-semibold">{doc.specialization}</p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-1 truncate">
                      <FaHospital className="shrink-0" /> {doc.department?.name || 'Unassigned'}
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2 text-xs text-slate-500">
                  <p className="flex items-center gap-2"><FaPhone /> {doc.phone}</p>
                  <p className="flex items-center gap-2"><FaDollarSign /> Consultation Fee: <span className="font-semibold text-slate-700 dark:text-slate-300">${doc.consultationFee}</span></p>
                </div>

                {/* Schedules */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                    <FaCalendarAlt /> Working Days
                  </span>
                  {doc.schedule?.length === 0 ? (
                    <span className="text-[10px] text-slate-400">No scheduled hours declared</span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {doc.schedule?.map((s) => (
                        <span
                          key={s.day}
                          className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[9px] rounded font-medium border border-slate-200 dark:border-slate-750"
                        >
                          {s.day}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Provision Doctor Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Provision Doctor Account</h3>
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
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Doctor Name</label>
                <input
                  type="text"
                  placeholder="Dr. Robert Chen"
                  value={newDoctor.name}
                  onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="robert.chen@hms.com"
                    value={newDoctor.email}
                    onChange={(e) => setNewDoctor({ ...newDoctor, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Password</label>
                  <input
                    type="password"
                    placeholder="Temporary Password"
                    value={newDoctor.password}
                    onChange={(e) => setNewDoctor({ ...newDoctor, password: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 789-2281"
                    value={newDoctor.phone}
                    onChange={(e) => setNewDoctor({ ...newDoctor, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Consultation Fee ($)</label>
                  <input
                    type="number"
                    placeholder="150"
                    value={newDoctor.consultationFee}
                    onChange={(e) => setNewDoctor({ ...newDoctor, consultationFee: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Specialization</label>
                  <input
                    type="text"
                    placeholder="Cardiologist"
                    value={newDoctor.specialization}
                    onChange={(e) => setNewDoctor({ ...newDoctor, specialization: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Clinical Department</label>
                  <select
                    value={newDoctor.department}
                    onChange={(e) => setNewDoctor({ ...newDoctor, department: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  >
                    <option value="">Choose Department</option>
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
                Provision Account
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Doctors;
