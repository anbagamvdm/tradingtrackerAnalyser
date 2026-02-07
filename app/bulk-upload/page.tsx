"use client";

import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Save } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { addDocument } from '@/lib/firestore-utils';
import { useAuth } from '@/contexts/AuthContext';

// We will import pdfjs dynamically to avoid SSR issues
let pdfjsLib: any = null;
const loadPdfJs = async () => {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
  return pdfjsLib;
};

interface ExtractedTrade {
  index: string;
  date: string;
  symbol: string;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  entryTime: string;
  exitTime: string;
  isExpiry: boolean;
  type: 'BUY' | 'SELL'; // Temporary for parsing
}

const BulkUploadPage = () => {
  const { user } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [extractedTrades, setExtractedTrades] = useState<ExtractedTrade[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isPasswordProtected, setIsPasswordProtected] = useState(false);
  const [pdfPassword, setPdfPassword] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    setIsLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const contents = e.target?.result;
        if (contents instanceof ArrayBuffer) {
          await parsePDF(contents);
        }
      };
      reader.readAsArrayBuffer(file);
    } catch (error) {
      console.error('Error reading file:', error);
      toast.error('Error reading PDF file');
      setIsLoading(false);
    }
  };

  const parsePDF = async (data: ArrayBuffer) => {
    try {
      const pdfjs = await loadPdfJs();
      const loadingTask = pdfjs.getDocument({ 
          data, 
          password: isPasswordProtected ? pdfPassword : undefined 
      });
      const pdf = await loadingTask.promise;
      let fullText = '';

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item: any) => item.str)
          .join(' ');
        fullText += pageText + '\n';
      }

      if (fullText.includes('ZERODHA')) {
        const trades = processZerodhaText(fullText);
        setExtractedTrades(trades);
        
        if (trades.length === 0) {
          toast.error('No trades found in the Zerodha Contract Note.');
        } else {
          toast.success(`Extracted ${trades.length} trades from Zerodha!`);
        }
      } else {
        // Fallback to Zebu or others
        const trades = processZebuText(fullText);
        setExtractedTrades(trades);
        
        if (trades.length === 0) {
          toast.error('No trades found in the PDF. Please ensure it is a valid Contract Note.');
        } else {
          toast.success(`Extracted ${trades.length} trades!`);
        }
      }

    } catch (error) {
      console.error('Error parsing PDF:', error);
      toast.error('Failed to parse PDF');
    } finally {
      setIsLoading(false);
    }
  };

  const processZerodhaText = (text: string): ExtractedTrade[] => {
    const trades: ExtractedTrade[] = [];

    // Normalize Text deeply for robust parsing
    // 1. Convert unicode minus to hyphen
    // 2. Remove commas from numbers (e.g. 1,200.00 -> 1200.00) so we can parse them as floats easily
    // 3. Normalize whitespace
    const normalizedRaw = text.replace(/[−–]/g, '-').replace(/,/g, '');
    // Note: We remove commas blindly. This is safe for Zerodha contract notes where text is usually space-separated.
    
    // Debug log to help if user reports issues
    console.log("Zerodha Raw Text Length:", text.length);
    console.log("Zerodha Normalized Text Sample:", normalizedRaw.substring(0, 500));

    // Extract Trade Date - Format can be "Date: 31/12/2025" or similar
    let tradeDate = new Date().toISOString().split('T')[0];
    const dateMatch = normalizedRaw.match(/Date:\s*(\d{4}\.\d{2}\.\d{2}|\d{2}\/\d{2}\/\d{4})/i);
    if (dateMatch) {
        let rawDate = dateMatch[1];
        if (rawDate.includes('.')) {
            tradeDate = rawDate.replace(/\./g, '/'); 
            const [y, m, d] = tradeDate.split('/');
            tradeDate = `${d}/${m}/${y}`; 
        } else {
            tradeDate = rawDate;
        }
    }

    // Ultra-Robust Regex
    // Logic: Look for the anchor " B " or " S " followed by a Quantity (integer).
    // Preceding the anchor is the Symbol (permissive match).
    // Following the Quantity are Price -> Brokerage -> ... -> NetTotal.
    
    // Pattern Groups:
    // 1: Symbol (Lazy match until the B/S anchor)
    // 2: Action (B or S)
    // 3: Quantity (Digits)
    // 4: Price (Float)
    // 5: Brokerage (Float)
    // 6: NetTotal (Signed Float - occurring after some intermediates)
    
    // We allow 1 to 3 intermediate numbers between Brokerage and NetTotal to handle optional columns like "Closing Rate".
    const permissiveRegex = /([A-Z0-9][\w\d\.\-\s]+?)\s+([BS])\s+(\d+)\s+([\d.]+)\s+([\d.]+)\s+(?:[\d.]+\s+){1,3}?(-?[\d.]+)/g;
    
    let match;
    const rawLegs: any[] = [];
    
    while ((match = permissiveRegex.exec(normalizedRaw)) !== null) {
        try {
             // Filter noise
             if (match[1].length > 60 || match[1].length < 2) continue;
             
             // Clean symbol
             // Fix: "Remarks" or "Description" header might merge with the first trade's symbol.
             // Instead of skipping (which loses the first trade), we strip these keywords.
             let symbol = match[1]
                .replace(/Remarks/gi, '')
                .replace(/Description/gi, '')
                .replace(/Contract/gi, '')
                .replace(/\s+/g, ' ')
                .trim();
             
             // Filter if symbol became empty or is just noise
             if (symbol.length < 2) continue;

             const action = match[2].toUpperCase();
             const qty = Math.abs(parseFloat(match[3])); 
             const rawPrice = parseFloat(match[4]);
             const brokerage = parseFloat(match[5]);
             const netTotal = Math.abs(parseFloat(match[6])); 
             
             let precisePrice = rawPrice;
             if (qty > 0 && !isNaN(netTotal) && !isNaN(brokerage)) {
                 const totalBrokerage = qty * brokerage;
                 if (action === 'B') {
                     precisePrice = (netTotal - totalBrokerage) / qty;
                 } else {
                     precisePrice = (netTotal + totalBrokerage) / qty;
                 }
             }
             
             // Attempt to extract date from Symbol
             // Format: NIFTY26106... (YY + M(1-9OND) + DD)
             let legDate = tradeDate; // Default
             // Regex: Look for 2 digits (Year), 1 char (Month 1-9, O, N, D), 2 digits (Day)
             // e.g. 26 1 06 -> 2026-01-06
             // e.g. 25 D 31 -> 2025-12-31
             const dateRegex = /(\d{2})([1-9OND])(\d{2})/;
             const dm = symbol.match(dateRegex);
             if (dm) {
                 const yy = dm[1]; // 26
                 const mChar = dm[2]; // 1
                 const dd = dm[3]; // 06
                 
                 let mm = '01';
                 const monthsMap: any = { '1':'01', '2':'02', '3':'03', '4':'04', '5':'05', '6':'06', '7':'07', '8':'08', '9':'09', 'O':'10', 'N':'11', 'D':'12' };
                 if (monthsMap[mChar]) mm = monthsMap[mChar];
                 
                 const fullYear = `20${yy}`;
                 // Basic validation
                 if (parseInt(dd) <= 31 && parseInt(mm) <= 12) {
                    legDate = `${fullYear}-${mm}-${dd}`;
                 }
             }

             rawLegs.push({
                symbol,
                action,
                quantity: qty,
                price: precisePrice,
                date: legDate
             });
        } catch (e) {
             console.error("Error parsing zerodha match", e);
        }
    }
    
    // Reuse grouping logic
    const grouped = rawLegs.reduce((acc: any, leg) => {
      // Revert: Group only by Symbol
      const key = leg.symbol; 
      if (!acc[key]) acc[key] = [];
      acc[key].push(leg);
      return acc;
    }, {});

    Object.keys(grouped).forEach(key => {
      const legs = grouped[key];
      // Revert: Use global tradeDate
      const groupSymbol = legs[0].symbol;

      const buys = legs.filter((l: any) => l.action === 'B');
      const sells = legs.filter((l: any) => l.action === 'S');

      let totalBuyQty = buys.reduce((sum: number, l: any) => sum + l.quantity, 0);
      let totalSellQty = sells.reduce((sum: number, l: any) => sum + l.quantity, 0);

      if (totalBuyQty > 0 && totalSellQty > 0) {
        const matchedQty = Math.min(totalBuyQty, totalSellQty);
        
        const avgBuyPrice = buys.reduce((sum: number, l: any) => sum + (l.price * l.quantity), 0) / totalBuyQty;
        const avgSellPrice = sells.reduce((sum: number, l: any) => sum + (l.price * l.quantity), 0) / totalSellQty;

        let index = 'EQUITY';
        let isExpiry = false;

        if (groupSymbol.includes('NIFTY') || groupSymbol.includes('BANKNIFTY') || groupSymbol.includes('SENSEX') || groupSymbol.includes('FINNIFTY')) {
            if (groupSymbol.includes('BANKNIFTY')) index = 'BANKNIFTY';
            else if (groupSymbol.includes('SENSEX')) index = 'SENSEX';
            else if (groupSymbol.includes('FINNIFTY')) index = 'FINNIFTY';
            else index = 'NIFTY';
            isExpiry = true; 
        } else {
            index = 'EQUITY'; 
        }

        // Check Expiry: Global Date vs Extracted Symbol Date
        // Parsed leg.date is YYYY-MM-DD. tradeDate is DD/MM/YYYY. Need to align formats.
        // global tradeDate is like "31/12/2025"
        // leg.date is "2025-12-31"
        const [gD, gM, gY] = tradeDate.split('/');
        const globalIso = `${gY}-${gM}-${gD}`;
        const isExpirySameDay = legs[0].date === globalIso;

        trades.push({
          index,
          date: tradeDate, // Back to global date
          symbol: groupSymbol,
          quantity: matchedQty,
          entryPrice: avgBuyPrice,
          exitPrice: avgSellPrice,
          entryTime: '09:15', 
          exitTime: '15:30', 
          isExpiry: isExpirySameDay, // Logic: Trade Date == Expiry Date
          type: 'BUY' 
        });
      }
    });

    return trades;
  };

  const processZebuText = (text: string): ExtractedTrade[] => {
    const trades: ExtractedTrade[] = [];
    
    // Extract Trade Date - Usually format DD/MM/YYYY
    const dateMatch = text.match(/Trade Date\s*:\s*(\d{2}\/\d{2}\/\d{4})/i);
    const tradeDate = dateMatch ? dateMatch[1] : new Date().toLocaleDateString('en-GB');

    // 1. Derivative Segment Parsing
    // More flexible regex to handle exchange suffixes and different spacing
    const derivativeRegex = /(OPTIDX|OPTSTK|FUTIDX|FUTSTK)\s+([A-Z0-9]+)\s+([\w\d]+)\s+([\d.]+)\s+([CP]E)(?:-[\w]*)?\s+([BS])\s+(-?\d+)\s+([\d.]+)/gi;
    
    let match;
    const rawLegs: any[] = [];
    
    while ((match = derivativeRegex.exec(text)) !== null) {
      let legDate = tradeDate; // Default to global date
      try {
          const expiryStr = match[3]; // e.g., "06Jan2026"
          const parsedDate = new Date(expiryStr); // JS handles "06Jan2026" well
          if (!isNaN(parsedDate.getTime())) {
              // Format to YYYY-MM-DD
              const y = parsedDate.getFullYear();
              const m = String(parsedDate.getMonth() + 1).padStart(2, '0');
              const d = String(parsedDate.getDate()).padStart(2, '0');
              legDate = `${y}-${m}-${d}`;
          }
      } catch (e) { console.error("Date parse error", e); }

      rawLegs.push({
        type: match[1].toUpperCase(),
        symbol: match[2].toUpperCase(),
        expiry: match[3],
        strike: match[4],
        optionType: match[5].toUpperCase(),
        action: match[6].toUpperCase(),
        quantity: Math.abs(parseInt(match[7])),
        price: parseFloat(match[8]),
        date: legDate
      });
    }

    // 2. Equity Segment Parsing (Basic implementation)
    // Looking for ISIN followed by Symbol, then finding B or S and Qty/Price
    // This is trickier due to Zebu's layout, but let's try a heuristic
    const equityRegex = /(INE[A-Z0-9]{9})\s+([A-Z0-9]+)\s+(?:.*?\s+)?([BS])\s+(-?\d+)\s+([\d.]+)/gi;
    // Note: Zebu Equity table uses separate columns for BUY and SELL.
    // The text extraction might place the B or S indicator near the quantity.
    
    while ((match = equityRegex.exec(text)) !== null) {
      rawLegs.push({
        type: 'EQUITY',
        symbol: match[2].toUpperCase(),
        expiry: '',
        strike: '',
        optionType: '',
        action: match[3].toUpperCase(),
        quantity: Math.abs(parseInt(match[4])),
        price: parseFloat(match[5])
      });
    }

    // Grouping logic for round-trips
    const grouped = rawLegs.reduce((acc: any, leg) => {
      const key = leg.type === 'EQUITY' 
        ? `EQUITY-${leg.symbol}` 
        : `${leg.symbol}-${leg.expiry}-${leg.strike}-${leg.optionType}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(leg);
      return acc;
    }, {});

    Object.keys(grouped).forEach(key => {
      const legs = grouped[key];
      // Revert: Use global tradeDate
      
      const buys = legs.filter((l: any) => l.action === 'B');
      const sells = legs.filter((l: any) => l.action === 'S');

      let totalBuyQty = buys.reduce((sum: number, l: any) => sum + l.quantity, 0);
      let totalSellQty = sells.reduce((sum: number, l: any) => sum + l.quantity, 0);
      
      if (totalBuyQty > 0 && totalSellQty > 0) {
        const matchedQty = Math.min(totalBuyQty, totalSellQty);
        const avgBuyPrice = buys.reduce((sum: number, l: any) => sum + (l.price * l.quantity), 0) / totalBuyQty;
        const avgSellPrice = sells.reduce((sum: number, l: any) => sum + (l.price * l.quantity), 0) / totalSellQty;

        const firstLeg = legs[0];
        let index = 'NIFTY';
        if (firstLeg.symbol.includes('BANKNIFTY')) index = 'BANKNIFTY';
        else if (firstLeg.symbol.includes('SENSEX')) index = 'SENSEX';
        else if (firstLeg.symbol.includes('NIFTY') || firstLeg.symbol.includes('NIFTY50')) index = 'NIFTY';
        else index = 'NIFTY'; // Default for Stocks etc.

        // Check Expiry: Global Date vs Extracted Expiry Date
        // Zebu leg.date is already YYYY-MM-DD (extracted from Expiry string "06Jan2026")
        // Global tradeDate is DD/MM/YYYY
        // const [zD, zM, zY] = tradeDate.split('/');
        // const globalIsoZebu = `${zY}-${zM}-${zD}`;
        // But wait, leg.date in Zebu comes from `expiry: match[3]` parsing.
        
        let isExpirySameDay = false;
        if (firstLeg.date) { // This `date` field on the leg IS the parsed expiry date
             const [zD, zM, zY] = tradeDate.split('/');
             const globalIsoZebu = `${zY}-${zM}-${zD}`;
             isExpirySameDay = (firstLeg.date === globalIsoZebu);
        }

        trades.push({
          index,
          date: tradeDate, // Back to global date
          symbol: firstLeg.type === 'EQUITY' 
            ? firstLeg.symbol 
            : `${firstLeg.symbol} ${firstLeg.expiry} ${firstLeg.strike} ${firstLeg.optionType}`,
          quantity: matchedQty,
          entryPrice: avgBuyPrice,
          exitPrice: avgSellPrice,
          entryTime: '09:15',
          exitTime: '15:30',
          isExpiry: isExpirySameDay, // Logic: Trade Date == Expiry Date
          type: 'BUY'
        });
      }
    });

    return trades;
  };

  const handleSave = async () => {
    if (extractedTrades.length === 0) return;
    
    setIsSaving(true);
    let successCount = 0;
    
    try {
      for (const trade of extractedTrades) {
        // Format date for backend
        const [day, month, year] = trade.date.split('/');
        const formattedDate = `${year}-${month}-${day}`;

        if (!user?.uid) {
            toast.error("User not authenticated.");
            return;
        }

        await addDocument('trades', {
            index: trade.index,
            date: formattedDate,
            entryPrice: trade.entryPrice,
            exitPrice: trade.exitPrice,
            quantity: trade.quantity,
            isExpiry: trade.isExpiry,
            entryTime: trade.entryTime,
            exitTime: trade.exitTime
        }, user.uid);

        successCount++;
      }

      toast.success(`Successfully saved ${successCount} trades!`);
      setExtractedTrades([]);
    } catch (error) {
      console.error('Error saving trades:', error);
      toast.error('Failed to save some trades');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExpiryToggle = (index: number) => {
    setExtractedTrades(prev => prev.map((trade, i) => 
      i === index ? { ...trade, isExpiry: !trade.isExpiry } : trade
    ));
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#1b2559] mb-2">Bulk Trade Upload</h1>
        <p className="text-[#a3aed0]">Upload your Kite Contract Note PDF to automatically import trades.</p>
      </div>

      <div className="mb-6 flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <label className="flex items-center gap-2 cursor-pointer select-none">
            <input 
                type="checkbox" 
                checked={isPasswordProtected}
                onChange={(e) => setIsPasswordProtected(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300 text-[#4318ff] focus:ring-[#4318ff]"
            />
            <span className="text-sm font-medium text-[#1b2559]">File is Password Protected</span>
        </label>
        
        {isPasswordProtected && (
            <input 
                type="password" 
                placeholder="Enter PDF Password"
                value={pdfPassword}
                onChange={(e) => setPdfPassword(e.target.value)}
                className="flex-1 px-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-[#4318ff] transition-all"
            />
        )}
      </div>

      <div 
        className={`relative border-2 border-dashed rounded-2xl p-12 transition-all flex flex-col items-center justify-center text-center
          ${isDragging ? 'border-[#4318ff] bg-[#4318ff]/5' : 'border-gray-200 bg-white'}
          ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-[#4318ff]'}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isLoading && fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          className="hidden" 
          accept=".pdf"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        
        {isLoading ? (
          <Loader2 className="h-12 w-12 text-[#4318ff] animate-spin mb-4" />
        ) : (
          <Upload className="h-12 w-12 text-[#4318ff] mb-4" />
        )}
        
        <p className="text-lg font-medium text-[#1b2559] mb-1">
          {isLoading ? 'Processing PDF...' : 'Click or drag PDF to upload'}
        </p>
        <p className="text-sm text-[#a3aed0]">Zebu Contract Note PDF only</p>
      </div>

      {extractedTrades.length > 0 && (
        <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-[#1b2559] flex items-center gap-2">
                <FileText size={20} className="text-[#4318ff]" />
                Extracted Trades ({extractedTrades.length})
              </h2>
              <p className="text-xs text-[#a3aed0] mt-1">Matched round-trip trades only</p>
            </div>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 bg-gradient-to-tr from-[#4318ff] to-[#868CFF] text-white px-6 py-2 rounded-xl font-bold hover:shadow-lg hover:shadow-blue-500/20 transition-all disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              Save All to DB
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#f4f7fe]">
                <tr>
                  <th className="px-6 py-4 text-xs font-bold text-[#a3aed0] uppercase tracking-wider">Index</th>
                  <th className="px-6 py-4 text-xs font-bold text-[#a3aed0] uppercase tracking-wider">Symbol</th>
                  <th className="px-6 py-4 text-xs font-bold text-[#a3aed0] uppercase tracking-wider">Qty</th>
                  <th className="px-6 py-4 text-xs font-bold text-[#a3aed0] uppercase tracking-wider">Entry</th>
                  <th className="px-6 py-4 text-xs font-bold text-[#a3aed0] uppercase tracking-wider">Exit</th>
                  <th className="px-6 py-4 text-xs font-bold text-[#a3aed0] uppercase tracking-wider text-center">Expiry?</th>
                  <th className="px-6 py-4 text-xs font-bold text-[#a3aed0] uppercase tracking-wider">P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {extractedTrades.map((trade, idx) => {
                  const pnl = (trade.exitPrice - trade.entryPrice) * trade.quantity;
                  return (
                    <tr key={idx} className="hover:bg-[#f4f7fe]/50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded-md bg-[#4318ff]/10 text-[#4318ff] text-xs font-bold">
                          {trade.index}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-[#1b2559] font-medium">{trade.symbol}</td>
                      <td className="px-6 py-4 text-sm text-[#1b2559]">{trade.quantity}</td>
                      <td className="px-6 py-4 text-sm text-[#1b2559]">₹{trade.entryPrice.toFixed(2)}</td>
                      <td className="px-6 py-4 text-sm text-[#1b2559]">₹{trade.exitPrice.toFixed(2)}</td>
                      <td className="px-6 py-4 text-center">
                          <label className="inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox"
                                checked={trade.isExpiry}
                                onChange={() => handleExpiryToggle(idx)} 
                                className="form-checkbox h-4 w-4 text-[#4318ff] rounded border-gray-300 focus:ring-[#4318ff] cursor-pointer"
                            />
                          </label>
                      </td>
                      <td className={`px-6 py-4 text-sm font-bold ${pnl >= 0 ? 'text-[#05cd99]' : 'text-red-500'}`}>
                        {pnl >= 0 ? '+' : ''}₹{pnl.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkUploadPage;
