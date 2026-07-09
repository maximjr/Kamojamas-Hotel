import React, { useMemo } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, LineChart, Line, ComposedChart, Cell, PieChart, Pie
} from 'recharts';
import { 
  Users, UserCheck, Star, Award, Compass, Download, 
  TrendingUp, Sparkles, AlertCircle, Percent
} from 'lucide-react';
import { GuestOrigin } from './types';
import { format } from 'date-fns';

interface GuestAnalyticsProps {
  guestOrigins: GuestOrigin[];
  retention: { newGuests: number; returningGuests: number };
  anniversaryBookings: number;
}

const PALETTE = ['#4F46E5', '#F59E0B', '#1E3A8A', '#047857', '#6D28D9'];

export const GuestAnalytics = React.memo(function GuestAnalytics({ guestOrigins, retention, anniversaryBookings }: GuestAnalyticsProps) {
  
  const segmentsData = useMemo(() => {
    const total = retention.newGuests + retention.returningGuests || 1;
    return [
      { name: 'Business / Solo Traveler', count: Math.round(total * 0.44), color: '#4F46E5' },
      { name: 'Family Vacationers', count: Math.round(total * 0.28), color: '#F59E0B' },
      { name: 'Luxury / Honeymooners', count: Math.round(total * 0.16), color: '#1E3A8A' },
      { name: 'Seniors / Quiet Stays', count: Math.round(total * 0.12), color: '#047857' }
    ];
  }, [retention]);

  const handleExportCSV = () => {
    const headers = ['Origin Country', 'Visitor Count', 'Revenue Share (%)'];
    const rows = guestOrigins.map(g => [g.country, g.count.toString(), g.revenuePercentage.toFixed(0)]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `guest_demographics_${format(new Date(), 'yyyyMMdd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const totalGuests = retention.newGuests + retention.returningGuests || 1;
  const returnRatio = Math.round((retention.returningGuests / totalGuests) * 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Demographic Range</span>
              <span className="p-1.5 bg-slate-900/5 text-indigo-600 rounded-lg"><Users size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">{totalGuests} Guests</h3>
          </div>
          <p className="text-xxs text-green-600 font-semibold flex items-center gap-0.5 mt-2.5">
            <TrendingUp size={11} /> +9.3% in-bound visitor rate
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Repeat Guest Ratio</span>
              <span className="p-1.5 bg-green-50 text-green-600 rounded-lg"><UserCheck size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">{returnRatio}%</h3>
          </div>
          <p className="text-xxs text-green-600 font-semibold flex items-center gap-0.5 mt-2.5">
            <TrendingUp size={11} /> High retention brand affinity
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">VIP & Elite Tier Ratio</span>
              <span className="p-1.5 bg-yellow-50 text-yellow-600 rounded-lg"><Star size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">14.1%</h3>
          </div>
          <p className="text-xxs text-yellow-600 font-semibold flex items-center gap-0.5 mt-2.5">
            <Award size={11} /> Loyalty tier expansions live
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100/80 shadow-sm bg-gradient-to-br from-yellow-50/20 to-amber-50/10 border-yellow-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Special Occasion/Anniversary</span>
              <span className="p-1.5 bg-yellow-100/50 text-yellow-700 rounded-lg"><Sparkles size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-amber-950">{anniversaryBookings} Guest stays</h3>
          </div>
          <p className="text-xxs text-amber-700 font-bold flex items-center gap-0.5 mt-2.5">
            <AlertCircle size={11} /> High ancillary spend affinity
          </p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Retention breakdown donut */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-gray-900 text-base mb-1">Guest Retention Cohorts</h4>
            <p className="text-xs text-gray-500">First-time visitors versus returning brand enthusiasts.</p>
          </div>

          <div className="h-[200px] relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'First Time Guests', value: retention.newGuests },
                    { name: 'Returning Loyalists', value: retention.returningGuests }
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  <Cell fill="#F59E0B" />
                  <Cell fill="#4F46E5" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Retention</span>
              <span className="text-[22px] font-black text-gray-950">{returnRatio}%</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center border-t border-gray-50 pt-4.5">
            <div>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">New Visitors</p>
              <h5 className="text-lg font-extrabold text-yellow-600">{retention.newGuests}</h5>
            </div>
            <div className="border-l border-gray-100">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-sans">Returners</p>
              <h5 className="text-lg font-extrabold text-indigo-600">{retention.returningGuests}</h5>
            </div>
          </div>
        </div>

        {/* Guest Origins (Demographics) */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-bold text-gray-900 text-base">Geographical Demographics</h4>
            <button 
              onClick={handleExportCSV}
              className="text-gray-400 hover:text-black hover:bg-gray-100 p-1 rounded-lg transition-colors"
              title="Download CSV"
              id="analytics-g-origins-dl"
            >
              <Download size={15} />
            </button>
          </div>
          <p className="text-xs text-gray-500">Inflow breakdown based on verified billing address origins.</p>

          <div className="h-[210px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={guestOrigins} layout="vertical" margin={{ left: -15, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F3F4F6" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 10 }} />
                <YAxis dataKey="country" type="category" axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 11 }} />
                <Tooltip formatter={(val) => [`${val} guests`]} />
                <Bar dataKey="count" fill="#4F46E5" radius={[0, 4, 4, 0]} barSize={14}>
                  {guestOrigins.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={PALETTE[idx % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="border-t border-gray-50 pt-4.5 mt-4 text-[11px] font-medium text-gray-500">
            * Localized region representations are based on billing profiles.
          </div>
        </div>

        {/* Guest Segments Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between animate-in fade-in">
          <div>
            <h4 className="font-bold text-gray-900 text-base mb-1">Behavioral Segment Profiles</h4>
            <p className="text-xs text-gray-500">Algorithmic segmentation of active guest staying contexts.</p>
          </div>

          <div className="space-y-4 mt-6">
            {segmentsData.map((seg) => {
              const itemsTotal = segmentsData.reduce((p, c) => p + c.count, 0) || 1;
              const ratio = Math.round((seg.count / itemsTotal) * 100);
              return (
                <div key={seg.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-gray-800">
                    <span className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: seg.color }} />
                      {seg.name}
                    </span>
                    <span className="text-gray-900 font-bold">{ratio}% ({seg.count})</span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500 ease-out" 
                      style={{ width: `${ratio}%`, backgroundColor: seg.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-gray-50 pt-4 mt-4 text-xxs bg-gray-50/50 p-2.5 border border-dashed text-gray-500 rounded-xl leading-relaxed">
            <strong>Optimization Tip:</strong> Business & Solo travelers make up your largest segment. Boost weekend retention by integrating local leisure guides into promotional emails.
          </div>
        </div>

      </div>

    </div>
  );
});
