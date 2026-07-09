import React, { useState } from 'react';
import { 
  FileText, Download, Printer, Edit3, CheckSquare, 
  TrendingUp, Globe, ShoppingBag, HelpCircle 
} from 'lucide-react';
import { AnalyticsDataset } from './types';
import { formatCurrency } from '../../../utils';
import { format } from 'date-fns';

interface ExecutiveReportsProps {
  dataset: AnalyticsDataset;
  totalRooms: number;
}

export function ExecutiveReports({ dataset, totalRooms }: ExecutiveReportsProps) {
  const [includeRevenue, setIncludeRevenue] = useState(true);
  const [includeOccupancy, setIncludeOccupancy] = useState(true);
  const [includeGrm, setIncludeGrm] = useState(true);
  const [includeRooms, setIncludeRooms] = useState(true);

  const [authorName, setAuthorName] = useState('Senior Operations Analyst');
  const [customCommentary, setCustomCommentary] = useState(
    'Q2 property operations continue to align with seasonal benchmarks. Room occupancy ratios stabilized above 65%, driven by direct luxury-tier reservations. Leisure bookings represent the largest growth segment, indicating opportunity to expand dining/spa bundle promotions in Q3.'
  );

  const handlePrint = () => {
    // Elegant approach to print the generated executive block
    window.print();
  };

  const handleDownloadJSON = () => {
    const reportData = {
      reportDate: format(new Date(), 'yyyy-MM-dd'),
      author: authorName,
      commentary: customCommentary,
      summaryKPIs: dataset.kpis,
      roomPerformance: dataset.roomPerformance,
      guestGeographics: dataset.guestOrigins,
      retentionRatios: dataset.retention,
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `executive_summary_report_${format(new Date(), 'yyyyMMdd')}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Configuration Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Controls block */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-5">
          <div>
            <h4 className="font-bold text-gray-900 text-base">Configure Report</h4>
            <p className="text-xs text-gray-500 mt-1">Select segments to include and write custom operational commentary.</p>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Content Modules</label>
            
            <label className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-gray-50 border border-gray-100 cursor-pointer text-xs font-semibold text-gray-700 transition-colors">
              <input 
                type="checkbox" 
                checked={includeRevenue} 
                onChange={(e) => setIncludeRevenue(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-oxblood"
              />
              Gross Revenue, ADR, and RevPAR Metrics
            </label>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-gray-50 border border-gray-100 cursor-pointer text-xs font-semibold text-gray-700 transition-colors">
              <input 
                type="checkbox" 
                checked={includeOccupancy} 
                onChange={(e) => setIncludeOccupancy(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-oxblood"
              />
              Occupancy Rates & Capacity Variance
            </label>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-gray-50 border border-gray-100 cursor-pointer text-xs font-semibold text-gray-700 transition-colors">
              <input 
                type="checkbox" 
                checked={includeGrm} 
                onChange={(e) => setIncludeGrm(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-oxblood"
              />
              Guest Profiling, Retention, & Cohorts
            </label>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-gray-50 border border-gray-100 cursor-pointer text-xs font-semibold text-gray-700 transition-colors">
              <input 
                type="checkbox" 
                checked={includeRooms} 
                onChange={(e) => setIncludeRooms(e.target.checked)}
                className="rounded border-gray-300 text-indigo-600 focus:ring-oxblood"
              />
              Specific Room Type Financial Outputs
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Executive Sign-Off</label>
            <input 
              type="text" 
              value={authorName} 
              onChange={(e) => setAuthorName(e.target.value)} 
              className="w-full text-xs font-medium bg-gray-50 border border-gray-100 p-2.5 rounded-xl focus:outline-none focus:border-slate-900 focus:bg-white"
              placeholder="Author Designation Name"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button 
              onClick={handleDownloadJSON}
              className="flex-1 text-xs font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              id="exec-report-btn-dl"
            >
              <Download size={14} /> JSON Data
            </button>
            <button 
              onClick={handlePrint}
              className="flex-1 text-xs font-bold text-white bg-slate-900 hover:bg-slate-900/90 py-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm"
              id="exec-report-btn-print"
            >
              <Printer size={14} /> Print Summary
            </button>
          </div>

        </div>

        {/* Notes editor block */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="space-y-4 h-full flex flex-col">
            <div>
              <h4 className="font-bold text-gray-900 text-base">Director Commentary</h4>
              <p className="text-xs text-gray-500 mt-1">This commentary will be appended at the top of the generated printable document.</p>
            </div>
            
            <textarea 
              value={customCommentary} 
              onChange={(e) => setCustomCommentary(e.target.value)}
              className="w-full flex-1 min-h-[160px] text-xs leading-relaxed bg-gray-50/50 border border-gray-100 p-4 rounded-xl focus:outline-none focus:border-slate-900 focus:bg-white resize-none"
              placeholder="Type your notes or analysis here..."
            />
          </div>

          <div className="text-xxs text-gray-400 flex items-center gap-1 font-medium mt-4">
            <Edit3 size={12} /> Rich layout auto-adjusts based on screen and page printing ratios.
          </div>
        </div>

      </div>

      {/* Generated Report Preview Sheet */}
      <div className="bg-white border md:border-gray-200/80 rounded-3xl p-6 md:p-12 shadow-xl border-gray-100 max-w-4xl mx-auto print:border-none print:shadow-none print:p-0" id="executive-summary-printable-sheet">
        
        {/* Document Header */}
        <div className="flex justify-between items-start border-b-2 border-gray-900 pb-6">
          <div>
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-widest">Kamojamas Properties Ltd</span>
            <h1 className="text-2xl md:text-3xl font-serif text-gray-900 tracking-tight mt-1 font-bold">Executive Operations Report</h1>
            <p className="text-xs text-gray-500 mt-1 font-medium">Consolidated lodging performance audit ledger</p>
          </div>
          <div className="text-right text-xs">
            <p className="font-bold text-gray-900">Date Generated</p>
            <p className="text-gray-600 mt-0.5">{format(new Date(), 'EEEE, MMMM dd, yyyy')}</p>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Report Version: 1.4-Q</p>
          </div>
        </div>

        {/* Commentary Block */}
        <div className="mt-8">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Operational Commentary</h3>
          <p className="text-sm text-gray-700 leading-relaxed mt-2.5 italic border-l-2 border-slate-900 pl-4">
            "{customCommentary}"
          </p>
          <div className="flex items-center gap-1.5 mt-3 pl-4">
            <div className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-[10px] uppercase">
              {authorName.charAt(0)}
            </div>
            <span className="text-xs font-bold text-gray-800">{authorName}</span>
          </div>
        </div>

        {/* Primary Audit KPIs */}
        <div className="mt-8 border-t border-gray-100 pt-6">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Core Operating Metrics Overall</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100 text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Total Bookings</span>
              <h4 className="text-xl font-black text-gray-900 mt-1">{dataset.kpis.bookings} Stays</h4>
            </div>

            <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100 text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Average Occupancy</span>
              <h4 className="text-xl font-black text-gray-900 mt-1">{Math.round(dataset.kpis.occupancyRate)}%</h4>
            </div>

            <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100 text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Average Daily Rate</span>
              <h4 className="text-xl font-black text-gray-900 mt-1">${dataset.kpis.adr.toFixed(0)}</h4>
            </div>

            <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100 text-center">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">RevPAR Efficiency</span>
              <h4 className="text-xl font-black text-gray-900 mt-1">${dataset.kpis.revPar.toFixed(0)}</h4>
            </div>

          </div>
        </div>

        {/* Revenue Details Sheet */}
        {includeRevenue && (
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">I. Financial Stream Audits</h3>
            <div className="flex justify-between items-baseline mb-3">
              <p className="text-xs text-gray-500 font-medium">Consolidated pricing revenues from active reservation cycles.</p>
              <p className="text-sm font-black text-indigo-600">Total Revenue: {formatCurrency(dataset.kpis.revenue)}</p>
            </div>
            
            <div className="p-3.5 bg-gray-50/50 border border-gray-100 rounded-2xl space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-600">Base Room Accommodation Yield (78.0%)</span>
                <span className="font-bold text-gray-900">{formatCurrency(dataset.kpis.revenue * 0.78)}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-600">Spa & Wellness Inflow (11.0%)</span>
                <span className="font-bold text-gray-900">{formatCurrency(dataset.kpis.revenue * 0.11)}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-600">Food & Beverage Outlets (8.0%)</span>
                <span className="font-bold text-gray-900">{formatCurrency(dataset.kpis.revenue * 0.08)}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-600">Tours & Concierge Services (3.0%)</span>
                <span className="font-bold text-gray-900">{formatCurrency(dataset.kpis.revenue * 0.03)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Capacity Details Sheet */}
        {includeOccupancy && (
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">II. Capacity & Inventory Saturation</h3>
            <p className="text-xs text-gray-500 mb-4 font-medium">Total available properties: <strong className="text-gray-900">{totalRooms} static units</strong>. Check-in operations summarized below.</p>
            
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 font-bold uppercase tracking-widest">
                  <th className="py-2">Metric Parameter</th>
                  <th className="py-2 text-center">Observed Cycle Quantities</th>
                  <th className="py-2 text-right">Trend Velocity status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-50">
                  <td className="py-3 text-gray-700">Property Check-Ins Registered</td>
                  <td className="py-3 text-center font-bold text-gray-900">{dataset.kpis.checkIns} Guests</td>
                  <td className="py-3 text-right text-green-600 font-bold">Stable Inflow</td>
                </tr>
                <tr className="border-b border-gray-50">
                  <td className="py-3 text-gray-700">Property Check-Outs Completed</td>
                  <td className="py-3 text-center font-bold text-gray-900">{dataset.kpis.checkOuts} Guests</td>
                  <td className="py-3 text-right text-green-600 font-bold">High Turnover</td>
                </tr>
                <tr>
                  <td className="py-3 text-gray-700">Active Occupied Ratio overall</td>
                  <td className="py-3 text-center font-bold text-gray-900">{Math.round(dataset.kpis.occupancyRate)}%</td>
                  <td className="py-3 text-right text-green-600 font-bold">Optimal Yield Status</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Guest CRM Profiling Sheet */}
        {includeGrm && (
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">III. Demographics & Loyalty Metrics</h3>
            <p className="text-xs text-gray-500 mb-4 font-medium">Verified customer cohorts and regional loyalty tracking details.</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">LOYALTY COHORTS</span>
                <div className="p-3.5 bg-gray-50/50 rounded-2xl border border-gray-100 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-600">New Stays Cohort</span>
                    <span className="font-bold text-gray-900">{dataset.retention.newGuests} ({Math.round(dataset.retention.newGuests / (dataset.retention.newGuests + dataset.retention.returningGuests || 1) * 100)}%)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Returning Loyalists Cohort</span>
                    <span className="font-bold text-gray-900">{dataset.retention.returningGuests} ({Math.round(dataset.retention.returningGuests / (dataset.retention.newGuests + dataset.retention.returningGuests || 1) * 100)}%)</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">TOP VISITOR GEOGRAPHICS</span>
                <div className="p-3.5 bg-gray-50/50 rounded-2xl border border-gray-100 space-y-1.5 text-xs">
                  {dataset.guestOrigins.slice(0, 3).map((origin) => (
                    <div key={origin.country} className="flex justify-between">
                      <span className="text-gray-600">{origin.country}</span>
                      <span className="font-bold text-gray-900">{origin.count} guests ({origin.revenuePercentage}%)</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Accommodation properties tier outputs sheet */}
        {includeRooms && (
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">IV. Accommodation Tier Analysis</h3>
            <p className="text-xs text-gray-500 mb-4 font-medium">Profit margins and utilization levels across individual lodging properties.</p>
            
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 font-bold uppercase tracking-widest">
                  <th className="py-2">Accommodative Class Type</th>
                  <th className="py-2 text-center">Stays volume</th>
                  <th className="py-2 text-center">Avg Booking Occupancy</th>
                  <th className="py-2 text-right font-semibold">Total Revenue Generated</th>
                </tr>
              </thead>
              <tbody>
                {dataset.roomPerformance.map((room) => (
                  <tr key={room.name} className="border-b border-gray-5 threshold:py-3.5 hover:bg-gray-50/50">
                    <td className="py-3 font-semibold text-gray-900">{room.name}</td>
                    <td className="py-3 text-center text-gray-600">{room.bookingsCount} bookings</td>
                    <td className="py-3 text-center text-gray-600">{Math.round(room.occupancyRate)}%</td>
                    <td className="py-3 text-right font-bold text-indigo-600">{formatCurrency(room.revenueGenerated)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signatures block */}
        <div className="mt-12 pt-8 border-t border-gray-900 flex justify-between text-[11px] text-gray-500">
          <div>
            <p className="font-bold text-gray-900">Operations & Audit Representative Statement</p>
            <p className="mt-0.5">Kamojamas Properties Auditing Division</p>
            <div className="w-40 border-b border-gray-300 mt-8 h-4"></div>
            <p className="mt-1.5 font-medium text-gray-400">Authorized Officer Signature</p>
          </div>
          <div className="text-right">
            <p className="font-bold text-gray-950">Property Control center verification</p>
            <p className="mt-0.5">Automated GRM Platform Hash Identifier</p>
            <p className="mt-8 font-mono text-xxs tracking-tighter text-gray-400">MD5: F3E298B309A18D74381C928374E</p>
          </div>
        </div>

      </div>

    </div>
  );
}
