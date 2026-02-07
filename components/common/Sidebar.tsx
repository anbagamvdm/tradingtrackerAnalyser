"use client";

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { LogOut, User } from 'lucide-react';

const Sidebar = () => {
  const { user, logout, isAuthenticated } = useAuth();

  if (!isAuthenticated) return null;

  return (
    <aside className="hidden lg:flex flex-col w-64 h-screen fixed top-0 left-0 bg-[#111c44] border-r border-[#111c44] p-6 z-40 text-white">
      <div className="flex items-center gap-2 mb-10">
        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-[#4318ff] to-[#868CFF] flex items-center justify-center text-white font-bold text-sm shadow-lg">
          TA
        </div>
        <span className="font-bold text-xl text-white tracking-tight">
          TradingAnalyzer
        </span>
      </div>

      <nav className="flex flex-col gap-2 flex-1">
        <Link 
          href="/dashboard" 
          className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-white rounded-xl hover:bg-white/10 hover:text-white transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
          Dashboard
        </Link>
        <Link 
          href="/reports" 
          className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-white rounded-xl hover:bg-white/10 hover:text-white transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" x2="8" y1="13" y2="13"/>
            <line x1="16" x2="8" y1="17" y2="17"/>
            <line x1="10" x2="8" y1="9" y2="9"/>
          </svg>
          Reports
        </Link>
        <Link 
          href="/bulk-upload" 
          className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-white rounded-xl hover:bg-white/10 hover:text-white transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Bulk Upload
        </Link>
      </nav>

      {/* User Profile and Logout */}
      <div className="border-t border-white/10 pt-4 mt-4">
        {user && (
          <div className="flex items-center gap-3 px-4 py-3 mb-2 rounded-xl bg-white/5">
            <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 flex items-center justify-center">
              <User size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{user.name}</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={logout}
          className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-red-400 rounded-xl hover:bg-red-500/10 transition-all w-full"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
