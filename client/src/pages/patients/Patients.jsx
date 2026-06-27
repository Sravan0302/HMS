import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import {
  FaSearch,
  FaPlus,
  FaFileMedical,
  FaPhone,
  FaNotesMedical,
  FaTrashAlt,
  FaEye,
  FaFileUpload,
} from 'react-icons/fa';

const Patients = () => {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Modal control states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientAppointments, setPatientAppointments] = useState([]);
  const [patientRecords, setPatientRecords] = useState([]);

  // Create Patient Form state
  const [newPatient, setNewPatient] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    gender: 'Male',
    bloodGroup: 'O+',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyContactRelation: '',
  });

  // File upload state
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadDocName, setUploadDocName] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadPatients();
  }, [search, page]);

  const loadPatients = async () => {
    setLoading(true);
    try {
      const response = await API.get('/patients', {
        params: { search, page, limit: 8 },
      });
      if (response.data.success) {
        setPatients(response.data.data);
        setTotalPages(response.data.pagination.pages);
      }
    } catch (error) {
      console.error('Failed to load patients list:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePatientClick = async (patientId) => {
    try {
      const response = await API.get(`/patients/${patientId}`);
      if (response.data.success) {
        setSelectedPatient(response.data.data);
        setPatientAppointments(response.data.appointments);
        setPatientRecords(response.data.medicalRecords);
        setShowDetailsModal(true);
      }
    } catch (error) {
      toast.error('Failed to fetch patient charts.');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newPatient,
        age: parseInt(newPatient.age, 10),
        emergencyContact: {
          name: newPatient.emergencyContactName,
          phone: newPatient.emergencyContactPhone,
          relation: newPatient.emergencyContactRelation,
        },
      };

      const response = await API.post('/patients', payload);
      if (response.data.success) {
        toast.success('Patient registered successfully!');
        setShowCreateModal(false);
        setNewPatient({
          name: '',
          email: '',
          phone: '',
          age: '',
          gender: 'Male',
          bloodGroup: 'O+',
          address: '',
          emergencyContactName: '',
          emergencyContactPhone: '',
          emergencyContactRelation: '',
        });
        loadPatients();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed.');
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) return toast.error('Please select a file to upload.');

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('docName', uploadDocName || uploadFile.name);
    formData.append('docType', 'document');

    setUploading(true);
    try {
      const response = await API.post(`/patients/${selectedPatient._id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (response.data.success) {
        toast.success('Medical document uploaded successfully!');
        setUploadFile(null);
        setUploadDocName('');
        // Reload details
        handlePatientClick(selectedPatient._id);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePatient = async (id) => {
    if (window.confirm('Are you sure you want to delete this patient profile? This action deletes associated user logins.')) {
      try {
        const response = await API.delete(`/patients/${id}`);
        if (response.data.success) {
          toast.success('Patient profile removed.');
          loadPatients();
        }
      } catch (error) {
        toast.error('Deletion restricted or failed.');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Patient Directory</h1>
          <p className="text-slate-400 text-xs mt-0.5">Browse clinical charts and update documents.</p>
        </div>
        {['Super Admin', 'Admin', 'Receptionist'].includes(user?.role) && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Register Patient
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <FaSearch size={12} />
          </div>
          <input
            type="text"
            placeholder="Search by ID, Name, or Phone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Patients Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading patients catalog...</div>
        ) : patients.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No patient profiles matching search criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-850 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Patient ID</th>
                  <th className="p-4">Name</th>
                  <th className="p-4">Age / Gender</th>
                  <th className="p-4">Blood Group</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {patients.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="p-4 font-semibold text-slate-800 dark:text-slate-200">{p.patientId}</td>
                    <td className="p-4 font-medium text-slate-700 dark:text-slate-300">{p.name}</td>
                    <td className="p-4">
                      {p.age} Yrs / {p.gender}
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-500">
                        {p.bloodGroup}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500">
                      <p className="flex items-center gap-1.5"><FaPhone className="text-[10px]" /> {p.phone}</p>
                    </td>
                    <td className="p-4 text-center flex items-center justify-center gap-2">
                      <button
                        onClick={() => handlePatientClick(p._id)}
                        className="p-1.5 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-lg"
                        title="View Charts"
                      >
                        <FaEye size={12} />
                      </button>
                      {['Super Admin', 'Admin'].includes(user?.role) && (
                        <button
                          onClick={() => handleDeletePatient(p._id)}
                          className="p-1.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-100 rounded-lg"
                          title="Delete Profile"
                        >
                          <FaTrashAlt size={11} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-3 py-1 bg-slate-200 dark:bg-slate-800 rounded text-xs font-semibold disabled:opacity-50"
          >
            Prev
          </button>
          <span className="text-xs text-slate-400">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-3 py-1 bg-slate-200 dark:bg-slate-800 rounded text-xs font-semibold disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {/* 1. Details & Medical Chart Modal */}
      {showDetailsModal && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white">
                  Patient Health Record: {selectedPatient.name}
                </h3>
                <p className="text-[10px] text-slate-400">{selectedPatient.patientId}</p>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            {/* Modal Grid content */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-6 overflow-y-auto">
              {/* Left Column: Demographics */}
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-slate-50 dark:bg-slate-950/30 border border-slate-200/50 dark:border-slate-800/50 rounded-xl space-y-3">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300">Profile Details</h4>
                  <p><span className="text-slate-400">Age:</span> {selectedPatient.age} Yrs</p>
                  <p><span className="text-slate-400">Gender:</span> {selectedPatient.gender}</p>
                  <p><span className="text-slate-400">Blood Group:</span> {selectedPatient.bloodGroup}</p>
                  <p><span className="text-slate-400">Phone:</span> {selectedPatient.phone}</p>
                  <p><span className="text-slate-400">Address:</span> {selectedPatient.address}</p>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-950/30 border border-slate-200/50 dark:border-slate-800/50 rounded-xl space-y-2">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300">Allergies</h4>
                  {selectedPatient.allergies?.length === 0 ? (
                    <p className="text-slate-400 text-[10px]">No allergies declared</p>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {selectedPatient.allergies?.map((al) => (
                        <span key={al} className="px-2 py-0.5 rounded bg-red-500/10 text-red-500 text-[9px] font-semibold">{al}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-950/30 border border-slate-200/50 dark:border-slate-800/50 rounded-xl space-y-2">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300">Insurance Details</h4>
                  {selectedPatient.insuranceDetails?.provider ? (
                    <div className="space-y-1 text-[11px]">
                      <p><span className="text-slate-400">Provider:</span> {selectedPatient.insuranceDetails.provider}</p>
                      <p><span className="text-slate-400">Policy:</span> {selectedPatient.insuranceDetails.policyNumber}</p>
                      <p><span className="text-slate-400">Coverage:</span> ${selectedPatient.insuranceDetails.coverageAmount}</p>
                    </div>
                  ) : (
                    <p className="text-slate-400 text-[10px]">No active insurance profile</p>
                  )}
                </div>
              </div>

              {/* Middle Column: Records & Consultation History */}
              <div className="md:col-span-2 space-y-4">
                {/* Clinical Notes */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950/30 border border-slate-200/50 dark:border-slate-800/50 rounded-xl text-xs">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                    <FaNotesMedical /> Medical Visit Records
                  </h4>
                  <div className="space-y-3.5 max-h-40 overflow-y-auto pr-1">
                    {patientRecords.length === 0 ? (
                      <p className="text-slate-400 text-[10px] text-center py-4">No diagnostic history logged.</p>
                    ) : (
                      patientRecords.map((rec) => (
                        <div key={rec._id} className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-semibold text-blue-500">{rec.recordType}</span>
                            <span className="text-[9px] text-slate-400">{new Date(rec.date).toLocaleDateString()}</span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">{rec.description}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Uploaded Documents List */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950/30 border border-slate-200/50 dark:border-slate-800/50 rounded-xl text-xs">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                    <FaFileMedical /> Lab Reports & Imaging Attachments
                  </h4>
                  <div className="space-y-2.5 max-h-36 overflow-y-auto pr-1 mb-4">
                    {selectedPatient.documents?.length === 0 ? (
                      <p className="text-slate-400 text-[10px] text-center py-4">No documents uploaded.</p>
                    ) : (
                      selectedPatient.documents?.map((doc) => (
                        <div key={doc._id} className="flex justify-between items-center p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                          <span className="truncate max-w-[200px] font-medium text-[11px]">{doc.name}</span>
                          <a
                            href={doc.url.startsWith('/') ? `http://localhost:5000${doc.url}` : doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-semibold"
                          >
                            View
                          </a>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Upload document sub-form */}
                  {['Super Admin', 'Admin', 'Doctor', 'Nurse'].includes(user?.role) && (
                    <form onSubmit={handleFileUpload} className="border-t border-slate-200 dark:border-slate-800 pt-3 flex gap-2">
                      <input
                        type="text"
                        placeholder="Document name (e.g. Blood report)"
                        value={uploadDocName}
                        onChange={(e) => setUploadDocName(e.target.value)}
                        className="flex-1 px-3 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                        required
                      />
                      <input
                        type="file"
                        onChange={(e) => setUploadFile(e.target.files[0])}
                        className="hidden"
                        id="patient-file-picker"
                        required
                      />
                      <label
                        htmlFor="patient-file-picker"
                        className="px-3 py-1.5 bg-slate-200 dark:bg-slate-850 hover:bg-slate-700 hover:text-white rounded text-[11px] font-semibold cursor-pointer border border-slate-700 flex items-center justify-center shrink-0"
                      >
                        {uploadFile ? 'Selected' : 'Pick File'}
                      </label>
                      <button
                        type="submit"
                        disabled={uploading}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[10px] flex items-center gap-1 hover:shadow-md shrink-0"
                      >
                        <FaFileUpload /> {uploading ? 'Uploading' : 'Upload'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Create Patient Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Register Patient</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateSubmit} className="space-y-4 py-4 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="John Doe"
                  value={newPatient.name}
                  onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="john@email.com"
                    value={newPatient.email}
                    onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 789-2281"
                    value={newPatient.phone}
                    onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Age</label>
                  <input
                    type="number"
                    placeholder="42"
                    value={newPatient.age}
                    onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Gender</label>
                  <select
                    value={newPatient.gender}
                    onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Blood Group</label>
                  <select
                    value={newPatient.bloodGroup}
                    onChange={(e) => setNewPatient({ ...newPatient, bloodGroup: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Address</label>
                <textarea
                  placeholder="Street name, City, Zip"
                  value={newPatient.address}
                  onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                  rows="2"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-2">Emergency Contact</span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Contact Name"
                    value={newPatient.emergencyContactName}
                    onChange={(e) => setNewPatient({ ...newPatient, emergencyContactName: e.target.value })}
                    className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Phone"
                    value={newPatient.emergencyContactPhone}
                    onChange={(e) => setNewPatient({ ...newPatient, emergencyContactPhone: e.target.value })}
                    className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Relation (e.g. Spouse)"
                    value={newPatient.emergencyContactRelation}
                    onChange={(e) => setNewPatient({ ...newPatient, emergencyContactRelation: e.target.value })}
                    className="px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Submit Patient File
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Patients;
