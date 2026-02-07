"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Edit2, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { AddTradeModal } from '@/components/dashboard/AddTradeModal';
import { AddTaxModal } from '@/components/dashboard/AddTaxModal';
import ProtectedRoute from '@/components/auth/ProtectedRoute';

export default function ReportsPage() {
  return (
    <ProtectedRoute>
      <ReportsContent />
    </ProtectedRoute>
  );
}

function ReportsContent() {
  const [activeTab, setActiveTab] = useState<'trades' | 'taxes'>('trades');
  const [trades, setTrades] = useState<any[]>([]);
  const [taxes, setTaxes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Filter State for Trades
  const [filters, setFilters] = useState({
    date: '',
    index: '',
    entryPrice: '',
    exitPrice: '',
    quantity: '',
    pnl: ''
  });

  // Filter State for Taxes
  const [taxFilters, setTaxFilters] = useState({
    date: '',
    amount: ''
  });

  // Edit Modal State
  const [isEditTradeOpen, setIsEditTradeOpen] = useState(false);
  const [isEditTaxOpen, setIsEditTaxOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tradesRes, taxesRes] = await Promise.all([
        fetch('/api/trades'),
        fetch('/api/taxes')
      ]);
      const tradesData = await tradesRes.json();
      const taxesData = await taxesRes.json();

      if (tradesData.success) {
        setTrades(tradesData.data.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      }
      if (taxesData.success) {
        setTaxes(taxesData.data.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      }
    } catch (error) {
      console.error("Failed to fetch data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters, taxFilters, activeTab]);

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    if (activeTab === 'trades') setIsEditTradeOpen(true);
    else setIsEditTaxOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry? This action cannot be undone.')) return;

    try {
      const endpoint = activeTab === 'trades' ? `/api/trades/${id}` : `/api/taxes/${id}`;
      const res = await fetch(endpoint, {
        method: 'DELETE',
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);
      
      toast.success(`${activeTab === 'trades' ? 'Trade' : 'Tax entry'} deleted successfully`);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Delete failed');
    }
  };

  const closeModal = () => {
    setIsEditTradeOpen(false);
    setIsEditTaxOpen(false);
    setSelectedItem(null);
  };

  // Filtered Data
  const filteredData = useMemo(() => {
    if (activeTab === 'trades') {
      return trades.filter(trade => {
        const dateMatch = !filters.date || new Date(trade.date).toISOString().split('T')[0].includes(filters.date);
        const indexMatch = !filters.index || trade.index.toLowerCase().includes(filters.index.toLowerCase());
        const entryMatch = !filters.entryPrice || String(trade.entryPrice).includes(filters.entryPrice);
        const exitMatch = !filters.exitPrice || String(trade.exitPrice).includes(filters.exitPrice);
        const qtyMatch = !filters.quantity || String(trade.quantity).includes(filters.quantity);
        const pnl = (trade.exitPrice - trade.entryPrice) * trade.quantity;
        const pnlMatch = !filters.pnl || String(pnl).includes(filters.pnl);
        
        return dateMatch && indexMatch && entryMatch && exitMatch && qtyMatch && pnlMatch;
      });
    } else {
      return taxes.filter(tax => {
        const dateMatch = !taxFilters.date || new Date(tax.date).toISOString().split('T')[0].includes(taxFilters.date);
        const amountMatch = !taxFilters.amount || String(tax.amount).includes(taxFilters.amount);
        
        return dateMatch && amountMatch;
      });
    }
  }, [activeTab, trades, taxes, filters, taxFilters]);

  // Paginated Data
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#1b2559]">Reports Center</h1>
            <p className="text-[#a3aed0] mt-1">Manage your trading history and tax records.</p>
        </div>
        
        {/* Toggle Switch */}
        <div className="bg-[#f4f7fe] p-1 rounded-xl inline-flex">
            <button
                onClick={() => setActiveTab('trades')}
                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
                    activeTab === 'trades' 
                    ? 'bg-white text-[#4318ff] shadow-sm' 
                    : 'text-[#a3aed0] hover:text-[#1b2559]'
                }`}
            >
                Trades
            </button>
            <button
                onClick={() => setActiveTab('taxes')}
                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
                    activeTab === 'taxes' 
                    ? 'bg-white text-[#4318ff] shadow-sm' 
                    : 'text-[#a3aed0] hover:text-[#1b2559]'
                }`}
            >
                Taxes
            </button>
        </div>
      </div>
      
      {/* Main Content Card */}
      <div className="bg-white rounded-3xl shadow-sm overflow-hidden border border-gray-100">
         {/* Table */}
         <div className="overflow-x-auto">
            <table className="w-full">
                <thead className="bg-[#f4f7fe]">
                    {/* Column Headers */}
                    <tr className="text-[#a3aed0] text-xs font-bold uppercase tracking-wider text-left">
                        <th className="px-4 py-3">Date</th>
                        {activeTab === 'trades' && (
                          <>
                            <th className="px-4 py-3">Index</th>
                            <th className="px-4 py-3">Entry Price</th>
                            <th className="px-4 py-3">Exit Price</th>
                            <th className="px-4 py-3">Qty</th>
                            <th className="px-4 py-3 text-right">P&L</th>
                          </>
                        )}
                        {activeTab === 'taxes' && (
                             <th className="px-4 py-3">Amount</th>
                        )}
                        <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                    {/* Filter Row */}
                    <tr className="bg-white border-b border-gray-100">
                        <th className="px-4 py-2">
                            <input 
                                type="text"
                                placeholder="YYYY-MM-DD"
                                value={activeTab === 'trades' ? filters.date : taxFilters.date}
                                onChange={(e) => activeTab === 'trades' 
                                    ? setFilters({...filters, date: e.target.value})
                                    : setTaxFilters({...taxFilters, date: e.target.value})
                                }
                                className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4318ff] text-[#1b2559]"
                            />
                        </th>
                        {activeTab === 'trades' && (
                          <>
                            <th className="px-4 py-2">
                                <select
                                    value={filters.index}
                                    onChange={(e) => setFilters({...filters, index: e.target.value})}
                                    className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4318ff] text-[#1b2559]"
                                >
                                    <option value="">All</option>
                                    <option value="NIFTY">NIFTY</option>
                                    <option value="BANKNIFTY">BANKNIFTY</option>
                                    <option value="SENSEX">SENSEX</option>
                                </select>
                            </th>
                            <th className="px-4 py-2">
                                <input 
                                    type="text"
                                    placeholder="Filter..."
                                    value={filters.entryPrice}
                                    onChange={(e) => setFilters({...filters, entryPrice: e.target.value})}
                                    className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4318ff] text-[#1b2559]"
                                />
                            </th>
                            <th className="px-4 py-2">
                                <input 
                                    type="text"
                                    placeholder="Filter..."
                                    value={filters.exitPrice}
                                    onChange={(e) => setFilters({...filters, exitPrice: e.target.value})}
                                    className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4318ff] text-[#1b2559]"
                                />
                            </th>
                            <th className="px-4 py-2">
                                <input 
                                    type="text"
                                    placeholder="Filter..."
                                    value={filters.quantity}
                                    onChange={(e) => setFilters({...filters, quantity: e.target.value})}
                                    className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4318ff] text-[#1b2559]"
                                />
                            </th>
                            <th className="px-4 py-2">
                                <input 
                                    type="text"
                                    placeholder="Filter..."
                                    value={filters.pnl}
                                    onChange={(e) => setFilters({...filters, pnl: e.target.value})}
                                    className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4318ff] text-[#1b2559]"
                                />
                            </th>
                          </>
                        )}
                        {activeTab === 'taxes' && (
                            <th className="px-4 py-2">
                                <input 
                                    type="text"
                                    placeholder="Filter..."
                                    value={taxFilters.amount}
                                    onChange={(e) => setTaxFilters({...taxFilters, amount: e.target.value})}
                                    className="w-full px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-[#4318ff] text-[#1b2559]"
                                />
                            </th>
                        )}
                        <th className="px-4 py-2"></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {loading ? (
                        <tr>
                            <td colSpan={activeTab === 'trades' ? 7 : 3} className="px-6 py-8 text-center text-gray-400">
                                Loading data...
                            </td>
                        </tr>
                    ) : paginatedData.length === 0 ? (
                        <tr>
                            <td colSpan={activeTab === 'trades' ? 7 : 3} className="px-6 py-8 text-center text-gray-400">
                                No records found.
                            </td>
                        </tr>
                    ) : (
                        paginatedData.map((item: any) => {
                            const isProfit = activeTab === 'trades' && ((item.exitPrice - item.entryPrice) * item.quantity) >= 0;
                            const pnl = activeTab === 'trades' ? (item.exitPrice - item.entryPrice) * item.quantity : 0;
                            const isExpiry = activeTab === 'trades' && item.isExpiry;

                            return (
                                <tr key={item._id} className="hover:bg-gray-50/50 transition-colors group">
                                    <td className="px-4 py-3 text-sm font-semibold text-[#1b2559]">
                                        {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </td>
                                    
                                    {activeTab === 'trades' && (
                                      <>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                                                item.index === 'NIFTY' ? 'bg-blue-50 text-blue-600' :
                                                item.index === 'BANKNIFTY' ? 'bg-orange-50 text-orange-600' :
                                                'bg-purple-50 text-purple-600'
                                            }`}>
                                                {item.index}
                                            </span>
                                            {isExpiry && <span className="ml-2 text-[10px] bg-red-100 text-red-600 px-1 py-0.5 rounded font-bold">EXP</span>}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#1b2559]">
                                            <div className="flex flex-col">
                                                <span className="font-semibold">₹{item.entryPrice}</span>
                                                <span className="text-xs text-gray-400">@{item.entryTime}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-[#1b2559]">
                                            <div className="flex flex-col">
                                                <span className="font-semibold">₹{item.exitPrice}</span>
                                                <span className="text-xs text-gray-400">@{item.exitTime}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm font-bold text-[#1b2559]">
                                            {item.quantity}
                                        </td>
                                        <td className={`px-4 py-3 text-right font-bold text-sm ${isProfit ? 'text-[#05cd99]' : 'text-red-500'}`}>
                                            {isProfit ? '+' : ''}₹{pnl.toLocaleString()}
                                        </td>
                                      </>
                                    )}

                                    {activeTab === 'taxes' && (
                                        <td className="px-4 py-3 font-bold text-[#1b2559]">
                                            ₹{item.amount.toLocaleString()}
                                        </td>
                                    )}

                                    <td className="px-4 py-3 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button 
                                                onClick={() => handleEdit(item)}
                                                className="p-2 bg-gray-100 hover:bg-indigo-50 text-gray-500 hover:text-indigo-600 rounded-lg transition-colors"
                                                title="Edit"
                                            >
                                                <Edit2 size={14} />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(item._id)}
                                                className="p-2 bg-gray-100 hover:bg-red-50 text-gray-500 hover:text-red-600 rounded-lg transition-colors"
                                                title="Delete"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
         </div>
         
         {/* Pagination Footer */}
         <div className="p-4 border-t border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
                <span className="text-sm text-[#a3aed0]">Show</span>
                <select
                    value={itemsPerPage}
                    onChange={(e) => {
                        setItemsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                    }}
                    className="px-3 py-1 border border-gray-200 rounded-lg text-sm font-semibold text-[#1b2559] focus:outline-none focus:ring-2 focus:ring-[#4318ff]"
                >
                    <option value={20}>20</option>
                    <option value={40}>40</option>
                    <option value={60}>60</option>
                </select>
                <span className="text-sm text-[#a3aed0]">per page</span>
            </div>

            <div className="flex items-center gap-4">
                <span className="text-sm text-[#a3aed0]">
                    Showing {filteredData.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length} entries
                </span>
                
                <div className="flex gap-2">
                    <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="p-2 rounded-lg border border-gray-200 text-[#1b2559] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <div className="flex items-center px-3 py-1 bg-[#f4f7fe] rounded-lg">
                        <span className="text-sm font-bold text-[#1b2559]">
                            Page {currentPage} of {totalPages || 1}
                        </span>
                    </div>
                    <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages || totalPages === 0}
                        className="p-2 rounded-lg border border-gray-200 text-[#1b2559] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>
         </div>
      </div>

      {/* Edit Modals */}
      <AddTradeModal 
          isOpen={isEditTradeOpen} 
          onClose={closeModal} 
          isEditMode={true}
          initialData={selectedItem}
          onSuccess={fetchData}
      />
      <AddTaxModal 
          isOpen={isEditTaxOpen}
          onClose={closeModal}
          isEditMode={true}
          initialData={selectedItem}
          onSuccess={fetchData}
      />

    </div>
  );
}
