import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaFileMedical, FaUserInjured, FaUserMd, FaCalendarAlt, FaPlus, FaSearch } from 'react-icons/fa';

const MedicalRecords = () => {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRecord, setNewRecord] = useState({
    patient: '',
    recordType: 'Diagnosis',
    description: '',
    date: '',
  });

  useEffect(() => {
    if (user.role === 'Patient') {
      loadPersonalRecords();
    } else {
      loadPatients();
      loadAllRecords();
    }
  }, [selectedPatient]);

  const loadPersonalRecords = async () => {
    setLoading(true);
    try {
      // Find patient profile first
      const profileResp = await API.get('/auth/me');
      const patientId = profileResp.data.profile?._id;
      if (patientId) {
        const recordsResp = await API.get(`/records/patient/${patientId}`);
        if (recordsResp.data.success) {
          setRecords(recordsResp.data.data);
        }
      }
    } catch (error) {
      console.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadPatients = async () => {
    try {
      const response = await API.get('/patients', { params: { limit: 100 } });
      if (response.data.success) {
        setPatients(response.data.data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const loadAllRecords = async () => {
    setLoading(true);
    try {
      let endpoint = '/records';
      // If we filtered by patient
      if (selectedPatient) {
        endpoint = `/records/patient/${selectedPatient}`;
      } else {
        // Just load all appointments or fetch records. Wait! Backend has getPatientRecords under /records/patient/:id. 
        // If no patient selected, we will fetch empty or show prompt, because records are patient-specific. Let's list from all records if database allows, or show a prompt to select a patient.
        // Let's call /records/patient/<firstPatientId> or show a clean helper select. To keep it robust, let's fetch for the first patient in patients list if selectedPatient is empty and patients are available.
        setRecords([]);
        setLoading(false);
        return;
      }

      const response = await API.get(endpoint);
      if (response.data.success) {
        setRecords(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load records:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!newRecord.patient || !newRecord.description) {
      return toast.error('Please enter patient and details');
    }

    try {
      const response = await API.post('/records', newRecord);
      if (response.data.success) {
        toast.success('Medical chart updated successfully!');
        setShowAddModal(false);
        setNewRecord({ patient: '', recordType: 'Diagnosis', description: '', date: '' });
        
        // Reload
        if (user.role === 'Patient') {
          loadPersonalRecords();
        } else {
          setSelectedPatient(newRecord.patient);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Creation failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Medical Records</h1>
          <p className="text-slate-400 text-xs mt-0.5">Explore medical logs, clinical histories, and diagnoses.</p>
        </div>
        {['Super Admin', 'Admin', 'Doctor', 'Nurse'].includes(user.role) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Add Health Log
          </button>
        )}
      </div>

      {/* Select Patient filter for Staff */}
      {user.role !== 'Patient' && (
        <div className="glass-card p-4 flex flex-col sm:flex-row items-center gap-4 justify-between">
          <div className="flex items-center gap-2 w-full sm:w-80">
            <FaSearch className="text-slate-400 shrink-0" size={12} />
            <select
              value={selectedPatient}
              onChange={(e) => setSelectedPatient(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Choose Patient to View Records</option>
              {patients.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.patientId})
                </option>
              ))}
            </select>
          </div>
          {selectedPatient === '' && (
            <span className="text-[10px] text-amber-500 font-semibold bg-amber-500/10 px-3 py-1 rounded-lg">
              Choose a patient from the list to display their charts.
            </span>
          )}
        </div>
      )}

      {/* Medical History Timeline */}
      {loading ? (
        <div className="text-center text-xs text-slate-400 py-12">Loading health timeline...</div>
      ) : records.length === 0 ? (
        <div className="text-center text-xs text-slate-400 py-12">
          {user.role === 'Patient'
            ? 'No medical record history on file.'
            : selectedPatient
              ? 'No clinical records found for this patient.'
              : 'Select a patient above to load history.'
          }
        </div>
      ) : (
        <div className="relative border-l border-slate-200 dark:border-slate-850 ml-4 space-y-8 py-4">
          {records.map((rec, index) => (
            <div key={rec._id} className="relative pl-6 animate-fadeIn">
              {/* Bullet node */}
              <span className="absolute -left-3 top-1.5 h-6 w-6 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/25 flex items-center justify-center">
                <FaFileMedical size={12} />
              </span>

              {/* Record Card */}
              <div className="glass-card p-5 max-w-2xl space-y-3">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 text-[10px] font-bold tracking-wide uppercase">
                      {rec.recordType}
                    </span>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-white mt-1.5 leading-tight">
                      Clinical Chart Entry
                    </h3>
                  </div>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <FaCalendarAlt size={10} /> {new Date(rec.date).toLocaleDateString()}
                  </span>
                </div>

                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed font-medium bg-slate-50 dark:bg-slate-950/10 p-3 rounded-lg">
                  {rec.description}
                </p>

                <div className="flex justify-between items-center text-[10px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                  <span className="flex items-center gap-1.5">
                    <FaUserMd /> Diagnosed By: Dr. {rec.doctor?.name || 'Staff'}
                  </span>
                  {rec.attachments?.length > 0 && (
                    <div className="flex gap-2">
                      {rec.attachments.map((attach, aIdx) => (
                        <a
                          key={aIdx}
                          href={attach.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 hover:underline"
                        >
                          Attachment {aIdx + 1}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Health Log Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-md flex flex-col p-6 animate-fadeIn">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Record Health Event</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddSubmit} className="space-y-4 py-4 text-xs">
              {/* Select Patient */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Patient</label>
                <select
                  value={newRecord.patient}
                  onChange={(e) => setNewRecord({ ...newRecord, patient: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:ring-1"
                  required
                >
                  <option value="">Select Patient</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.patientId})
                    </option>
                  ))}
                </select>
              </div>

              {/* Record Type */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Record Type</label>
                <select
                  value={newRecord.recordType}
                  onChange={(e) => setNewRecord({ ...newRecord, recordType: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:ring-1"
                >
                  <option value="Diagnosis">Diagnosis</option>
                  <option value="Treatment">Treatment</option>
                  <option value="Surgery">Surgery</option>
                  <option value="LabReport">Laboratory Report</option>
                  <option value="Imaging">X-Ray / MRI Scan</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Event Date</label>
                <input
                  type="date"
                  value={newRecord.date}
                  onChange={(e) => setNewRecord({ ...newRecord, date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Diagnosis Details & Advice</label>
                <textarea
                  placeholder="Describe treatment, clinical findings, or surgery advice..."
                  value={newRecord.description}
                  onChange={(e) => setNewRecord({ ...newRecord, description: e.target.value })}
                  rows="4"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                File Medical Record
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalRecords;
