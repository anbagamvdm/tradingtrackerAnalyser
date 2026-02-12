"use client";

import React from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend, Cell,
  PieChart, Pie
} from 'recharts';
import { LucideIcon } from 'lucide-react';

// --- Types ---
interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: LucideIcon;
  subValue?: string;
  className?: string;
}

// --- Components ---

export const StatCard: React.FC<StatCardProps> = ({ 
  title, value, change, trend, icon: Icon, subValue, className 
}) => {
  return (
    <div className={`p-6 rounded-3xl bg-white shadow-sm hover:shadow-lg transition-shadow duration-300 ${className}`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-sm font-medium text-[#a3aed0] mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-[#1b2559]">
            {value}
          </h3>
        </div>
        {Icon && (
          <div className="p-3 rounded-full bg-[#f4f7fe] text-[#4318ff]">
            <Icon size={20} />
          </div>
        )}
      </div>
      
      {(change || subValue) && (
        <div className="flex items-center gap-2 text-sm">
          {change && (
            <span className={`px-2 py-0.5 rounded-full font-medium text-xs ${
              trend === 'up' ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' :
              trend === 'down' ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400' :
              'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
            }`}>
              {change}
            </span>
          )}
          {subValue && (
            <span className="text-gray-400 dark:text-gray-500">
              {subValue}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const EquityChart = ({ data }: { data: any[] }) => {
  return (
    <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4318ff" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="#4318ff" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E0E5F2" opacity={1} />
          <XAxis 
            dataKey="date"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#a3aed0', fontSize: 12 }} 
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#a3aed0', fontSize: 12 }} 
          />
          <Tooltip 
            contentStyle={{ 
                backgroundColor: '#fff', 
                borderRadius: '16px', 
                border: 'none', 
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                color: '#1b2559'
            }}
            itemStyle={{ color: '#1b2559', fontWeight: 'bold' }}
            labelStyle={{ color: '#a3aed0' }}
            formatter={(value: any) => [`₹${Number(value).toFixed(2)}`, 'Value']}
          />
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke="#4318ff"
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorValue)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export const PnLBarChart = ({ data }: { data: any[] }) => {
    return (
      <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" opacity={0.3} />
          <XAxis 
            dataKey="day" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9CA3AF', fontSize: 12 }} 
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#9CA3AF', fontSize: 12 }} 
          />
          <Tooltip
             cursor={{ fill: 'transparent' }}
             contentStyle={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.9)', 
                borderRadius: '12px', 
                border: 'none', 
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
              }}
              formatter={(value: any, name: any) => [`₹${Number(value).toFixed(2)}`, name]}
          />
          <Legend iconType="circle" />
          <Bar dataKey="gross" name="Gross P&L" fill="#4318ff" radius={[10, 10, 10, 10]} barSize={12} />
          <Bar dataKey="net" name="Net P&L" fill="#6ad2ff" radius={[10, 10, 10, 10]} barSize={12} />
          <Bar dataKey="tax" name="Tax/Charges" fill="#eff4fb" radius={[10, 10, 10, 10]} barSize={12} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    );
};

interface ImprovementCardProps {
  score?: number;
  title?: string;
  feedback?: string;
  advice?: string[];
  isLoading?: boolean;
}

export const ImprovementCard = ({ 
  score = 0, 
  title = "Analysis Pending", 
  feedback = "Start trading to unlock insights.", 
  advice = ["Complete your first trade.", "Ensure you set a stop loss."],
  isLoading = false
}: ImprovementCardProps) => {
  return (
    <div className="p-6 rounded-3xl bg-gradient-to-br from-[#868CFF] to-[#4318FF] text-white shadow-lg overflow-hidden relative min-h-[300px] transition-all duration-500">
      <div className="absolute top-0 right-0 p-32 bg-white/10 rounded-full -translate-y-16 translate-x-16 blur-3xl"></div>
      
      <div className="flex justify-between items-center mb-4 relative z-10">
        <h3 className="text-xl font-bold">Improvement Levels</h3>
        <span className="text-[10px] font-bold uppercase tracking-widest bg-white/20 px-2 py-0.5 rounded-full backdrop-blur-sm">AI Powered</span>
      </div>

      {isLoading ? (
        <div className="space-y-6 relative z-10 animate-pulse">
          <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
            <div className="flex justify-between items-center mb-2">
              <div className="h-4 w-24 bg-white/20 rounded"></div>
              <div className="h-4 w-8 bg-white/20 rounded"></div>
            </div>
            <div className="w-full bg-black/20 rounded-full h-1.5"></div>
            <div className="h-3 w-48 bg-white/20 rounded mt-3"></div>
          </div>
          <div className="space-y-3">
             <div className="h-3 w-32 bg-white/20 rounded"></div>
             <div className="space-y-2">
                <div className="h-3 w-full bg-white/10 rounded"></div>
                <div className="h-3 w-full bg-white/10 rounded"></div>
                <div className="h-3 w-4/5 bg-white/10 rounded"></div>
             </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 relative z-10">
          <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/10">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-purple-100">{title}</span>
              <span className="text-xs font-bold bg-white/20 px-2 py-1 rounded text-white">{score.toFixed(0)}%</span>
            </div>
            <div className="w-full bg-black/20 rounded-full h-1.5">
              <div 
                  className="bg-white h-1.5 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)] transition-all duration-1000"
                  style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
              ></div>
            </div>
            <p className="text-xs text-purple-100 mt-2 opacity-80">
              {feedback}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-purple-200 font-semibold">Recent Lessons</p>
            <ul className="text-sm space-y-2 text-white/90">
               {advice.map((item, index) => (
                  <li key={index} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1 h-1 bg-white rounded-full flex-shrink-0"></span>
                      {item}
                  </li>
               ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export const CapitalBreakdownChart = ({ data }: { data: any[] }) => {
    return (
      <div className="w-full h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip 
                    contentStyle={{ 
                        backgroundColor: '#1e293b', 
                        borderRadius: '12px', 
                        border: '1px solid #334155', 
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        color: '#f8fafc'
                    }}
                    itemStyle={{ color: '#e2e8f0' }}
                    formatter={(value: any) => [`₹${Number(value).toFixed(2)}`, 'Amount']}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: '10px' }} />
            </PieChart>
        </ResponsiveContainer>
      </div>
    );
};

export const ExpiryVsNormalChart = ({ data }: { data: any[] }) => {
    return (
      <div className="w-full h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" opacity={0.3} />
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#9CA3AF', fontSize: 12, fontWeight: 'bold' }} 
              dy={10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#9CA3AF', fontSize: 12 }} 
            />
            <Tooltip
               cursor={{ fill: 'transparent' }}
               contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.9)', 
                  borderRadius: '12px', 
                  border: 'none', 
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' 
                }}
                formatter={(value: any) => [`₹${Number(value).toFixed(2)}`, 'Net P&L']}
            />
            <Bar dataKey="value" radius={[10, 10, 10, 10]} barSize={40}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.value >= 0 ? '#05cd99' : '#ef4444'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
};
