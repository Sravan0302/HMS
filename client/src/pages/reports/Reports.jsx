import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaChartLine, FaFileExcel, FaFileCsv } from 'react-icons/fa';

const Reports = () => {
  const { user } = useAuth();
  const [format, setFormat] = useState('xlsx');

  const triggerExport = (moduleName) => {
    try {
      const serverUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const token = localStorage.getItem('token');
      
      // Since downloading binary requires auth, we can append token as query param or build an iframe, 
      // or open window if we pass the token. Wait! Standard browser downloading doesn't let us set headers on window.open.
      // So we can write a fetch utility that grabs it, creates a Blob, and downloads it! This is exactly what we did for prescriptions and invoices! It is extremely clean and works perfectly because it attaches the JWT header correctly!
      downloadFileWithAuth(`${serverUrl}/reports/${moduleName}/export?format=${format}`, `${moduleName}_report`);
    } catch (err) {
      toast.error('Failed to trigger report compilation.');
    }
  };

  const downloadFileWithAuth = async (url, filenameSuffix) => {
    toast.info('Compiling report data...');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Unauthorized or server error');
      }

      const blob = await response.blob();
      const fileURL = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = fileURL;
      
      const fileExtension = format === 'csv' ? 'csv' : 'xlsx';
      link.setAttribute('download', `${filenameSuffix}_${Date.now()}.${fileExtension}`);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Report compiled and downloaded!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to compile report. Verify administrative permissions.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Reports & Ledger Exporter</h1>
        <p className="text-slate-400 text-xs mt-0.5">Export active hospital database ledgers as Excel spreadsheets or CSV arrays.</p>
      </div>

      {/* Format Selector */}
      <div className="glass-card p-5 max-w-md space-y-4">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-350">Configure Export Target Format</h3>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="radio"
              name="format"
              value="xlsx"
              checked={format === 'xlsx'}
              onChange={() => setFormat('xlsx')}
              className="accent-blue-500"
            />
            <span className="flex items-center gap-1"><FaFileExcel className="text-emerald-500" /> Excel Spreadsheet (.xlsx)</span>
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="radio"
              name="format"
              value="csv"
              checked={format === 'csv'}
              onChange={() => setFormat('csv')}
              className="accent-blue-500"
            />
            <span className="flex items-center gap-1"><FaFileCsv className="text-blue-500" /> Comma-Separated Values (.csv)</span>
          </label>
        </div>
      </div>

      {/* Available Exporters */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Patients Report */}
        {['Super Admin', 'Admin'].includes(user.role) && (
          <div className="glass-card p-5 flex flex-col justify-between items-start space-y-4">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Patients Demographics Report</h3>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Contains complete records of registered patients, blood groups, insurance coverage, and contacts.
              </p>
            </div>
            <button
              onClick={() => triggerExport('patients')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs flex items-center gap-2 hover:shadow-md"
            >
              <FaChartLine size={12} /> Compile & Download
            </button>
          </div>
        )}

        {/* Doctors Report */}
        {['Super Admin', 'Admin'].includes(user.role) && (
          <div className="glass-card p-5 flex flex-col justify-between items-start space-y-4">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Doctor Specializations Roster</h3>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Contains active specialist roster lists, consultation charges, schedules, and active availability.
              </p>
            </div>
            <button
              onClick={() => triggerExport('doctors')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs flex items-center gap-2 hover:shadow-md"
            >
              <FaChartLine size={12} /> Compile & Download
            </button>
          </div>
        )}

        {/* Revenue Report */}
        {['Super Admin', 'Admin', 'Accountant'].includes(user.role) && (
          <div className="glass-card p-5 flex flex-col justify-between items-start space-y-4">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Financial Revenues & Invoice Report</h3>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Contains patient billing accounts ledgers, tax aggregates, discounts applied, and paid/unpaid statuses.
              </p>
            </div>
            <button
              onClick={() => triggerExport('revenue')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs flex items-center gap-2 hover:shadow-md"
            >
              <FaChartLine size={12} /> Compile & Download
            </button>
          </div>
        )}

        {/* Pharmacy Report */}
        {['Super Admin', 'Admin', 'Pharmacist'].includes(user.role) && (
          <div className="glass-card p-5 flex flex-col justify-between items-start space-y-4">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm">Medicine Stock & Inventory Ledger</h3>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Contains active pharmaceutical stocks, batch numbers, manufacture buying costs, and expiry dates.
              </p>
            </div>
            <button
              onClick={() => triggerExport('medicines')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs flex items-center gap-2 hover:shadow-md"
            >
              <FaChartLine size={12} /> Compile & Download
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
