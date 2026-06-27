import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import {
  FaCalendarCheck,
  FaCalendarPlus,
  FaCalendarTimes,
  FaEye,
  FaPlus,
  FaUserInjured,
  FaUserMd,
} from 'react-icons/fa';

const Appointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [showBookModal, setShowBookModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);

  // Filters state
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Booking form state
  const [bookingForm, setBookingForm] = useState({
    patient: '',
    department: '',
    doctor: '',
    date: '',
    timeSlot: '09:00 AM',
    notes: '',
  });

  // Reschedule form state
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [rescheduleData, setRescheduleData] = useState({
    date: '',
    timeSlot: '09:00 AM',
  });

  // Filtered doctors list for form
  const [formDoctors, setFormDoctors] = useState([]);

  useEffect(() => {
    loadAppointments();
    loadDepartments();
    if (user?.role !== 'Patient') {
      loadPatients();
    }
  }, [filterStatus, filterDate]);

  // Sync doctors when department is chosen in form
  useEffect(() => {
    if (bookingForm.department) {
      loadDoctorsByDept(bookingForm.department);
    } else {
      setFormDoctors([]);
    }
  }, [bookingForm.department]);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const response = await API.get('/appointments', {
        params: { status: filterStatus, date: filterDate },
      });
      if (response.data.success) {
        setAppointments(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load appointments:', error.message);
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
      console.error('Failed to load patients:', error.message);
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

  const loadDoctorsByDept = async (deptId) => {
    try {
      const response = await API.get('/doctors', { params: { department: deptId } });
      if (response.data.success) {
        setFormDoctors(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch department doctors:', error.message);
    }
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...bookingForm };
      if (user.role === 'Patient') {
        delete payload.patient; // Backend maps user automatically
      }

      const response = await API.post('/appointments', payload);
      if (response.data.success) {
        toast.success(`Appointment booked! Queue Number: ${response.data.data.queueNumber}`);
        setShowBookModal(false);
        setBookingForm({
          patient: '',
          department: '',
          doctor: '',
          date: '',
          timeSlot: '09:00 AM',
          notes: '',
        });
        loadAppointments();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to book appointment.');
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await API.put(`/appointments/${selectedAppt._id}/reschedule`, rescheduleData);
      if (response.data.success) {
        toast.success(`Appointment rescheduled! New Queue: ${response.data.data.queueNumber}`);
        setShowRescheduleModal(false);
        loadAppointments();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Rescheduling failed.');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const response = await API.put(`/appointments/${id}/status`, { status });
      if (response.data.success) {
        toast.success(`Appointment marked as ${status}`);
        loadAppointments();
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
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Appointments</h1>
          <p className="text-slate-400 text-xs mt-0.5">Manage scheduling lists, queues, and status checkups.</p>
        </div>
        <button
          onClick={() => setShowBookModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
        >
          <FaCalendarPlus /> Book Appointment
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 dark:text-white focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent dark:text-white focus:outline-none"
          />
        </div>
        {filterDate && (
          <button
            onClick={() => setFilterDate('')}
            className="text-xs text-red-500 font-semibold hover:underline"
          >
            Clear Date Filter
          </button>
        )}
      </div>

      {/* Appointments List */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading schedules...</div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No appointments scheduled.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-850 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Queue #</th>
                  <th className="p-4">Patient</th>
                  <th className="p-4">Doctor</th>
                  <th className="p-4">Date / Slot</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {appointments.map((appt) => (
                  <tr key={appt._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="p-4 font-bold text-blue-500">{appt.queueNumber}</td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{appt.patient?.name}</div>
                      <span className="text-[10px] text-slate-400">{appt.patient?.patientId}</span>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-700 dark:text-slate-300">Dr. {appt.doctor?.name}</div>
                      <span className="text-[10px] text-blue-500 font-medium">{appt.doctor?.specialization}</span>
                    </td>
                    <td className="p-4 text-slate-500">
                      <p>{new Date(appt.date).toLocaleDateString()}</p>
                      <p className="text-[10px] font-semibold text-slate-400">{appt.timeSlot}</p>
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border
                        ${appt.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : ''}
                        ${appt.status === 'Confirmed' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : ''}
                        ${appt.status === 'Pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse' : ''}
                        ${appt.status === 'Cancelled' ? 'bg-red-500/10 text-red-500 border-red-500/20' : ''}
                      `}>
                        {appt.status}
                      </span>
                    </td>
                    <td className="p-4 flex items-center justify-center gap-1.5">
                      {/* Doctor / staff can verify and toggle status */}
                      {['Super Admin', 'Admin', 'Receptionist', 'Doctor', 'Nurse'].includes(user?.role) && appt.status !== 'Cancelled' && (
                        <>
                          {appt.status === 'Pending' && (
                            <button
                              onClick={() => handleStatusChange(appt._id, 'Confirmed')}
                              className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-semibold"
                            >
                              Confirm
                            </button>
                          )}
                          {appt.status === 'Confirmed' && user.role === 'Doctor' && (
                            <button
                              onClick={() => handleStatusChange(appt._id, 'Completed')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-semibold"
                            >
                              Complete
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedAppt(appt);
                              setRescheduleData({ date: appt.date.split('T')[0], timeSlot: appt.timeSlot });
                              setShowRescheduleModal(true);
                            }}
                            className="px-2 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 hover:text-white text-slate-700 dark:text-slate-300 rounded text-[10px] font-semibold"
                          >
                            Reschedule
                          </button>
                          {appt.status !== 'Completed' && (
                            <button
                              onClick={() => handleStatusChange(appt._id, 'Cancelled')}
                              className="p-1.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 hover:bg-red-100 rounded-lg"
                              title="Cancel"
                            >
                              <FaCalendarTimes size={11} />
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Book Appointment Modal */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Schedule Appointment</h3>
              <button
                onClick={() => setShowBookModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleBookSubmit} className="space-y-4 py-4 text-xs">
              {/* Select Patient (if not Patient role) */}
              {user.role !== 'Patient' && (
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Patient</label>
                  <select
                    value={bookingForm.patient}
                    onChange={(e) => setBookingForm({ ...bookingForm, patient: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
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
              )}

              {/* Select Department */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Department</label>
                <select
                  value={bookingForm.department}
                  onChange={(e) => setBookingForm({ ...bookingForm, department: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                  required
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Doctor */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Doctor</label>
                <select
                  value={bookingForm.doctor}
                  onChange={(e) => setBookingForm({ ...bookingForm, doctor: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                  disabled={!bookingForm.department}
                  required
                >
                  <option value="">Select Doctor</option>
                  {formDoctors.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name} ({doc.specialization})
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Date & Time Slot */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Date</label>
                  <input
                    type="date"
                    value={bookingForm.date}
                    onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Time Slot</label>
                  <select
                    value={bookingForm.timeSlot}
                    onChange={(e) => setBookingForm({ ...bookingForm, timeSlot: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                    required
                  >
                    {['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'].map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Symptoms / Notes</label>
                <textarea
                  placeholder="Primary reason for booking..."
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  rows="3"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Book Appointment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-sm flex flex-col p-6 animate-fadeIn">
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Reschedule Appointment</h3>
              <button
                onClick={() => setShowRescheduleModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleRescheduleSubmit} className="space-y-4 py-4 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-150 dark:border-slate-800 rounded-lg">
                <p>Patient: <strong>{selectedAppt.patient?.name}</strong></p>
                <p className="mt-1">Doctor: <strong>Dr. {selectedAppt.doctor?.name}</strong></p>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">New Date</label>
                <input
                  type="date"
                  value={rescheduleData.date}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">New Slot</label>
                <select
                  value={rescheduleData.timeSlot}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, timeSlot: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                  required
                >
                  {['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'].map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Apply New Schedule
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Appointments;
