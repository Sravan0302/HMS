import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import API from '../../services/api';
import { toast } from 'react-toastify';
import { FaUserCircle, FaSave, FaKey } from 'react-icons/fa';

const Profile = () => {
  const { user, profile, updateProfileState } = useAuth();
  
  // Demographics state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [age, setAge] = useState(profile?.age || '');
  const [gender, setGender] = useState(profile?.gender || 'Male');
  const [bloodGroup, setBloodGroup] = useState(profile?.bloodGroup || 'O+');
  const [address, setAddress] = useState(profile?.address || '');
  const [loading, setLoading] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await API.put('/auth/profile', {
        name,
        phone,
        age: parseInt(age, 10) || 0,
        gender,
        bloodGroup,
        address,
      });

      if (response.data.success) {
        toast.success('Profile settings updated successfully!');
        updateProfileState(response.data.user, response.data.profile);
      }
    } catch (error) {
      toast.error('Failed to update profile settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (newPassword.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }

    setPwdLoading(true);
    try {
      const response = await API.put('/auth/changepassword', {
        currentPassword,
        newPassword,
      });

      if (response.data.success) {
        toast.success('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password.');
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Profile Settings</h1>
        <p className="text-slate-400 text-xs mt-0.5">Manage your contact credentials and credentials.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Bio card */}
        <div className="glass-card p-5 flex flex-col items-center text-center space-y-4 h-fit">
          <div className="w-20 h-20 rounded-full bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20">
            <FaUserCircle size={56} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 dark:text-white text-base">{user?.name}</h3>
            <p className="text-slate-400 text-xs mt-0.5">{user?.email}</p>
            <span className="inline-block mt-2 px-2.5 py-0.5 bg-blue-500/15 text-blue-500 text-[9px] font-bold uppercase tracking-wider rounded-full">
              {user?.role}
            </span>
          </div>
          {profile?.patientId && (
            <div className="w-full border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-500 space-y-1">
              <p>Patient ID: <span className="font-semibold text-slate-800 dark:text-slate-200">{profile.patientId}</span></p>
            </div>
          )}
        </div>

        {/* Middle column: Edit settings */}
        <div className="lg:col-span-2 space-y-6">
          {/* General Details Form */}
          {user?.role === 'Patient' && (
            <div className="glass-card p-5 space-y-4">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                <FaSave /> Update Personal Details
              </h3>
              
              <form onSubmit={handleUpdateProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Age</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Blood Group</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                      <option key={bg} value={bg}>{bg}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Home Address</label>
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows="2"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    {loading ? 'Saving Settings...' : 'Save Settings'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Change Password Form */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <FaKey /> Change Password
            </h3>
            
            <form onSubmit={handleChangePassword} className="space-y-4 text-xs max-w-md">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={pwdLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                {pwdLoading ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
