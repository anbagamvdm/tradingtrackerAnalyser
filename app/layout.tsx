"use client";

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import FloatingTopBar from "@/components/common/FloatingTopBar";
import Sidebar from "@/components/common/Sidebar";
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <title>TradingAnalyzer</title>
        <meta name="description" content="Professional trading analytics dashboard" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          <LayoutContent>{children}</LayoutContent>
        </AuthProvider>
        <Toaster position="top-center" reverseOrder={false} />
      </body>
    </html>
  );
}

function LayoutContent({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  
  return (
    <>
      <Sidebar />
      <FloatingTopBar />
      <div className={isAuthenticated ? "pt-20 lg:pt-0 lg:ml-64 min-h-screen" : "min-h-screen"}>
        {children}
      </div>
    </>
  );
}
