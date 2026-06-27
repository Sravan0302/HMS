import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaHospital, FaPlus, FaUserMd, FaFileAlt, FaToggleOn, FaToggleOff } from 'react-icons/fa';

const Departments = () => {
  const { user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [showAddModal, setShowAddModal] = useState(false);
  const [newDept, setNewDept] = useState({
    name: '',
    description: '',
    head: '',
  });

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const response = await API.get('/departments');
      if (response.data.success) {
        setDepartments(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load departments:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await API.post('/departments', newDept);
      if (response.data.success) {
        toast.success('Department created successfully!');
        setShowAddModal(false);
        setNewDept({ name: '', description: '', head: '' });
        loadDepartments();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Creation failed.');
    }
  };

  const toggleStatus = async (id, currentStatus) => {
    try {
      const response = await API.put(`/departments/${id}`, { active: !currentStatus });
      if (response.data.success) {
        toast.success('Department status updated.');
        loadDepartments();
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
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Hospital Departments</h1>
          <p className="text-slate-400 text-xs mt-0.5">Manage clinical units, heads of department, and directories.</p>
        </div>
        {['Super Admin', 'Admin'].includes(user?.role) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Add Department
          </button>
        )}
      </div>

      {/* Grid of Departments */}
      {loading ? (
        <div className="text-center text-xs text-slate-400 py-12">Loading departments...</div>
      ) : departments.length === 0 ? (
        <div className="text-center text-xs text-slate-400 py-12">No departments registered.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept) => (
            <div key={dept._id} className="glass-card p-5 space-y-4 flex flex-col justify-between">
              <div>
                {/* Header info */}
                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <FaHospital size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-white leading-tight">{dept.name}</h3>
                      <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wide">
                        {dept.active ? 'Active Unit' : 'Inactive Unit'}
                      </span>
                    </div>
                  </div>
                  {['Super Admin', 'Admin'].includes(user?.role) && (
                    <button
                      onClick={() => toggleStatus(dept._id, dept.active)}
                      className={`text-lg transition-colors cursor-pointer
                        ${dept.active ? 'text-emerald-500' : 'text-slate-400'}
                      `}
                      title={dept.active ? 'Deactivate Department' : 'Activate Department'}
                    >
                      {dept.active ? <FaToggleOn size={22} /> : <FaToggleOff size={22} />}
                    </button>
                  )}
                </div>

                {/* Description */}
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-3.5 flex gap-1.5 items-start">
                  <FaFileAlt size={12} className="shrink-0 mt-0.5" />
                  {dept.description || 'No description provided.'}
                </p>
              </div>

              {/* Head info */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                <FaUserMd className="text-slate-400 shrink-0" />
                <span>Head of Department: <strong>{dept.head || 'Unassigned'}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Department Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Create Clinical Department</h3>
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
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Department Name</label>
                <input
                  type="text"
                  placeholder="Cardiology"
                  value={newDept.name}
                  onChange={(e) => setNewDept({ ...newDept, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Head of Department</label>
                <input
                  type="text"
                  placeholder="Dr. Robert Chen"
                  value={newDept.head}
                  onChange={(e) => setNewDept({ ...newDept, head: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Description / Services</label>
                <textarea
                  placeholder="Brief summary of department services..."
                  value={newDept.description}
                  onChange={(e) => setNewDept({ ...newDept, description: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Create Department
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Departments;
