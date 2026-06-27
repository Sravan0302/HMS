import React, { useEffect, useState } from 'react';
import API from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { toast } from 'react-toastify';
import { FaPills, FaPlus, FaSearch, FaExclamationTriangle, FaCalendarTimes } from 'react-icons/fa';

const Inventory = () => {
  const { user } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState('');
  const [filterAlert, setFilterAlert] = useState('');
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [showAddModal, setShowAddModal] = useState(false);
  const [newMed, setNewMed] = useState({
    name: '',
    manufacturer: '',
    batchNumber: '',
    stockQuantity: '',
    purchasePrice: '',
    sellingPrice: '',
    expiryDate: '',
    minStockThreshold: '10',
  });

  useEffect(() => {
    loadInventory();
  }, [search, filterAlert]);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const response = await API.get('/medicines', {
        params: { search, alert: filterAlert },
      });
      if (response.data.success) {
        setMedicines(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load pharmacy inventory:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newMed,
        stockQuantity: parseInt(newMed.stockQuantity, 10),
        purchasePrice: parseFloat(newMed.purchasePrice),
        sellingPrice: parseFloat(newMed.sellingPrice),
        minStockThreshold: parseInt(newMed.minStockThreshold, 10),
      };

      const response = await API.post('/medicines', payload);
      if (response.data.success) {
        toast.success('Medicine added to inventory successfully!');
        setShowAddModal(false);
        setNewMed({
          name: '',
          manufacturer: '',
          batchNumber: '',
          stockQuantity: '',
          purchasePrice: '',
          sellingPrice: '',
          expiryDate: '',
          minStockThreshold: '10',
        });
        loadInventory();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add medicine.');
    }
  };

  const handleRestock = async (id, currentQty) => {
    const qtyStr = window.prompt('Enter restock quantity:', '50');
    if (!qtyStr) return;
    const qtyToAdd = parseInt(qtyStr, 10);
    if (isNaN(qtyToAdd) || qtyToAdd <= 0) return toast.error('Please enter a valid positive number.');

    try {
      const response = await API.put(`/medicines/${id}`, { stockQuantity: currentQty + qtyToAdd });
      if (response.data.success) {
        toast.success('Inventory restocked successfully!');
        loadInventory();
      }
    } catch (error) {
      toast.error('Failed to restock inventory.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">Pharmacy Stock Inventory</h1>
          <p className="text-slate-400 text-xs mt-0.5">Monitor pharmaceutical catalogs, expiry logs, and alerts.</p>
        </div>
        {['Super Admin', 'Admin', 'Pharmacist'].includes(user.role) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-md transition-all shrink-0"
          >
            <FaPlus /> Add Medicine
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <FaSearch size={12} />
          </div>
          <input
            type="text"
            placeholder="Search by name, manufacturer, batch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg bg-transparent dark:text-white focus:outline-none"
          />
        </div>
        <select
          value={filterAlert}
          onChange={(e) => setFilterAlert(e.target.value)}
          className="w-full md:w-56 px-3 py-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 dark:text-white focus:outline-none"
        >
          <option value="">All Inventory Items</option>
          <option value="low">Low Stock Alerts</option>
          <option value="expiring">Expiring in 30 Days</option>
          <option value="expired">Expired Batches</option>
        </select>
      </div>

      {/* Stock Cards / Listings */}
      <div className="glass-card overflow-hidden text-xs">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading catalog...</div>
        ) : medicines.length === 0 ? (
          <div className="p-8 text-center text-slate-400">No drugs matching filter criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200/50 dark:border-slate-850 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Drug Details</th>
                  <th className="p-4">Batch / Manufacturer</th>
                  <th className="p-4">Prices ($)</th>
                  <th className="p-4 text-center">Stock Count</th>
                  <th className="p-4">Expiry Date</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {medicines.map((m) => {
                  const isLow = m.stockQuantity <= m.minStockThreshold;
                  const isExpired = new Date(m.expiryDate) < new Date();
                  return (
                    <tr key={m._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                      <td className="p-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                          <FaPills size={16} />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">{m.name}</div>
                          {isLow && (
                            <span className="text-[9px] text-red-500 font-bold flex items-center gap-0.5 mt-0.5"><FaExclamationTriangle /> Low Stock</span>
                          )}
                          {isExpired && (
                            <span className="text-[9px] text-red-500 font-bold flex items-center gap-0.5 mt-0.5"><FaCalendarTimes /> Expired</span>
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold">{m.batchNumber}</div>
                        <span className="text-slate-400 text-[10px]">{m.manufacturer}</span>
                      </td>
                      <td className="p-4">
                        <p>Buy: <span className="font-bold text-slate-700 dark:text-slate-300">${m.purchasePrice}</span></p>
                        <p className="mt-0.5">Sell: <span className="font-bold text-blue-500">${m.sellingPrice}</span></p>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold
                          ${isLow ? 'bg-red-500/10 text-red-500' : 'bg-slate-100 dark:bg-slate-850 text-slate-700 dark:text-slate-300'}
                        `}>
                          {m.stockQuantity}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={isExpired ? 'text-red-500 font-semibold' : 'text-slate-500'}>
                          {new Date(m.expiryDate).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        {['Super Admin', 'Admin', 'Pharmacist'].includes(user.role) && (
                          <button
                            onClick={() => handleRestock(m._id, m.stockQuantity)}
                            className="px-2 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-slate-700 hover:text-white rounded text-[10px] font-semibold"
                          >
                            Restock
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Medicine Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-full max-w-md flex flex-col p-6 animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Add Medicine Item</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                <FaPlus className="rotate-45" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 py-4 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Drug Name</label>
                <input
                  type="text"
                  placeholder="Amoxicillin 250mg"
                  value={newMed.name}
                  onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg focus:ring-1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Manufacturer</label>
                  <input
                    type="text"
                    placeholder="Pfizer Inc"
                    value={newMed.manufacturer}
                    onChange={(e) => setNewMed({ ...newMed, manufacturer: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Batch Number</label>
                  <input
                    type="text"
                    placeholder="AMOX-290"
                    value={newMed.batchNumber}
                    onChange={(e) => setNewMed({ ...newMed, batchNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Quantity</label>
                  <input
                    type="number"
                    placeholder="100"
                    value={newMed.stockQuantity}
                    onChange={(e) => setNewMed({ ...newMed, stockQuantity: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Buy Price ($)</label>
                  <input
                    type="text"
                    placeholder="1.20"
                    value={newMed.purchasePrice}
                    onChange={(e) => setNewMed({ ...newMed, purchasePrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Sell Price ($)</label>
                  <input
                    type="text"
                    placeholder="2.50"
                    value={newMed.sellingPrice}
                    onChange={(e) => setNewMed({ ...newMed, sellingPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={newMed.expiryDate}
                    onChange={(e) => setNewMed({ ...newMed, expiryDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Min Threshold</label>
                  <input
                    type="number"
                    value={newMed.minStockThreshold}
                    onChange={(e) => setNewMed({ ...newMed, minStockThreshold: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 bg-transparent dark:text-white rounded-lg"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shadow-md transition-all mt-2"
              >
                Insert Medicine Record
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
