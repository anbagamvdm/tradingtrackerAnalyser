"use client";

import React, { useState } from 'react';
import { X, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { addDocument, updateDocument } from '@/lib/firestore-utils';

interface AddTaxModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: any;
  isEditMode?: boolean;
  onSuccess?: () => void;
}

export const AddTaxModal: React.FC<AddTaxModalProps> = ({ 
  isOpen, 
  onClose,
  initialData,
  isEditMode = false,
  onSuccess
}) => {
  if (!isOpen) return null;

  const { user } = useAuth();
  // Default to current date
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [taxAmount, setTaxAmount] = useState('');
  const [loading, setLoading] = useState(false);

  // Load initial data for editing
  React.useEffect(() => {
    if (isEditMode && initialData) {
        // Ensure date is formatted YYYY-MM-DD
        const d = new Date(initialData.date);
        if (!isNaN(d.getTime())) {
             setDate(d.toISOString().split('T')[0]);
        }
        setTaxAmount(String(initialData.amount || ''));
    }
  }, [initialData, isEditMode, isOpen]);

  const handleSubmit = async () => {
    if (!user?.uid) {
      toast.error('You must be logged in');
      return;
    }
    
    if (!taxAmount) {
        toast.error('Please enter tax amount');
        return;
    }
    setLoading(true);
    try {
      const taxData = {
        amount: Number(taxAmount),
        date: date
      };

      if (isEditMode && initialData?.id) {
        await updateDocument('taxes', initialData.id, taxData);
        toast.success('Tax updated!');
      } else {
        await addDocument('taxes', taxData, user.uid);
        toast.success('Tax entry saved!');
      }

      if (onSuccess) onSuccess();
      else window.location.reload(); 
      
      onClose();
      setTaxAmount('');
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
          <h2 className="text-xl font-bold text-[#1b2559] dark:text-white">{isEditMode ? 'Edit Tax Entry' : 'Add Tax Entry'}</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-red-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          
            {/* Overall Tax Deducted */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Overall Tax Deducted</label>
              <div className="relative">
                <input 
                  type="number"
                  value={taxAmount}
                  onChange={(e) => setTaxAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all placeholder:text-gray-400 font-semibold"
                />
                <DollarSign size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Date Picker */}
             <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Date</label>
              <div className="relative">
                <input 
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all font-semibold"
                />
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
                className="px-8 py-3 rounded-xl text-sm font-bold text-white bg-[#4318ff] hover:bg-[#3311cc] shadow-lg shadow-indigo-200 dark:shadow-none transition-all disabled:opacity-50 flex items-center gap-2"
            >
                 {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </>
                ) : (
                  'Submit Entry'
                )}
            </button>
        </div>

      </div>
    </div>
  );
};
