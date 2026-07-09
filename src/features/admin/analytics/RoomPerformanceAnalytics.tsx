import React, { useMemo } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar, LineChart, Line, ComposedChart, Cell, PieChart, Pie
} from 'recharts';
import { 
  Home, BedDouble, Star, Download, TrendingUp, Sparkles, AlertCircle, Percent
} from 'lucide-react';
import { RoomPerformance } from './types';
import { formatCurrency } from '../../../utils';
import { format } from 'date-fns';

interface RoomPerformanceAnalyticsProps {
  roomPerformance: RoomPerformance[];
}

const BAR_COLORS = ['#4F46E5', '#F59E0B', '#1E3A8A', '#047857', '#6D28D9'];

export const RoomPerformanceAnalytics = React.memo(function RoomPerformanceAnalytics({ roomPerformance }: RoomPerformanceAnalyticsProps) {
  
  const formattedDataForGraph = useMemo(() => {
    return roomPerformance.map(rp => ({
      name: rp.name,
      bookings: rp.bookingsCount,
      revenue: rp.revenueGenerated,
      occupancy: rp.occupancyRate,
      adr: rp.adr,
      revPar: rp.revPar
    }));
  }, [roomPerformance]);

  const bestPerfRoom = useMemo(() => {
    if (roomPerformance.length === 0) return { name: "N/A", revenueGenerated: 0 };
    return roomPerformance.reduce((prev, curr) => 
      prev.revenueGenerated > curr.revenueGenerated ? prev : curr
    );
  }, [roomPerformance]);

  const handleExportCSV = () => {
    const headers = ['Room Type', 'Bookings Volume', 'Generated Revenue ($)', 'Average Daily Rate ($)', 'RevPAR ($)'];
    const rows = roomPerformance.map(rp => [
      rp.name,
      rp.bookingsCount.toString(),
      rp.revenueGenerated.toFixed(2),
      rp.adr.toFixed(2),
      rp.revPar.toFixed(2)
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `room_performance_${format(new Date(), 'yyyyMMdd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Metrics Header block */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Top Inventory Tier</span>
              <span className="p-1.5 bg-slate-900/5 text-indigo-600 rounded-lg"><Home size={14} /></span>
            </div>
            <h3 className="text-lg font-black text-gray-900 truncate">{bestPerfRoom.name}</h3>
          </div>
          <p className="text-xxs text-green-600 font-semibold flex items-center gap-0.5 mt-2.5">
            <TrendingUp size={11} /> Highest consolidated income stream
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Top Stream Revenue</span>
              <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg"><TrendingUp size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">{formatCurrency(bestPerfRoom.revenueGenerated)}</h3>
          </div>
          <p className="text-xxs text-gray-500 font-semibold flex items-center gap-0.5 mt-2.5">
            Consolidated tier revenue
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Average Tier ADR</span>
              <span className="p-1.5 bg-yellow-50 text-yellow-600 rounded-lg"><Percent size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-gray-900">
              ${(roomPerformance.reduce((acc, curr) => acc + curr.adr, 0) / (roomPerformance.length || 1)).toFixed(0)}
            </h3>
          </div>
          <p className="text-xxs text-[#047857] font-semibold flex items-center gap-0.5 mt-2.5">
            <TrendingUp size={11} /> Health-state asset pricing
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100/80 shadow-sm bg-gradient-to-br from-indigo-50/20 to-purple-50/10 border-indigo-100 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider">Average Tier Occupancy</span>
              <span className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg"><BedDouble size={14} /></span>
            </div>
            <h3 className="text-2xl font-black text-indigo-900">
              {Math.min(100, Math.round(roomPerformance.reduce((acc, curr) => acc + curr.occupancyRate, 0) / (roomPerformance.length || 1)))}%
            </h3>
          </div>
          <p className="text-xxs text-indigo-700 font-bold flex items-center gap-0.5 mt-2.5">
            <Sparkles size={11} /> Multi-tier asset utilization
          </p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Bookings volume comparison */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h4 className="font-bold text-gray-900 text-base">Booking Frequency by Room Tier</h4>
              <button 
                onClick={handleExportCSV}
                className="text-gray-400 hover:text-black hover:bg-gray-100 p-1.5 rounded-lg transition-colors"
                title="Download CSV"
                id="analytics-rp-dl-1"
              >
                <Download size={15} />
              </button>
            </div>
            <p className="text-xs text-gray-500">Volume tracking representing which room counts generate the most interactions.</p>
          </div>

          <div className="h-[240px] w-full mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={formattedDataForGraph} margin={{ left: -15 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 11 }} />
                <Tooltip formatter={(val) => [`${val} Bookings`]} />
                <Bar name="Bookings Count" dataKey="bookings" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={24}>
                  {formattedDataForGraph.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue generation comparison */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h4 className="font-bold text-gray-900 text-base">Consolidated Revenue Contribution</h4>
              <button 
                onClick={handleExportCSV}
                className="text-gray-400 hover:text-black hover:bg-gray-100 p-1.5 rounded-lg transition-colors"
                title="Download CSV"
                id="analytics-rp-dl-2"
              >
                <Download size={15} />
              </button>
            </div>
            <p className="text-xs text-gray-500">Total gross dollar amounts contributed across different room properties.</p>
          </div>

          <div className="h-[240px] w-full mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={formattedDataForGraph} margin={{ left: -5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 10 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#4B5563', fontSize: 11 }} tickFormatter={(val) => `$${val}`} />
                <Tooltip formatter={(val) => [`$${Number(val).toLocaleString()}`, 'Total Generated Revenue']} />
                <Bar name="Gross Revenue" dataKey="revenue" fill="#F59E0B" radius={[4, 4, 0, 0]} barSize={24}>
                  {formattedDataForGraph.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Composed Performance metrics comparison across rooms */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h4 className="font-bold text-gray-900 text-base">Key Performance Indicators per Category</h4>
          <p className="text-xs text-gray-500 mt-0.5">Summary comparing Occupancy rates, pricing ADR thresholds, and inventory RevPAR efficiency.</p>
        </div>

        <div className="overflow-x-auto mt-6">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 font-bold">Room Category</th>
                <th className="py-3 px-4 font-bold text-center">Avg Booking Occupancy</th>
                <th className="py-3 px-4 font-bold text-center">Total Revenue Generated</th>
                <th className="py-3 px-4 font-bold text-right">Average Daily Rate (ADR)</th>
                <th className="py-3 px-4 font-bold text-right">Yield Efficiency (RevPAR)</th>
              </tr>
            </thead>
            <tbody>
              {roomPerformance.map((rp, idx) => (
                <tr key={rp.name} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="py-3.5 px-4 font-semibold text-gray-900 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: BAR_COLORS[idx % BAR_COLORS.length] }} />
                    {rp.name}
                  </td>
                  <td className="py-3.5 px-4 text-center font-medium text-gray-600">
                    {Math.round(rp.occupancyRate)}%
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-indigo-600 font-mono">
                    {formatCurrency(rp.revenueGenerated)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-semibold text-gray-900">
                    ${rp.adr.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-black text-gold">
                    ${rp.revPar.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
});
