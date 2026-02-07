"use client";

import React, { useState } from 'react';
import { X, Calendar, Clock, DollarSign, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { addDocument, updateDocument } from '@/lib/firestore-utils';

interface AddTradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: any;
  isEditMode?: boolean;
  onSuccess?: () => void; // Optional callback to refresh parent data
}

export const AddTradeModal: React.FC<AddTradeModalProps> = ({ 
  isOpen, 
  onClose, 
  initialData, 
  isEditMode = false,
  onSuccess 
}) => {
  if (!isOpen) return null;

  const { user } = useAuth();
  const [index, setIndex] = useState('NIFTY');
  const [isExpiry, setIsExpiry] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  const [entryPrice, setEntryPrice] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [entryTime, setEntryTime] = useState('');
  const [exitTime, setExitTime] = useState('');
  
  const [loading, setLoading] = useState(false);

  // Load initial data for editing
  React.useEffect(() => {
    if (isEditMode && initialData) {
        setIndex(initialData.index || 'NIFTY');
        setIsExpiry(initialData.isExpiry || false);
        // Ensure date is formatted YYYY-MM-DD
        const d = new Date(initialData.date);
        if (!isNaN(d.getTime())) {
             setDate(d.toISOString().split('T')[0]);
        }
        setEntryPrice(String(initialData.entryPrice || ''));
        setExitPrice(String(initialData.exitPrice || ''));
        setQuantity(String(initialData.quantity || ''));
        setEntryTime(initialData.entryTime || '');
        setExitTime(initialData.exitTime || '');
    } else if (!isEditMode) {
        // Reset Logic handled partly by parent, but good to have defaults here if opened fresh
         // For now, relies on component unmounting or explicit reset if kept mounted (usually modal unmouts)
    }
  }, [initialData, isEditMode, isOpen]); // trigger on open too

  const handleSubmit = async () => {
    if (!user?.uid) {
      toast.error('You must be logged in');
      return;
    }
    
    if (!index || !date || !entryPrice || !exitPrice || !quantity || !entryTime || !exitTime) {
      toast.error('All fields are mandatory!');
      return;
    }

    setLoading(true);
    try {
      const tradeData = {
        index,
        date,
        entryPrice: Number(entryPrice),
        exitPrice: Number(exitPrice),
        quantity: Number(quantity),
        isExpiry,
        entryTime,
        exitTime
      };

      if (isEditMode && initialData?.id) {
        // Update existing trade
        await updateDocument('trades', initialData.id, tradeData);
        toast.success('Trade updated successfully!');
      } else {
        // Add new trade
        await addDocument('trades', tradeData, user.uid);
        toast.success('Trade saved successfully!');
      }

      if (onSuccess) onSuccess(); 
      else window.location.reload(); // Fallback if no callback provided
      
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#111c44] rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-gray-800">
          <h2 className="text-xl font-bold text-[#1b2559] dark:text-white">{isEditMode ? 'Edit Trade' : 'Add New Trade'}</h2>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-400 hover:text-red-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Index Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Index</label>
              <div className="relative">
                <select 
                  value={index} 
                  onChange={(e) => setIndex(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all appearance-none font-semibold"
                >
                    <option value="NIFTY">NIFTY</option>
                    <option value="BANKNIFTY">BANKNIFTY</option>
                    <option value="SENSEX">SENSEX</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                    <Activity size={18} />
                </div>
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

            {/* Entry Price */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Entry Price</label>
              <div className="relative">
                <input 
                  type="number"
                  placeholder="0.00"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all placeholder:text-gray-400"
                />
                <DollarSign size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

             {/* Exit Price */}
             <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Exit Price</label>
              <div className="relative">
                <input 
                  type="number"
                  placeholder="0.00"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  className="w-full h-12 pl-10 pr-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all placeholder:text-gray-400"
                />
                <DollarSign size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Quantity */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Quantity</label>
              <input 
                type="number"
                placeholder="Lot Size / Oty"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all placeholder:text-gray-400"
              />
            </div>

             {/* Expiry Trade Switch */}
             <div className="space-y-2 flex flex-col justify-end h-full mb-1">
               <div className="flex items-center justify-between p-3 rounded-xl bg-[#f4f7fe] dark:bg-navy-900 border border-gray-200 dark:border-gray-700 h-12">
                  <span className="text-sm font-bold text-[#1b2559] dark:text-white">Expiry Trade?</span>
                  <button 
                    onClick={() => setIsExpiry(!isExpiry)}
                    className={`w-12 h-6 rounded-full p-1 transition-all duration-300 ${isExpiry ? 'bg-[#4318ff]' : 'bg-gray-300'}`}
                  >
                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-all duration-300 ${isExpiry ? 'translate-x-6' : 'translate-x-0'}`} />
                  </button>
               </div>
            </div>

            {/* Entry Time */}
             <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Entry Time</label>
              <div className="relative">
                <input 
                  type="time"
                  step="1"
                  value={entryTime}
                  onChange={(e) => setEntryTime(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all font-semibold"
                />
              </div>
            </div>

             {/* Exit Time */}
             <div className="space-y-2">
              <label className="text-sm font-medium text-[#1b2559] dark:text-white">Exit Time</label>
              <div className="relative">
                <input 
                  type="time"
                  step="1"
                  value={exitTime}
                  onChange={(e) => setExitTime(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-[#f4f7fe] dark:bg-navy-900 text-[#1b2559] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#4318ff] transition-all font-semibold"
                />
              </div>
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
                  'Submit Trade'
                )}
            </button>
        </div>

      </div>
    </div>
  );
};
