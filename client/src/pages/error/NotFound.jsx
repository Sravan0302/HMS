import React from 'react';
import { Link } from 'react-router-dom';
import { FaHospitalSymbol } from 'react-icons/fa';

const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-4">
      <div className="p-4 bg-red-500/10 text-red-500 rounded-full border border-red-550/20 mb-4 animate-bounce">
        <FaHospitalSymbol size={48} />
      </div>
      <h1 className="text-3xl font-extrabold text-slate-800 dark:text-white">404 - Page Not Found</h1>
      <p className="text-slate-400 text-xs mt-2 max-w-sm leading-relaxed">
        The hospital directory index could not resolve the requested page. Please verify your URL query path.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md"
      >
        Return to Clinical Dashboard
      </Link>
    </div>
  );
};

export default NotFound;
