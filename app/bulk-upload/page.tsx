"use client";

import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2, Save } from 'lucide-react';
import { toast } from 'react-hot-toast';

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
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [extractedTrades, setExtractedTrades] = useState<ExtractedTrade[]>([]);
  const [isSaving, setIsSaving] = useState(false);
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
      const loadingTask = pdfjs.getDocument({ data });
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

      const trades = processZebuText(fullText);
      setExtractedTrades(trades);
      
      if (trades.length === 0) {
        toast.error('No trades found in the PDF. Please ensure it is a Zebu Contract Note.');
      } else {
        toast.success(`Extracted ${trades.length} trades!`);
      }
    } catch (error) {
      console.error('Error parsing PDF:', error);
      toast.error('Failed to parse PDF');
    } finally {
      setIsLoading(false);
    }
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
      rawLegs.push({
        type: match[1].toUpperCase(),
        symbol: match[2].toUpperCase(),
        expiry: match[3],
        strike: match[4],
        optionType: match[5].toUpperCase(),
        action: match[6].toUpperCase(),
        quantity: Math.abs(parseInt(match[7])),
        price: parseFloat(match[8])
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

        trades.push({
          index,
          date: tradeDate,
          symbol: firstLeg.type === 'EQUITY' 
            ? firstLeg.symbol 
            : `${firstLeg.symbol} ${firstLeg.expiry} ${firstLeg.strike} ${firstLeg.optionType}`,
          quantity: matchedQty,
          entryPrice: avgBuyPrice,
          exitPrice: avgSellPrice,
          entryTime: '09:15',
          exitTime: '15:30',
          isExpiry: firstLeg.expiry ? (tradeDate.includes(firstLeg.expiry.substring(0, 2)) && tradeDate.includes(firstLeg.expiry.substring(2, 5))) : false,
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

        const response = await fetch('/api/trades', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            index: trade.index,
            date: formattedDate,
            entryPrice: trade.entryPrice,
            exitPrice: trade.exitPrice,
            quantity: trade.quantity,
            isExpiry: trade.isExpiry,
            entryTime: trade.entryTime,
            exitTime: trade.exitTime
          }),
        });

        if (response.ok) {
          successCount++;
        }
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

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[#1b2559] mb-2">Bulk Trade Upload</h1>
        <p className="text-[#a3aed0]">Upload your Zebu Contract Note PDF to automatically import trades.</p>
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
                      <td className={`px-6 py-4 text-sm font-bold ${pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {pnl >= 0 ? '+' : ''}{pnl.toFixed(2)}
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
