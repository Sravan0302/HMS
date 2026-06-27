import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  FaUserInjured,
  FaUserMd,
  FaCalendarCheck,
  FaDollarSign,
  FaBriefcaseMedical,
  FaUsers,
  FaBell,
  FaHospital,
} from 'react-icons/fa';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6'];

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const response = await API.get('/reports/dashboard');
        if (response.data.success) {
          setStats(response.data.data);
        }
      } catch (error) {
        console.error('Failed to load dashboard statistics:', error.message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/4"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
        </div>
      </div>
    );
  }

  const kpis = stats?.kpis || {
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    totalDepartments: 0,
    totalStaff: 0,
    todaysAppointments: 0,
    pendingAppointments: 0,
    monthlyRevenue: 0,
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Here is what is happening at Metropolitan Hospital today.
          </p>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Patients Card */}
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="glass-card p-5 flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium">Total Patients</span>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{kpis.totalPatients}</p>
          </div>
          <div className="p-3.5 bg-blue-500/10 text-blue-500 rounded-xl">
            <FaUserInjured size={22} />
          </div>
        </motion.div>

        {/* Doctors Card */}
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="glass-card p-5 flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium">Total Doctors</span>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{kpis.totalDoctors}</p>
          </div>
          <div className="p-3.5 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <FaUserMd size={22} />
          </div>
        </motion.div>

        {/* Appointments Card */}
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="glass-card p-5 flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium">Total Appointments</span>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{kpis.totalAppointments}</p>
            {kpis.pendingAppointments > 0 && (
              <span className="text-[10px] text-amber-500 font-semibold bg-amber-500/10 px-2 py-0.5 rounded-full">
                {kpis.pendingAppointments} Pending
              </span>
            )}
          </div>
          <div className="p-3.5 bg-indigo-500/10 text-indigo-500 rounded-xl">
            <FaCalendarCheck size={22} />
          </div>
        </motion.div>

        {/* Monthly Revenue Card */}
        <motion.div
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="glass-card p-5 flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs text-slate-400 font-medium">Monthly Revenue</span>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">
              ${kpis.monthlyRevenue.toFixed(2)}
            </p>
          </div>
          <div className="p-3.5 bg-amber-500/10 text-amber-500 rounded-xl">
            <FaDollarSign size={22} />
          </div>
        </motion.div>
      </div>

      {/* Main Charts & Widgets Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Revenue Trend */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white mb-4">
              Monthly Revenue Performance
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats?.revenueStats || []}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      border: 'none',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '11px',
                    }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#0ea5e9" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Weekly Appointment Trends */}
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-white mb-4">
                Weekly Booking Trend
              </h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.appointmentTrends || []}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800" />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        border: 'none',
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="appointments" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Department occupancy ratio */}
            <div className="glass-card p-5">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-white mb-4">
                Department Appointments Allocations
              </h3>
              <div className="h-60 flex flex-col justify-center items-center">
                <ResponsiveContainer width="100%" height="80%">
                  <PieChart>
                    <Pie
                      data={stats?.deptStats || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={65}
                      paddingAngle={4}
                      dataKey="count"
                    >
                      {(stats?.deptStats || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                
                {/* Custom Legend */}
                <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center text-[9px] font-semibold text-slate-500 dark:text-slate-400 mt-2">
                  {(stats?.deptStats || []).slice(0, 4).map((entry, index) => (
                    <div key={entry.name} className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                      <span className="truncate max-w-[80px]">{entry.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Panel: Calendar widget & Recent Activity Feed */}
        <div className="space-y-6">
          {/* Internal Quick Hospital Statistics */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white mb-4">
              Operational Statistics
            </h3>
            <div className="space-y-3.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 flex items-center gap-2"><FaHospital /> Active Departments</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">{kpis.totalDepartments}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 flex items-center gap-2"><FaUsers /> Clinical & Admin Staff</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">{kpis.totalStaff}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 flex items-center gap-2"><FaCalendarCheck /> Bookings Scheduled Today</span>
                <span className="font-bold text-blue-500">{kpis.todaysAppointments}</span>
              </div>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="glass-card p-5">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white mb-4">
              Recent Consultations Activity
            </h3>
            <div className="space-y-4">
              {stats?.recentActivities?.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">No recent activities logged</p>
              ) : (
                stats?.recentActivities?.map((activity) => (
                  <div key={activity._id} className="flex gap-3 text-xs leading-relaxed">
                    <div className="h-7 w-7 rounded-full bg-blue-50 dark:bg-blue-950/20 text-blue-500 border border-blue-100 dark:border-blue-900 flex items-center justify-center shrink-0">
                      <FaBriefcaseMedical size={12} />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <p className="text-slate-700 dark:text-slate-300 font-medium">
                        Patient <span className="font-bold">{activity.patient?.name}</span> scheduled with Dr. {activity.doctor?.name}
                      </p>
                      <span className="text-[10px] text-slate-400">
                        {new Date(activity.createdAt).toLocaleDateString()} at {activity.timeSlot}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
