"use client";

import React, { useState } from 'react';
import { 
  Wallet, TrendingUp, AlertCircle, PieChart, ArrowUpRight, ArrowDownLeft, Plus
} from 'lucide-react';
import { StatCard, EquityChart, PnLBarChart, ImprovementCard, CapitalBreakdownChart } from '@/components/dashboard/DashboardComponents';
import { AddTradeModal } from '@/components/dashboard/AddTradeModal';
import { AddTaxModal } from '@/components/dashboard/AddTaxModal';
import { AddFundsModal } from '@/components/dashboard/AddFundsModal';
import { WithdrawalModal } from '@/components/dashboard/WithdrawalModal';
import ProtectedRoute from '@/components/auth/ProtectedRoute';

export default function Dashboard() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [isAddTradeOpen, setIsAddTradeOpen] = useState(false);
  const [isAddTaxOpen, setIsAddTaxOpen] = useState(false);
  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
  const [isWithdrawalOpen, setIsWithdrawalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Dashboard State
  const [totalPrincipal, setTotalPrincipal] = useState(0);
  const [currentCapital, setCurrentCapital] = useState(0);
  const [netProfit, setNetProfit] = useState(0);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  
  // Advanced Metrics
  const [capitalUtilization, setCapitalUtilization] = useState({ percent: 0, value: 0 });
  const [riskPerTrade, setRiskPerTrade] = useState({ percent: 0, value: 0 });

  // Improvement Metrics
  const [improvementData, setImprovementData] = useState({
    score: 0,
    title: "Analysis Pending",
    feedback: "Awaiting trade data...",
    advice: [] as string[]
  });

  // Chart Data State
  const [equityCurveFull, setEquityCurveFull] = useState<any[]>([]);
  const [equityCurve, setEquityCurve] = useState<any[]>([]);
  const [dailyPnlData, setDailyPnlData] = useState<any[]>([]);
  
  // Summary Stats State
  const [summaryStats, setSummaryStats] = useState({
        totalDays: 0,
        winningDays: 0,
        winRate: 0,
        avgWin: 0,
        avgLoss: 0,
        riskReward: "0 : 0",
        netProfit: 0,
        avgDailyPnl: 0
  });

  // Fetch Data
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const [tradesRes, capitalRes, taxesRes] = await Promise.all([
            fetch('/api/trades'),
            fetch('/api/capital'),
            fetch('/api/taxes')
        ]);
        
        const tradesData = await tradesRes.json();
        const capitalData = await capitalRes.json();
        const taxesData = await taxesRes.json();

        if (tradesData.success && capitalData.success && taxesData.success) {
            
            // --- DATA TRANSFORMATION FOR CHARTS ---
            
            // 1. Unify all events with dates
            const events: { date: string, type: 'CREDIT' | 'DEBIT' | 'TRADE' | 'TAX', amount: number, details?: any }[] = [];

            // Add Capital
            capitalData.data.forEach((c: any) => {
                events.push({ 
                    date: new Date(c.date).toISOString().split('T')[0], 
                    type: c.type, 
                    amount: c.amount 
                });
            });

            // Add Taxes
            taxesData.data.forEach((t: any) => {
                events.push({
                    date: new Date(t.date).toISOString().split('T')[0],
                    type: 'TAX',
                    amount: t.amount
                });
            });

            // Add Trades P&L
            tradesData.data.forEach((t: any) => {
                const pnl = (t.exitPrice - t.entryPrice) * t.quantity;
                events.push({
                    date: new Date(t.date).toISOString().split('T')[0],
                    type: 'TRADE',
                    amount: pnl,
                    details: t
                });
            });

            // Sort events by date
            events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

            // --- BUILD EQUITY CURVE ---
            let runningCapital = 0;
            const equityMap = new Map<string, number>();
            const uniqueDates = Array.from(new Set(events.map(e => e.date)));
            
            if (uniqueDates.length > 0) {
                // Ensure we cover the range from first event to today
                const startDate = new Date(uniqueDates[0]);
                const endDate = new Date();
                
                for (let d = startDate; d <= endDate; d.setDate(d.getDate() + 1)) {
                    const dateStr = d.toISOString().split('T')[0];
                    
                    // Process all events for this day
                    const dayEvents = events.filter(e => e.date === dateStr);
                    dayEvents.forEach(e => {
                        if (e.type === 'CREDIT') runningCapital += e.amount;
                        if (e.type === 'DEBIT') runningCapital -= e.amount;
                        if (e.type === 'TRADE') runningCapital += e.amount;
                        if (e.type === 'TAX') runningCapital -= e.amount;
                    });
                    
                    equityMap.set(dateStr, runningCapital);
                }
            }

            const equityChartArrayFull = Array.from(equityMap.entries()).map(([date, value]) => ({
                fullDate: new Date(date),
                dateStr: date,
                displayDate: new Date(date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
                value: value
            }));
            
            setEquityCurveFull(equityChartArrayFull);
            setEquityCurve(equityChartArrayFull.map(d => ({ date: d.displayDate, value: d.value })));

            // --- BUILD P&L BAR CHART ---
            const pnlMap = new Map<string, { gross: number, tax: number, net: number }>();
            
            const pnlEvents = events.filter(e => e.type === 'TRADE' || e.type === 'TAX');
            
            pnlEvents.forEach(e => {
                 if (!pnlMap.has(e.date)) {
                     pnlMap.set(e.date, { gross: 0, tax: 0, net: 0 });
                 }
                 const dayData = pnlMap.get(e.date)!;
                 
                 if (e.type === 'TRADE') {
                     dayData.gross += e.amount;
                     dayData.net += e.amount;
                 }
                 if (e.type === 'TAX') {
                     dayData.tax += e.amount;
                     dayData.net -= e.amount;
                 }
            });

            const pnlChartArray = Array.from(pnlMap.entries()).map(([date, data]) => ({
                day: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
                fullDate: date,
                ...data
            }));

            pnlChartArray.sort((a, b) => new Date(a.fullDate).getTime() - new Date(b.fullDate).getTime());
            
            setDailyPnlData(pnlChartArray);

            // --- CALCULATE SUMMARY STATS ---
            const daysTraded = pnlChartArray.length;
            const dayProfits = pnlChartArray.filter(d => d.net > 0);
            const dayLosses = pnlChartArray.filter(d => d.net <= 0);
            const winningDaysCount = dayProfits.length;
            const winRateStat = daysTraded > 0 ? (winningDaysCount / daysTraded) * 100 : 0;
            
            const avgWinStat = dayProfits.length > 0 ? dayProfits.reduce((acc, curr) => acc + curr.net, 0) / dayProfits.length : 0;
            const avgLossStat = dayLosses.length > 0 ? dayLosses.reduce((acc, curr) => acc + curr.net, 0) / dayLosses.length : 0;
            
            const rrRatio = avgLossStat !== 0 ? Math.abs(avgWinStat / avgLossStat).toFixed(1) : "0";
            
            const credits = capitalData.data.filter((c: any) => c.type === 'CREDIT').reduce((acc: number, curr: any) => acc + curr.amount, 0);
            const debits = capitalData.data.filter((c: any) => c.type === 'DEBIT').reduce((acc: number, curr: any) => acc + curr.amount, 0);
            const totalTaxesVal = taxesData.data.reduce((acc: number, t: any) => acc + t.amount, 0);
            
            const trades = tradesData.data;
            let grossPnl = 0;
            let totalTradeValue = 0;
            let totalLoss = 0;
            let losingTradesCount = 0;
            let winningTradesCount = 0;

            trades.forEach((trade: any) => {
                const tradePnl = (trade.exitPrice - trade.entryPrice) * trade.quantity;
                grossPnl += tradePnl;
                totalTradeValue += (trade.entryPrice * trade.quantity);
                if (tradePnl < 0) {
                    totalLoss += Math.abs(tradePnl);
                    losingTradesCount++;
                } else {
                    winningTradesCount++;
                }
            });

            const netPnlValue = grossPnl - totalTaxesVal;
            const calculatedCapital = (credits - debits) + netPnlValue;

             setSummaryStats({
                totalDays: daysTraded,
                winningDays: winningDaysCount,
                winRate: winRateStat,
                avgWin: avgWinStat,
                avgLoss: avgLossStat,
                riskReward: `1 : ${rrRatio}`,
                netProfit: netPnlValue,
                avgDailyPnl: daysTraded > 0 ? netPnlValue / daysTraded : 0
            });

            const avgTradeValue = trades.length > 0 ? totalTradeValue / trades.length : 0;
            const utilPercent = calculatedCapital > 0 ? (avgTradeValue / calculatedCapital) * 100 : 0;
            const avgLoss = losingTradesCount > 0 ? totalLoss / losingTradesCount : 0;
            const riskPercent = calculatedCapital > 0 ? (avgLoss / calculatedCapital) * 100 : 0;
            const winRateT = trades.length > 0 ? (winningTradesCount / trades.length) * 100 : 0;

            setTotalPrincipal(credits);
            setTotalWithdrawn(debits);
            setNetProfit(netPnlValue);
            setCurrentCapital(calculatedCapital);
            setCapitalUtilization({ percent: utilPercent, value: avgTradeValue });
            setRiskPerTrade({ percent: riskPercent, value: avgLoss });

             let score = 0;
             const adviceList: string[] = [];
             
             if (netPnlValue > 0) score += 30;
             else if (trades.length > 0) adviceList.push("Focus on cutting losing trades earlier.");
 
             if (winRateT > 60) score += 30;
             else if (winRateT > 40) score += 15;
             if (winRateT < 40 && trades.length > 0) adviceList.push("Review entry setups; win rate is low.");
 
             if (riskPercent < 2 && trades.length > 0) score += 40;
             else if (riskPercent < 5 && trades.length > 0) score += 20;
             if (riskPercent > 2 && trades.length > 0) adviceList.push("Reduce position size; risk > 2%.");
             if (trades.length === 0) adviceList.push("Complete your first trade to get analysis.");
 
             let title = "Beginner";
             let feedback = "Start your journey.";
 
             if (trades.length > 0) {
                 if (score >= 80) {
                     title = "Risk Management";
                     feedback = "Excellent discipline! Maintain consistency.";
                 } else if (score >= 50) {
                     title = "Strategy Building";
                     feedback = "Good progress, but watch your risk.";
                 } else {
                     title = "Stabilization";
                     feedback = "Focus on preserving capital first.";
                 }
             }
 
             setImprovementData({
                 score,
                 title,
                 feedback,
                 advice: adviceList.slice(0, 3)
             });
        }

      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getChartData = () => {
    if (equityCurveFull.length === 0) return [];

    if (timeframe === 'weekly') {
        return equityCurveFull
            .filter((d, i, arr) => d.fullDate.getDay() === 5 || i === arr.length - 1)
            .map(d => ({
                date: d.fullDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                value: d.value
            }));
    } else if (timeframe === 'monthly') {
        const filtered: any[] = [];
        equityCurveFull.forEach((d, i, arr) => {
            const isLast = i === arr.length - 1;
            const nextIsDifferentMonth = !isLast && arr[i+1].fullDate.getMonth() !== d.fullDate.getMonth();
            if (isLast || nextIsDifferentMonth) {
                filtered.push(d);
            }
        });
        return filtered.map(d => ({
            date: d.fullDate.toLocaleDateString('en-US', { month: 'short' }),
            value: d.value
        }));
    } else {
        return equityCurveFull.map(d => ({ date: d.displayDate, value: d.value }));
    }
  };

  if (loading) return <div className="p-10 flex justify-center text-[#1b2559]">Loading Dashboard...</div>;

  return (
    <main className="p-6 max-w-7xl mx-auto space-y-8">
      <AddTradeModal isOpen={isAddTradeOpen} onClose={() => setIsAddTradeOpen(false)} />
      <AddTaxModal isOpen={isAddTaxOpen} onClose={() => setIsAddTaxOpen(false)} />
      <AddFundsModal isOpen={isAddFundsOpen} onClose={() => setIsAddFundsOpen(false)} currentBalance={currentCapital} />
      <WithdrawalModal isOpen={isWithdrawalOpen} onClose={() => setIsWithdrawalOpen(false)} currentBalance={currentCapital} />

       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#1b2559]">Dashboard</h1>
          <p className="text-[#a3aed0] mt-1">Welcome back, Trader. Here is your daily overview.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button 
            onClick={() => setIsAddFundsOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl hover:bg-emerald-100 transition-colors font-bold text-sm"
          >
            Add Funds
          </button>
           <button 
            onClick={() => setIsWithdrawalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 transition-colors font-bold text-sm"
          >
            Withdrawal
          </button>
          <div className="w-px h-8 bg-gray-200 mx-1 hidden md:block"></div>
          <button 
            onClick={() => setIsAddTradeOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#4318ff] hover:bg-[#3311cc] text-white rounded-xl shadow-lg shadow-indigo-200 transition-colors font-medium text-sm"
          >
            <Plus size={18} />
            Add Trade
          </button>
          <button 
            onClick={() => setIsAddTaxOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 dark:hover:bg-zinc-700 transition-colors font-medium text-sm"
          >
            Add Tax Entry
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Current Capital" 
          value={`₹${currentCapital.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} 
          change="Live" 
          trend="neutral" 
          icon={Wallet} 
          subValue="Real-time"
        />
        <StatCard 
          title="Total Net P&L" 
          value={`₹${netProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} 
          change={netProfit >= 0 ? 'Profit' : 'Loss'} 
          trend={netProfit >= 0 ? "up" : "down"} 
          icon={TrendingUp}
        />
        <StatCard 
          title="Capital Utilization" 
          value={`${capitalUtilization.percent.toFixed(1)}%`} 
          change="Avg" 
          trend="neutral" 
          icon={PieChart}
          subValue={`₹${capitalUtilization.value.toLocaleString(undefined, { maximumFractionDigits: 0 })} / trade`}
        />
         <StatCard 
          title="Risk Per Trade" 
          value={`${riskPerTrade.percent.toFixed(1)}%`} 
          change={riskPerTrade.percent > 2 ? 'High' : 'Good'} 
          trend={riskPerTrade.percent > 2 ? 'down' : 'up'} 
          icon={AlertCircle}
          subValue={`Avg Loss: ₹${riskPerTrade.value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-[#1b2559]">Capital Growth Curve</h3>
            <div className="flex gap-1 bg-[#f4f7fe] p-1 rounded-lg">
              {['daily', 'weekly', 'monthly'].map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf as any)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    timeframe === tf 
                      ? 'bg-white text-[#1b2559] shadow-sm' 
                      : 'text-[#a3aed0] hover:text-[#1b2559]'
                  }`}
                >
                  {tf.charAt(0).toUpperCase() + tf.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <EquityChart data={getChartData()} />
        </div>

        <div className="flex flex-col gap-6">
           <ImprovementCard 
              score={improvementData.score}
              title={improvementData.title}
              feedback={improvementData.feedback}
              advice={improvementData.advice}
           />
            <div className="grid grid-cols-2 gap-4 flex-1">
                <div className="p-4 rounded-2xl bg-emerald-900/20 border border-emerald-900/30 flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-2 text-emerald-600 dark:text-emerald-400">
                        <ArrowUpRight size={18} />
                        <span className="text-xs font-bold uppercase">Inflow</span>
                    </div>
                    <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">₹{totalPrincipal.toLocaleString()}</p>
                    <p className="text-xs text-emerald-600/70">Total Deposits</p>
                </div>
                 <div className="p-4 rounded-2xl bg-red-900/20 border border-red-900/30 flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-2 text-red-600 dark:text-red-400">
                        <ArrowDownLeft size={18} />
                        <span className="text-xs font-bold uppercase">Outflow</span>
                    </div>
                    <p className="text-xl font-bold text-red-700 dark:text-red-300">₹{totalWithdrawn.toLocaleString()}</p>
                    <p className="text-xs text-red-600/70">Total Withdrawals</p>
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 p-6 rounded-3xl bg-white shadow-sm">
           <h3 className="text-lg font-bold text-[#1b2559] mb-4">Capital Composition</h3>
           <CapitalBreakdownChart data={[
             { name: 'Principal', value: totalPrincipal, color: '#9333ea' },
             { name: 'Profits/Loss', value: Math.abs(netProfit), color: netProfit >= 0 ? '#05cd99' : '#ef4444' }
           ]} />
        </div>
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white shadow-sm flex flex-col justify-center">
            <h3 className="text-lg font-bold text-[#1b2559] mb-6">Growth Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div className="p-4 rounded-2xl bg-[#f4f7fe]">
                    <p className="text-sm text-[#a3aed0] mb-1">Total Principal</p>
                    <p className="text-2xl font-bold text-[#1b2559]">₹{totalPrincipal.toLocaleString()}</p>
                    <p className="text-xs text-[#a3aed0] mt-1">Deposits Only</p>
                </div>
                 <div className="p-4 rounded-2xl bg-[#05cd99]/10">
                    <p className="text-sm text-[#05cd99] mb-1">Net P&L</p>
                    <p className={`text-2xl font-bold ${netProfit >= 0 ? 'text-[#05cd99]' : 'text-red-500'}`}>
                        {netProfit >= 0 ? '+' : ''}₹{netProfit.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#05cd99] mt-1">Realized</p>
                </div>
                 <div className="p-4 rounded-2xl bg-[#f4f7fe]">
                    <p className="text-sm text-[#a3aed0] mb-1">Current Capital</p>
                    <p className="text-2xl font-bold text-[#1b2559]">₹{currentCapital.toLocaleString()}</p>
                    <p className="text-xs text-[#a3aed0] mt-1">Equity</p>
                </div>
            </div>
            <div className="mt-8 p-4 rounded-xl bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-800">
                <p className="text-sm text-purple-800 dark:text-purple-300">
                    <strong>Capital Improvement:</strong> You calculate your actual trading performance by separating capital inflows. Your real <strong>Trading ROI is {totalPrincipal > 0 ? ((netProfit/totalPrincipal)*100).toFixed(1) : 0}%</strong>.
                </p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-6 rounded-3xl bg-white shadow-sm">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-[#1b2559]">Daily P&L Analysis</h3>
             </div>
             <PnLBarChart data={dailyPnlData} />
          </div>
          <div className="p-6 rounded-3xl bg-white shadow-sm">
            <h3 className="text-lg font-bold text-[#1b2559] mb-6">Summary</h3>
             <div className="space-y-6">
                <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-[#a3aed0]">Total Days Traded</p>
                  <p className="text-2xl font-bold text-[#1b2559]">{summaryStats.totalDays}</p>
                </div>
                <div>
                  <p className="text-sm text-[#a3aed0]">Winning Days</p>
                  <p className="text-2xl font-bold text-[#05cd99]">{summaryStats.winningDays} ({summaryStats.totalDays > 0 ? ((summaryStats.winningDays / summaryStats.totalDays) * 100).toFixed(0) : 0}%)</p>
                </div>
                </div>

                 <div className="pt-4 border-t border-gray-100 dark:border-zinc-800"></div>

                 <div className="flex justify-between items-center">
                    <span className="text-slate-400">Avg Win</span>
                    <span className="font-semibold text-emerald-400">+₹{summaryStats.avgWin.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-slate-400">Avg Loss</span>
                    <span className="font-semibold text-red-400">
                        {summaryStats.avgLoss < 0 ? '-' : ''}₹{Math.abs(summaryStats.avgLoss).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-slate-400">Risk : Reward</span>
                    <span className="font-bold text-black dark:text-white">{summaryStats.riskReward}</span>
                </div>

                 <div className="pt-4 border-t border-gray-100 dark:border-zinc-800"></div>

                 <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm text-[#a3aed0]">Net Profit</p>
                  <p className={`text-2xl font-bold ${summaryStats.netProfit >= 0 ? "text-[#4318ff]" : "text-red-500"}`}>
                    ₹{summaryStats.netProfit.toLocaleString()}
                   </p>
                </div>
                <div>
                   <p className="text-sm text-[#a3aed0]">Avg. Daily P&L</p>
                   <p className="text-2xl font-bold text-[#1b2559]">₹{summaryStats.avgDailyPnl.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                </div>
             </div>
          </div>
       </div>
    </div>
    </main>
  );
}
