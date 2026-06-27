import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaMicroscope, FaPlus, FaUserCircle, FaFileUpload, FaDownload } from 'react-icons/fa';

const Laboratory = () => {
  const { user } = useAuth();
  const [tests, setTests] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [showAddModal, setShowAddModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(null);

  // Form States
  const [newTest, setNewTest] = useState({ patient: '', testName: '' });
  const [uploadFile, setUploadFile] = useState(null);
  const [resultNotes, setResultNotes] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadLabTests();
    if (['Super Admin', 'Admin', 'Doctor'].includes(user.role)) {
      loadPatients();
    }
  }, []);

  const loadLabTests = async () => {
    setLoading(true);
    try {
      const response = await API.get('/lab');
      if (response.data.success) {
        setTests(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load lab tests:', error.message);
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

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await API.post('/lab', newTest);
      if (response.data.success) {
        toast.success('Laboratory test order placed!');
        setShowAddModal(false);
        setNewTest({ patient: '', testName: '' });
        loadLabTests();
      }
    } catch (error) {
      toast.error('Failed to place lab order.');
    }
  };

  const handleReportUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) return toast.error('Please choose a report file.');

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('resultNotes', resultNotes || 'Report completed.');

    setUploading(true);
    try {
      const response = await API.post(`/lab/${showUploadModal._id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (response.data.success) {
        toast.success('Lab report uploaded successfully!');
        setShowUploadModal(null);
        setUploadFile(null);
        setResultNotes('');
        loadLabTests();
      }
    } catch (error) {
      toast.error('Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleClaimTest = async (id) => {
    try {
      const response = await API.put(`/lab/${id}`, { technician: user._id, status: 'Processing' });
      if (response.data.success) {
        toast.success('Test claimed successfully. Status: Processing.');
        loadLabTests();
      }
    } catch (error) {
      toast.error('Claim failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Laboratory Department</h1>
          <p className="text-slate-400 text-xs mt-0.5">Order diagnostic tests, monitor statuses, and compile reports.</p>
        </div>
        {['Super Admin', 'Admin', 'Doctor'].includes(user.role) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Order Lab Test
          </button>
        )}
      </div>

      {/* Lab Tests Table */}
      <div className="glass-card overflow-hidden text-xs">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading lab orders...</div>
        ) : tests.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No laboratory tests currently pending or completed.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-850 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Date Ordered</th>
                  <th className="p-4">Test Name</th>
                  <th className="p-4">Patient</th>
                  <th className="p-4">Technician</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {tests.map((test) => (
                  <tr key={test._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="p-4 text-slate-500">{new Date(test.date).toLocaleDateString()}</td>
                    <td className="p-4 font-semibold text-slate-800 dark:text-slate-200">{test.testName}</td>
                    <td className="p-4">
                      <div className="font-semibold">{test.patient?.name}</div>
                      <span className="text-[10px] text-slate-400">{test.patient?.patientId}</span>
                    </td>
                    <td className="p-4">
                      {test.technician ? (
                        <p className="flex items-center gap-1"><FaUserCircle /> {test.technician.name}</p>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border
                        ${test.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : ''}
                        ${test.status === 'Processing' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : ''}
                        ${test.status === 'Pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : ''}
                      `}>
                        {test.status}
                      </span>
                    </td>
                    <td className="p-4 text-center flex items-center justify-center gap-2">
                      {/* Claim test */}
                      {user.role === 'Laboratory Staff' && test.status === 'Pending' && (
                        <button
                          onClick={() => handleClaimTest(test._id)}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-semibold"
                        >
                          Claim
                        </button>
                      )}

                      {/* Upload result */}
                      {user.role === 'Laboratory Staff' && test.status === 'Processing' && (
                        <button
                          onClick={() => setShowUploadModal(test)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-semibold flex items-center gap-1"
                        >
                          <FaFileUpload /> Upload Report
                        </button>
                      )}

                      {/* Download report */}
                      {test.status === 'Completed' && test.reportFile && (
                        <a
                          href={test.reportFile.startsWith('/') ? `http://localhost:5000${test.reportFile}` : test.reportFile}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-lg flex items-center gap-1 text-[10px] font-semibold"
                        >
                          <FaDownload /> Download
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Test Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-sm flex flex-col p-6 animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Order Lab Diagnostic</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 py-4 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Patient</label>
                <select
                  value={newTest.patient}
                  onChange={(e) => setNewTest({ ...newTest, patient: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:ring-1"
                  required
                >
                  <option value="">Choose Patient</option>
                  {patients.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.patientId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Test Name</label>
                <input
                  type="text"
                  placeholder="CBC / Thyroid Profile / MRI Spine"
                  value={newTest.testName}
                  onChange={(e) => setNewTest({ ...newTest, testName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Place Lab Order
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Upload Lab Report Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-sm flex flex-col p-6 animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Upload Lab Results</h3>
              <button
                onClick={() => setShowUploadModal(null)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            <form onSubmit={handleReportUpload} className="space-y-4 py-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-150 rounded-lg">
                <p>Test: <strong>{showUploadModal.testName}</strong></p>
                <p className="mt-1">Patient: <strong>{showUploadModal.patient?.name}</strong></p>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Result Summary Notes</label>
                <textarea
                  placeholder="Type lab findings summary here..."
                  value={resultNotes}
                  onChange={(e) => setResultNotes(e.target.value)}
                  rows="3"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">PDF Report Document</label>
                <input
                  type="file"
                  onChange={(e) => setUploadFile(e.target.files[0])}
                  className="w-full"
                  accept="application/pdf"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                {uploading ? 'Processing & Notifying...' : 'Submit Report'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Laboratory;
