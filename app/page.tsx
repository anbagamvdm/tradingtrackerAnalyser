"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (isAuthenticated) {
        router.push('/dashboard');
      } else {
        router.push('/login');
      }
    }
  }, [isAuthenticated, loading, router]);

  // Show loading state while checking authentication
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f4f7fe]">
      <div className="text-center">
        <div className="inline-flex h-16 w-16 rounded-2xl bg-gradient-to-tr from-[#4318ff] to-[#868CFF] items-center justify-center text-white font-bold text-2xl shadow-2xl shadow-purple-500/30 mb-4 animate-pulse">
          TA
        </div>
        <p className="text-[#1b2559] font-medium">Loading...</p>
      </div>
    </div>
  );
}
