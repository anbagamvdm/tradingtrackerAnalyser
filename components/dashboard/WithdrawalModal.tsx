"use client";

import React, { useState } from 'react';
import { X, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { addDocument } from '@/lib/firestore-utils';

interface WithdrawalModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentBalance: number;
}

export const WithdrawalModal: React.FC<WithdrawalModalProps> = ({ isOpen, onClose, currentBalance }) => {
  if (!isOpen) return null;

  const { user } = useAuth();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!user?.uid) {
      toast.error('You must be logged in');
      return;
    }
    
    if (!amount || Number(amount) <= 0) {
        toast.error('Please enter a valid amount');
        return;
    }
    if (Number(amount) > currentBalance) {
        toast.error('Insufficient funds!');
        return;
    }

    setLoading(true);
    try {
      await addDocument('capital', {
        type: 'DEBIT',
        amount: Number(amount),
        description: 'Funds Withdrawn via Dashboard'
      }, user.uid);

      toast.success(`₹${amount} withdrawal processed!`);
      onClose();
      setAmount('');
      window.location.reload(); // Simple reload to refresh dashboard data
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#111c44] rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-xl font-bold text-[#1b2559] dark:text-white">Withdraw Funds</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-red-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
            
            {/* Current Balance Display */}
            <div className="bg-[#f4f7fe] dark:bg-navy-900 p-4 rounded-2xl flex flex-col items-center justify-center border border-gray-200 dark:border-gray-700">
                <span className="text-sm font-medium text-gray-500 mb-1">Available Withdrawal Balance</span>
                <span className="text-3xl font-bold text-[#1b2559] dark:text-white">
                    ₹{currentBalance.toLocaleString()}
                </span>
            </div>

            {/* Amount Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Amount to be Withdrawn</label>
              <div className="relative">
                <input 
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-14 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white text-lg font-bold focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all placeholder:text-gray-400"
                />
                <DollarSign size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3">
            <button 
                onClick={onClose}
                className="px-6 py-3 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                disabled={loading}
            >
                Cancel
            </button>
            <button 
                onClick={handleSubmit}
                disabled={loading}
                className="px-8 py-3 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 shadow-lg shadow-red-200 dark:shadow-none transition-all disabled:opacity-50 flex items-center gap-2"
            >
                 {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  'Withdraw'
                )}
            </button>
        </div>

      </div>
    </div>
  );
};
