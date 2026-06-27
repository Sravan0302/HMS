import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaFileInvoiceDollar, FaPlus, FaTrashAlt, FaDownload, FaCoins, FaCreditCard } from 'react-icons/fa';

const Billing = () => {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Controls
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(null);

  // Bill compiler state
  const [selectedPatient, setSelectedPatient] = useState('');
  const [discount, setDiscount] = useState('0');
  const [paymentStatus, setPaymentStatus] = useState('Unpaid');
  const [paymentMethod, setPaymentMethod] = useState('None');
  const [billingItems, setBillingItems] = useState([
    { description: 'Consultation Fee', amount: '' },
  ]);

  // Payment capture state
  const [payMethod, setPayMethod] = useState('Cash');

  useEffect(() => {
    loadInvoices();
    if (['Super Admin', 'Admin', 'Accountant'].includes(user.role)) {
      loadPatients();
    }
  }, []);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const response = await API.get('/billing');
      if (response.data.success) {
        setInvoices(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load invoices:', error.message);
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

  const handleAddItemRow = () => {
    setBillingItems([...billingItems, { description: '', amount: '' }]);
  };

  const handleRemoveItemRow = (index) => {
    const list = [...billingItems];
    list.splice(index, 1);
    setBillingItems(list);
  };

  const handleItemChange = (index, field, value) => {
    const list = [...billingItems];
    list[index][field] = value;
    setBillingItems(list);
  };

  const handleCompileSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatient || billingItems.some(i => !i.description || !i.amount)) {
      return toast.error('Please input patient and billing items.');
    }

    try {
      const payload = {
        patient: selectedPatient,
        billingItems: billingItems.map(i => ({ description: i.description, amount: parseFloat(i.amount) })),
        discount: parseFloat(discount),
        paymentStatus,
        paymentMethod: paymentStatus === 'Paid' ? paymentMethod : 'None',
      };

      const response = await API.post('/billing', payload);
      if (response.data.success) {
        toast.success(`Invoice ${response.data.data.invoiceNumber} issued successfully!`);
        setShowAddModal(false);
        setSelectedPatient('');
        setDiscount('0');
        setPaymentStatus('Unpaid');
        setPaymentMethod('None');
        setBillingItems([{ description: 'Consultation Fee', amount: '' }]);
        loadInvoices();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invoice compile failed.');
    }
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    try {
      const response = await API.put(`/billing/${showPayModal._id}/pay`, {
        paymentStatus: 'Paid',
        paymentMethod: payMethod,
      });
      if (response.data.success) {
        toast.success('Payment captured! Invoice status updated to Paid.');
        setShowPayModal(null);
        setPayMethod('Cash');
        loadInvoices();
      }
    } catch (error) {
      toast.error('Payment collection failed.');
    }
  };

  const handleDownloadPDF = async (invoiceId, invoiceNumber) => {
    try {
      toast.info('Compiling billing document...');
      const response = await API.get(`/billing/${invoiceId}/print`, {
        responseType: 'blob',
      });
      const file = new Blob([response.data], { type: 'application/pdf' });
      const fileURL = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = fileURL;
      link.setAttribute('download', `invoice_${invoiceNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      toast.error('Failed to compile invoice PDF.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Billing & Invoices</h1>
          <p className="text-slate-400 text-xs mt-0.5">Track patient accounts, collect outstanding fees, and print invoices.</p>
        </div>
        {['Super Admin', 'Admin', 'Accountant'].includes(user.role) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Compile Invoice
          </button>
        )}
      </div>

      {/* Invoices List */}
      <div className="glass-card overflow-hidden text-xs">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading ledger accounts...</div>
        ) : invoices.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No invoices logged.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-850 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Invoice No</th>
                  <th className="p-4">Patient</th>
                  <th className="p-4">Charges Breakdown</th>
                  <th className="p-4">Grand Total ($)</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                    <td className="p-4 font-semibold text-slate-800 dark:text-slate-200">{inv.invoiceNumber}</td>
                    <td className="p-4">
                      <div className="font-semibold">{inv.patient?.name}</div>
                      <span className="text-[10px] text-slate-400">{inv.patient?.patientId}</span>
                    </td>
                    <td className="p-4 text-slate-500 max-w-[200px] truncate">
                      {inv.billingItems?.map(i => i.description).join(', ')}
                    </td>
                    <td className="p-4 font-bold text-slate-800 dark:text-slate-200">
                      ${inv.total.toFixed(2)}
                    </td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border
                        ${inv.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : ''}
                        ${inv.paymentStatus === 'Unpaid' ? 'bg-red-500/10 text-red-500 border-red-500/20' : ''}
                        ${inv.paymentStatus === 'Partially Paid' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : ''}
                      `}>
                        {inv.paymentStatus}
                      </span>
                    </td>
                    <td className="p-4 text-center flex items-center justify-center gap-1.5">
                      {/* Capture payment */}
                      {['Super Admin', 'Admin', 'Accountant'].includes(user.role) && inv.paymentStatus !== 'Paid' && (
                        <button
                          onClick={() => setShowPayModal(inv)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-semibold flex items-center gap-1"
                        >
                          <FaCoins size={10} /> Pay
                        </button>
                      )}

                      {/* Download receipt */}
                      <button
                        onClick={() => handleDownloadPDF(inv._id, inv.invoiceNumber)}
                        className="p-1.5 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 rounded-lg"
                        title="Download PDF Invoice"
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

      {/* Compile Invoice Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto flex flex-col p-6 animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <FaFileInvoiceDollar /> Compile Patient Invoice
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            <form onSubmit={handleCompileSubmit} className="space-y-4 py-4 text-xs">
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

                {/* Discount */}
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Discount Amount ($)</label>
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
              </div>

              {/* Dynamic Items Row */}
              <div>
                <div className="flex justify-between items-center mb-2 border-b border-slate-100 dark:border-slate-800 pb-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Billing Charges Items</span>
                  <button
                    type="button"
                    onClick={handleAddItemRow}
                    className="text-blue-500 hover:text-blue-600 font-semibold flex items-center gap-1"
                  >
                    <FaPlus size={10} /> Add Line Item
                  </button>
                </div>

                <div className="space-y-3.5 max-h-48 overflow-y-auto pr-1">
                  {billingItems.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-8">
                        <input
                          type="text"
                          placeholder="e.g., Room Rent (General Ward) / Surgery charges"
                          value={item.description}
                          onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded"
                          required
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          placeholder="Fee ($)"
                          value={item.amount}
                          onChange={(e) => handleItemChange(index, 'amount', e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded"
                          required
                        />
                      </div>
                      <div className="col-span-1 text-center">
                        {billingItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItemRow(index)}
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

              {/* Status & Method */}
              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Initial Status</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                  >
                    <option value="Unpaid">Unpaid</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
                {paymentStatus === 'Paid' && (
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="UPI">UPI</option>
                      <option value="Net Banking">Net Banking</option>
                    </select>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Compile and Issue Bill (18% GST automatic)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Collect Payment Modal */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-sm flex flex-col p-6 animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <FaCreditCard /> Collect Bill Payment
              </h3>
              <button
                onClick={() => setShowPayModal(null)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            <form onSubmit={handleProcessPayment} className="space-y-4 py-4 text-xs">
              <div className="p-3.5 bg-slate-50 dark:bg-slate-950/20 border border-slate-150 rounded-lg">
                <p>Invoice No: <strong>{showPayModal.invoiceNumber}</strong></p>
                <p className="mt-1">Patient: <strong>{showPayModal.patient?.name}</strong></p>
                <p className="mt-1.5 text-sm text-blue-500">Amount Due: <strong>${showPayModal.total?.toFixed(2)}</strong></p>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Select Payment Method</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 dark:text-white rounded-lg"
                >
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Net Banking">Net Banking</option>
                  <option value="Insurance">Insurance Claim</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Capture Payment & Log Receipt
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Billing;
