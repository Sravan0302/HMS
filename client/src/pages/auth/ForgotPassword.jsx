import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../../services/api';
import { toast } from 'react-toastify';
import { FaPaperPlane } from 'react-icons/fa';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
      const response = await API.post('/auth/forgotpassword', { email });
      if (response.data.success) {
        setSent(true);
        toast.success('Password reset email dispatched successfully!');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to dispatch recovery email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Recover Password</h2>
        <p className="text-slate-400 text-xs mt-1">Dispatches temporary authorization links</p>
      </div>

      {!sent ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1.5">
              Account Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@hospital.com"
              className="w-full px-3 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            ) : (
              <>
                <FaPaperPlane size={11} /> Request Reset Token
              </>
            )}
          </button>
        </form>
      ) : (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/30 rounded-xl text-center space-y-2">
          <p className="text-xs text-emerald-800 dark:text-emerald-400 font-semibold">Recovery link dispatched!</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Please check your inbox. If the email account exists in our records, a secure login link was sent.
          </p>
        </div>
      )}

      <div className="text-center text-xs">
        <Link to="/login" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
          Return to Sign In
        </Link>
      </div>
    </div>
  );
};

export default ForgotPassword;
