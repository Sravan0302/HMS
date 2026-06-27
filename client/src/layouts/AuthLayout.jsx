import React, { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { FaHeartbeat } from 'react-icons/fa';

const AuthLayout = () => {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // If already logged in, skip auth pages and go straight to dashboard
    if (!loading && isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500/10 via-slate-50 to-emerald-500/10 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 shadow-xl rounded-2xl border border-slate-200/50 dark:border-slate-800/50 overflow-hidden">
        {/* Branding header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-6 text-white text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mb-3 animate-pulse">
            <FaHeartbeat className="text-white text-2xl" />
          </div>
          <h1 className="text-xl font-bold tracking-wide">Metropolitan Hospital</h1>
          <p className="text-blue-100 text-xs mt-1">Enterprise Management Portal</p>
        </div>
        
        {/* Render login/register/forgot screens */}
        <div className="p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
