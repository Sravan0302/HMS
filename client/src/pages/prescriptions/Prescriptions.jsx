import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaPrescription, FaPlus, FaTrashAlt, FaDownload, FaEye } from 'react-icons/fa';

const Prescriptions = () => {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [showWriteModal, setShowWriteModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(null);

  // Writer form state
  const [diagnosis, setDiagnosis] = useState('');
  const [advice, setAdvice] = useState('');
  const [selectedPatient, setSelectedPatient] = useState('');
  const [selectedAppt, setSelectedAppt] = useState('');
  const [medicines, setMedicines] = useState([
    { name: '', dosage: '', frequency: 'Once daily', duration: '', instructions: '' },
  ]);

  useEffect(() => {
    loadPrescriptions();
    if (user.role === 'Doctor') {
      loadPatients();
      loadAppointments();
    }
  }, []);

  const loadPrescriptions = async () => {
    setLoading(true);
    try {
      const response = await API.get('/prescriptions');
      if (response.data.success) {
        setPrescriptions(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load prescriptions:', error.message);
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

  const loadAppointments = async () => {
    try {
      // Load completed or confirmed appointments to link prescription to
      const response = await API.get('/appointments');
      if (response.data.success) {
        setAppointments(response.data.data.filter(a => a.status === 'Confirmed' || a.status === 'Completed'));
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddMedicineRow = () => {
    setMedicines([...medicines, { name: '', dosage: '', frequency: 'Once daily', duration: '', instructions: '' }]);
  };

  const handleRemoveMedicineRow = (index) => {
    const list = [...medicines];
    list.splice(index, 1);
    setMedicines(list);
  };

  const handleMedicineChange = (index, field, value) => {
    const list = [...medicines];
    list[index][field] = value;
    setMedicines(list);
  };

  const handleWriteSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatient || !selectedAppt || !diagnosis || medicines.some(m => !m.name)) {
      return toast.error('Please fill in all clinical details.');
    }

    try {
      const response = await API.post('/prescriptions', {
        appointment: selectedAppt,
        patient: selectedPatient,
        diagnosis,
        medicines,
        advice,
      });

      if (response.data.success) {
        toast.success('Prescription generated successfully!');
        setShowWriteModal(false);
        setDiagnosis('');
        setAdvice('');
        setSelectedPatient('');
        setSelectedAppt('');
        setMedicines([{ name: '', dosage: '', frequency: 'Once daily', duration: '', instructions: '' }]);
        loadPrescriptions();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Submission failed.');
    }
  };

  const handleDownloadPDF = async (prescriptionId) => {
    try {
      toast.info('Compiling document PDF...');
      const response = await API.get(`/prescriptions/${prescriptionId}/print`, {
        responseType: 'blob', // Important: receives binary stream
      });
      
      const file = new Blob([response.data], { type: 'application/pdf' });
      const fileURL = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = fileURL;
      link.setAttribute('download', `prescription_${prescriptionId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to compile PDF.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Prescriptions</h1>
          <p className="text-slate-400 text-xs mt-0.5">Explore medical charts and write clinical prescriptions.</p>
        </div>
        {user.role === 'Doctor' && (
          <button
            onClick={() => setShowWriteModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Write Prescription
          </button>
        )}
      </div>

      {/* Prescriptions List */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading prescription logs...</div>
        ) : prescriptions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No prescriptions found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-850 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Date</th>
                  <th className="p-4">Patient</th>
                  <th className="p-4">Doctor</th>
                  <th className="p-4">Diagnosis</th>
                  <th className="p-4">Medicines</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {prescriptions.map((pres) => (
                  <tr key={pres._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="p-4 text-slate-500">{new Date(pres.date).toLocaleDateString()}</td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{pres.patient?.name}</div>
                      <span className="text-[10px] text-slate-400">{pres.patient?.patientId}</span>
                    </td>
                    <td className="p-4 font-medium text-slate-700 dark:text-slate-300">Dr. {pres.doctor?.name}</td>
                    <td className="p-4 truncate max-w-[150px]" title={pres.diagnosis}>
                      {pres.diagnosis}
                    </td>
                    <td className="p-4">
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded font-semibold border border-slate-200 dark:border-slate-700">
                        {pres.medicines?.length} Drugs
                      </span>
                    </td>
                    <td className="p-4 text-center flex items-center justify-center gap-2">
                      <button
                        onClick={() => setShowViewModal(pres)}
                        className="p-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                        title="Quick View"
                      >
                        <FaEye size={12} />
                      </button>
                      <button
                        onClick={() => handleDownloadPDF(pres._id)}
                        className="p-1.5 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-lg"
                        title="Download PDF"
                      >
                        <FaDownload size={11} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 1. Quick View Modal */}
      {showViewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white">Prescription Details</h3>
                <p className="text-[10px] text-slate-450">Date: {new Date(showViewModal.date).toLocaleDateString()}</p>
              </div>
              <button
                onClick={() => setShowViewModal(null)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-950/20 rounded-xl">
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Patient</p>
                  <p className="font-semibold">{showViewModal.patient?.name}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Doctor</p>
                  <p className="font-semibold">Dr. {showViewModal.doctor?.name}</p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-1">Diagnosis</h4>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium bg-slate-50 dark:bg-slate-950/10 p-2.5 rounded-lg">
                  {showViewModal.diagnosis}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-2">Prescribed Drugs</h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
                  {showViewModal.medicines?.map((med, index) => (
                    <div key={index} className="p-2.5 bg-slate-50/20 dark:bg-slate-950/5 flex justify-between items-center text-[11px]">
                      <div>
                        <p className="font-bold text-slate-700 dark:text-slate-200">{med.name}</p>
                        <p className="text-slate-400 text-[10px] mt-0.5">{med.instructions}</p>
                      </div>
                      <div className="text-right text-[10px] text-slate-500">
                        <p className="font-semibold text-blue-500">{med.dosage}</p>
                        <p className="mt-0.5">{med.frequency} | {med.duration}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {showViewModal.advice && (
                <div>
                  <h4 className="font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-1">General Advice</h4>
                  <p className="text-slate-650 dark:text-slate-400 leading-relaxed p-2 bg-blue-50/20 dark:bg-blue-950/10 rounded-lg">
                    {showViewModal.advice}
                  </p>
                </div>
              )}

              <button
                onClick={() => handleDownloadPDF(showViewModal._id)}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center justify-center gap-2"
              >
                <FaDownload /> Download PDF Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Write Prescription Modal */}
      {showWriteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <FaPrescription /> Write Medical Prescription
              </h3>
              <button
                onClick={() => setShowWriteModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            <form onSubmit={handleWriteSubmit} className="space-y-4 py-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                {/* Select Patient */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Patient</label>
                  <select
                    value={selectedPatient}
                    onChange={(e) => setSelectedPatient(e.target.value)}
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

                {/* Select Appointment */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Linked Appointment</label>
                  <select
                    value={selectedAppt}
                    onChange={(e) => setSelectedAppt(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:ring-1"
                    required
                  >
                    <option value="">Select Appointment</option>
                    {appointments.map((a) => (
                      <option key={a._id} value={a._id}>
                        {new Date(a.date).toLocaleDateString()} | {a.timeSlot} (Q: {a.queueNumber})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Diagnosis */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Diagnosis</label>
                <input
                  type="text"
                  placeholder="Acute upper respiratory tract infection / Migraine"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                  required
                />
              </div>

              {/* Dynamic Medicine Rows */}
              <div>
                <div className="flex justify-between items-center mb-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Medications</span>
                  <button
                    type="button"
                    onClick={handleAddMedicineRow}
                    className="text-blue-500 hover:text-blue-600 font-semibold flex items-center gap-1"
                  >
                    <FaPlus size={10} /> Add Medication
                  </button>
                </div>

                <div className="space-y-3.5 max-h-48 overflow-y-auto pr-1">
                  {medicines.map((med, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-center bg-slate-50/40 dark:bg-slate-950/10 p-2 border border-slate-250 dark:border-slate-800 rounded-lg">
                      <div className="col-span-3">
                        <input
                          type="text"
                          placeholder="Medicine name"
                          value={med.name}
                          onChange={(e) => handleMedicineChange(index, 'name', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Dosage (500mg)"
                          value={med.dosage}
                          onChange={(e) => handleMedicineChange(index, 'dosage', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <select
                          value={med.frequency}
                          onChange={(e) => handleMedicineChange(index, 'frequency', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded"
                        >
                          <option value="Once daily">Once daily</option>
                          <option value="Twice daily">Twice daily</option>
                          <option value="Three times daily">3x daily</option>
                          <option value="Four times daily">4x daily</option>
                          <option value="As needed">As needed</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Duration (5 days)"
                          value={med.duration}
                          onChange={(e) => handleMedicineChange(index, 'duration', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          placeholder="Instructions"
                          value={med.instructions}
                          onChange={(e) => handleMedicineChange(index, 'instructions', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded"
                        />
                      </div>
                      <div className="col-span-1 text-center">
                        {medicines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMedicineRow(index)}
                            className="text-red-500 hover:text-red-600"
                          >
                            <FaTrashAlt />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* General Advice */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">General Advice / Instructions</label>
                <textarea
                  placeholder="Bed rest, drink plenty of water, avoid cold items..."
                  value={advice}
                  onChange={(e) => setAdvice(e.target.value)}
                  rows="2"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Sign and Issue Prescription
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Prescriptions;
