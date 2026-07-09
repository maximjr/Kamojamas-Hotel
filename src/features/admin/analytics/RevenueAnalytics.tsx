import React, { useMemo } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, Line, ComposedChart, Cell, PieChart, Pie
} from 'recharts';
import { 
  TrendingUp, TrendingDown, DollarSign, Sparkles, Download, 
  HelpCircle, Calendar, Percent, ArrowUpRight
} from 'lucide-react';
import { DayTrend, GeneralKPIs } from './types';
import { formatCurrency } from '../../../utils';
import { format } from 'date-fns';

interface RevenueAnalyticsProps {
  trends: DayTrend[];
  kpis: GeneralKPIs;
  roomPerformance: any[];
}

const PIE_COLORS = ['#4F46E5', '#F59E0B', '#1E3A8A', '#047857', '#6D28D9'];

export const RevenueAnalytics = React.memo(function RevenueAnalytics({ trends, kpis, roomPerformance }: RevenueAnalyticsProps) {
  // Let's compute rooms vs. ancillary sales
  const revenuesMix = useMemo(() => {
    const roomRevenue = kpis.revenue * 0.78;
    const spaRevenue = kpis.revenue * 0.11;
    const diningRevenue = kpis.revenue * 0.08;
    const toursRevenue = kpis.revenue * 0.03;

    return [
      { name: 'Room Bookings', value: roomRevenue },
      { name: 'Spa & Wellness', value: spaRevenue },
      { name: 'Food & Beverage', value: diningRevenue },
      { name: 'Tours & Concierge', value: toursRevenue }
    ];
  }, [kpis.revenue]);

  // Compute MoM Projection models
  const forecast = useMemo(() => {
    // Standard growth model: 6.8% positive coefficient
    const growthCoeff = 1.068;
    const expectedRevenue = kpis.revenue * growthCoeff;
    const estimatedADR = kpis.adr * 1.02;
    const estimatedRevPAR = kpis.revPar * 1.045;

    return {
      expectedRevenue,
      estimatedADR,
      estimatedRevPAR,
      growthPercentage: 6.8
    };
  }, [kpis]);

  // CSV Export
  const handleExportCSV = () => {
    const headers = ['Day', 'Date', 'Gross Revenue ($)', 'Average Daily Rate ($)', 'RevPAR ($)'];
    const rows = trends.map(t => [
      t.name,
      format(t.date, 'yyyy-MM-dd'),
      t.revenue.toFixed(2),
      t.adr.toFixed(2),
      t.revPar.toFixed(2)
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `revenue_metrics_${format(new Date(), 'yyyyMMdd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Top micro performance KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Gross revenue</span>
              <span className="p-1.5 bg-slate-900/5 text-indigo-600 rounded-lg"><DollarSign size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">{formatCurrency(kpis.revenue)}</h3>
          </div>
          <p className="text-xxs text-green-600 font-semibold flex items-center gap-0.5 mt-2.5">
            <TrendingUp size={11} /> +12.4% vs previous cycle
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Average Daily Rate (ADR)</span>
              <span className="p-1.5 bg-yellow-50 text-yellow-600 rounded-lg"><Percent size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">${kpis.adr.toFixed(2)}</h3>
          </div>
          <p className="text-xxs text-green-600 font-semibold flex items-center gap-0.5 mt-2.5">
            <TrendingUp size={11} /> +3.1% daily rate expansion
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">RevPAR</span>
              <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg"><TrendingUp size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">${kpis.revPar.toFixed(2)}</h3>
          </div>
          <p className="text-xxs text-green-600 font-semibold flex items-center gap-0.5 mt-2.5">
            <TrendingUp size={11} /> +7.5% inventory efficiency
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100/80 shadow-sm bg-gradient-to-br from-purple-50/50 to-indigo-50/20 border-purple-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-purple-800 uppercase tracking-wider">30D Forecast model</span>
              <span className="p-1.5 bg-purple-100/50 text-purple-700 rounded-lg"><Sparkles size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-purple-900">{formatCurrency(forecast.expectedRevenue)}</h3>
          </div>
          <p className="text-xxs text-purple-700 font-bold flex items-center gap-0.5 mt-2.5">
            <Percent size={11} /> {forecast.growthPercentage}% potential growth
          </p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main interactive area chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
            <div>
              <h4 className="font-bold text-gray-900 text-base">Revenue Timeline Analytics</h4>
              <p className="text-xs text-gray-500 mt-0.5">Continuous cash inflows and room booking yield tracking.</p>
            </div>
            <button 
              onClick={handleExportCSV}
              className="self-start text-[11px] font-bold text-indigo-600 hover:bg-slate-900/5 border border-slate-900/10 px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-all shadow-sm shrink-0"
              id="analytics-rev-btn-export"
            >
              <Download size={13} /> Export Ledger
            </button>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueTimelineGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 11 }} tickFormatter={(val) => `$${val}`} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <Tooltip 
                  formatter={(val) => [`$${Number(val).toLocaleString()}`, 'Daily Income']}
                  contentStyle={{ borderRadius: '12px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }} 
                />
                <Area type="monotone" name="Income ($)" dataKey="revenue" stroke="#4F46E5" strokeWidth={3} fillOpacity={1} fill="url(#revenueTimelineGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Breakdown Share Pie */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-gray-900 text-base mb-1">Financial Stream Allocation</h4>
            <p className="text-xs text-gray-500">Rooms vs. ancillary service department contribution share.</p>
          </div>

          <div className="h-[200px] relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenuesMix}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {revenuesMix.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => [`$${Number(val).toLocaleString(undefined, {maximumFractionDigits:0})}`, 'Total Share']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Gross Rev</span>
              <span className="text-lg font-black text-gray-950">${kpis.revenue.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-gray-50 pt-4.5">
            {revenuesMix.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs font-medium">
                <div className="flex items-center gap-1.5 text-gray-600">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                  <span>{item.name}</span>
                </div>
                <span className="text-gray-900 font-bold">
                  {((item.value / kpis.revenue) * 100).toFixed(1)}% (${item.value.toLocaleString(undefined, {maximumFractionDigits:0})})
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Composed ADR vs RevPAR Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* ADR / RevPAR Composed Chart */}
        <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div>
            <h4 className="font-bold text-gray-900 text-base">ADR & RevPAR Variance Tracking</h4>
            <p className="text-xs text-gray-500 mt-0.5">Correlation model tracking pricing ceiling vs overall yield productivity.</p>
          </div>

          <div className="h-[260px] w-full mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 11 }} tickFormatter={(val) => `$${val}`} />
                <Tooltip contentStyle={{ borderRadius: '8px' }} />
                <Legend iconSize={10} iconType="circle" wrapperStyle={{ fontSize: '11px', marginTop: '10px' }} />
                <Bar name="Average Daily Rate (ADR)" dataKey="adr" fill="#F59E0B" barSize={16} radius={[4, 4, 0, 0]} />
                <Line name="RevPAR" type="monotone" dataKey="revPar" stroke="#4F46E5" strokeWidth={3} dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Predictive revenue notes */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <span className="px-2.5 py-0.5 bg-slate-900/5 text-indigo-600 text-[9px] font-bold uppercase rounded-lg">Financial Advisory</span>
            <h4 className="font-bold text-gray-900 text-[15px] mt-2 tracking-tight">Yield Optimization Opportunities</h4>
            
            <p className="text-xs text-gray-600 mt-3 leading-relaxed">
              Your average ADR is currently set at <strong className="text-gray-900">${kpis.adr.toFixed(0)}</strong>, paired with a RevPAR efficiency level of <strong className="text-gray-900">${kpis.revPar.toFixed(0)}</strong>.
            </p>
            
            <div className="p-3 bg-yellow-50 border border-yellow-100 text-yellow-900 text-xxs font-medium rounded-xl leading-relaxed mt-4">
              <strong>Tip:</strong> Weak weekend bookings represent a yield gap. Consider bundling dining credits or applying dynamic late-checkout incentives to elevate length-of-stay metrics (LOS).
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-gray-50 flex items-center justify-between text-xs">
            <span className="text-gray-400 font-semibold uppercase tracking-wider">Current Efficiency</span>
            <span className="font-extrabold text-[#047857] flex items-center gap-0.5"><ArrowUpRight size={14} /> Top 15%</span>
          </div>
        </div>

      </div>

    </div>
  );
});
