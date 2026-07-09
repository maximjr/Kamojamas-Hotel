import React, { useMemo } from "react";
import { 
  Users, 
  Crown, 
  Clock, 
  TrendingUp, 
  DollarSign, 
  Compass, 
  Award, 
  ShieldAlert, 
  Activity,
  ArrowUpRight,
  ChevronRight,
  MailOpen,
  MessageSquare
} from "lucide-react";
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  AreaChart, 
  Area 
} from "recharts";
import { GuestCRMProfile, GuestSegment } from "../../../types/grm";
import { format } from "date-fns";
import { formatCurrency } from '../../../utils';

interface GuestDashboardProps {
  enrichedGuests: GuestCRMProfile[];
  onSelectGuest: (guest: GuestCRMProfile) => void;
  onSetFilterType: (filter: string) => void;
  communications: any[]; // Recent communication touchpoints
}

const COLORS = ["#4F46E5", "#F59E0B", "#4F46E5", "#06B6D4", "#F59E0B"];
const DEPARTMENT_COLORS = ["#4F46E5", "#B45309", "#047857", "#1E3A8A", "#6D28D9", "#BE185D"];

export function GuestDashboard({ 
  enrichedGuests, 
  onSelectGuest, 
  onSetFilterType,
  communications
}: GuestDashboardProps) {

  // Multi-tier statistics
  const kpis = useMemo(() => {
    const total = enrichedGuests.length;
    const vips = enrichedGuests.filter(g => g.isVIP).length;
    const repeats = enrichedGuests.filter(g => g.isRepeat).length;
    const totalPoints = enrichedGuests.reduce((acc, g) => acc + g.loyaltyPoints, 0);
    const totalSpend = enrichedGuests.reduce((acc, g) => acc + g.totalSpend, 0);
    const avgSpend = total ? totalSpend / total : 0;
    const repeatRate = total ? (repeats / total) * 100 : 0;

    return {
      total,
      vips,
      repeats,
      totalPoints,
      totalSpend,
      avgSpend,
      repeatRate
    };
  }, [enrichedGuests]);

  // Segment distribution data
  const segmentData = useMemo(() => {
    const distribution: Record<GuestSegment, number> = {
      "VIP High Roller": 0,
      "Repeat Loyalist": 0,
      "New Guest": 0,
      "Slipping / Dormant": 0,
      "Prospect": 0,
    };

    enrichedGuests.forEach(g => {
      distribution[g.segment] += 1;
    });

    return Object.entries(distribution).map(([name, value]) => ({
      name,
      value
    })).filter(item => item.value > 0);
  }, [enrichedGuests]);

  // Department / Spending Category Distribution
  const departmentSpendingData = useMemo(() => {
    const sum: Record<string, number> = {
      "Rooms": 0,
      "Dining & Room Service": 0,
      "Spa & Wellness": 0,
      "Tours & Excursions": 0,
      "Retail & Miscellaneous": 0,
    };

    enrichedGuests.forEach(g => {
      g.spendHistory.forEach(item => {
        if (sum[item.category] !== undefined) {
          sum[item.category] += item.amount;
        } else {
          sum["Retail & Miscellaneous"] += item.amount;
        }
      });
    });

    return Object.entries(sum).map(([name, value]) => ({
      name,
      value
    }));
  }, [enrichedGuests]);

  // Top spending guests
  const topSpenders = useMemo(() => {
    return [...enrichedGuests]
      .sort((a, b) => b.totalSpend - a.totalSpend)
      .slice(0, 5);
  }, [enrichedGuests]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div 
          onClick={() => onSetFilterType("All")}
          className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4 hover:shadow-md hover:border-slate-900/10 transition-all cursor-pointer group"
          id="grm-kpi-total-guests"
        >
          <div className="p-3 bg-gray-50 rounded-xl group-hover:bg-slate-900/5 transition-colors">
            <Users className="text-gray-500 group-hover:text-indigo-600" size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Guest Database</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{kpis.total}</p>
            <p className="text-xs text-green-600 font-medium mt-1">Active Profiles</p>
          </div>
        </div>

        <div 
          onClick={() => onSetFilterType("VIP")}
          className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4 hover:shadow-md hover:border-yellow-500/10 transition-all cursor-pointer group"
          id="grm-kpi-vip-guests"
        >
          <div className="p-3 bg-yellow-50 rounded-xl group-hover:bg-yellow-100/50 transition-colors">
            <Crown className="text-yellow-600" size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">VIP Guests</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{kpis.vips}</p>
            <p className="text-xs text-yellow-600 font-semibold mt-1">High-LTV Clientele</p>
          </div>
        </div>

        <div 
          onClick={() => onSetFilterType("Repeat")}
          className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4 hover:shadow-md hover:border-blue-500/10 transition-all cursor-pointer group"
          id="grm-kpi-repeat-guests"
        >
          <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100/50 transition-colors">
            <Clock className="text-blue-600" size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Repeat Guest Rate</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{kpis.repeatRate.toFixed(1)}%</p>
            <p className="text-xs text-blue-600 font-medium mt-1">{kpis.repeats} Returning Guests</p>
          </div>
        </div>

        <div 
          className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4"
          id="grm-kpi-avg-ltv"
        >
          <div className="p-3 bg-emerald-50 rounded-xl">
            <DollarSign className="text-emerald-600" size={24} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Average Guest LTV</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">${kpis.avgSpend.toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
            <p className="text-xs text-emerald-600 font-medium mt-1">Total: ${kpis.totalSpend.toLocaleString(undefined, {maximumFractionDigits: 0})}</p>
          </div>
        </div>

      </div>

      {/* Guest Segments Breakdown Map */}
      <div>
        <h3 className="text-lg font-serif font-semibold text-gray-900 mb-4 tracking-tight">Active Guest Segments</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          
          <div 
            onClick={() => onSetFilterType("VIP")}
            className="bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200/60 p-5 rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="p-2 bg-yellow-100 text-yellow-800 rounded-lg"><Crown size={18} /></span>
              <span className="text-xs font-bold text-yellow-800 uppercase tracking-wide">Segment</span>
            </div>
            <h4 className="font-semibold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">VIP High Rollers</h4>
            <p className="text-2xl font-extrabold text-yellow-900 mt-1">
              {enrichedGuests.filter(g => g.segment === "VIP High Roller").length}
            </p>
            <p className="text-xs text-yellow-700/80 mt-1.5 leading-relaxed">Spend &gt;$3,000 or manually upgraded VIPs.</p>
          </div>

          <div 
            onClick={() => onSetFilterType("Repeat")}
            className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200/60 p-5 rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="p-2 bg-blue-100 text-blue-800 rounded-lg"><Clock size={18} /></span>
              <span className="text-xs font-bold text-blue-800 uppercase tracking-wide">Segment</span>
            </div>
            <h4 className="font-semibold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">Repeat Loyalists</h4>
            <p className="text-2xl font-extrabold text-blue-900 mt-1">
              {enrichedGuests.filter(g => g.segment === "Repeat Loyalist").length}
            </p>
            <p className="text-xs text-blue-700/80 mt-1.5 leading-relaxed">Guests with 2+ bookings who aren't yet VIPs.</p>
          </div>

          <div 
            onClick={() => onSetFilterType("New")}
            className="bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-200/60 p-5 rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="p-2 bg-teal-100 text-teal-800 rounded-lg"><TrendingUp size={18} /></span>
              <span className="text-xs font-bold text-teal-800 uppercase tracking-wide">Segment</span>
            </div>
            <h4 className="font-semibold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">New Visitors</h4>
            <p className="text-2xl font-extrabold text-teal-900 mt-1">
              {enrichedGuests.filter(g => g.segment === "New Guest").length}
            </p>
            <p className="text-xs text-teal-700/80 mt-1.5 leading-relaxed">Uniquely booked 1 stay. Prime candidate for loyalty.</p>
          </div>

          <div 
            onClick={() => onSetFilterType("All")} // Will show filter matching the items
            className="bg-gradient-to-br from-rose-50 to-orange-50 border border-rose-200/60 p-5 rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="p-2 bg-rose-100 text-rose-800 rounded-lg"><ShieldAlert size={18} /></span>
              <span className="text-xs font-bold text-rose-800 uppercase tracking-wide">Segment</span>
            </div>
            <h4 className="font-semibold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">Slipping / Dormant</h4>
            <p className="text-2xl font-extrabold text-rose-900 mt-1">
              {enrichedGuests.filter(g => g.segment === "Slipping / Dormant").length}
            </p>
            <p className="text-xs text-rose-700/80 mt-1.5 leading-relaxed">Has history but not visited in &gt; 6 months.</p>
          </div>

          <div 
            onClick={() => onSetFilterType("All")}
            className="bg-gradient-to-br from-gray-50 to-slate-100 border border-gray-200 p-5 rounded-2xl shadow-sm cursor-pointer hover:shadow-md transition-all group"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="p-2 bg-gray-200 text-gray-800 rounded-lg"><Compass size={18} /></span>
              <span className="text-xs font-bold text-gray-800 uppercase tracking-wide">Segment</span>
            </div>
            <h4 className="font-semibold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">Prospects</h4>
            <p className="text-2xl font-extrabold text-gray-800 mt-1">
              {enrichedGuests.filter(g => g.segment === "Prospect").length}
            </p>
            <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">Accounts registered but zero stays logged.</p>
          </div>

        </div>
      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Guest segments Pie Chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="font-bold text-gray-900 text-base">Segment Share %</h4>
              <p className="text-xs text-gray-500 mt-1">Composition of hotel guest types</p>
            </div>
            <span className="p-2 bg-purple-50 text-purple-700 rounded-lg"><Award size={18} /></span>
          </div>

          <div className="h-[280px]">
            {segmentData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">No segment data available</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={segmentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {segmentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => [`${value} Guests`]}
                    contentStyle={{ borderRadius: '8px', zIndex: 100 }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    iconSize={10} 
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Guest spending bar chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="font-bold text-gray-900 text-base">Revenue Contribution</h4>
              <p className="text-xs text-gray-500 mt-1">Total guest spend by hotel departments</p>
            </div>
            <span className="p-2 bg-emerald-50 text-emerald-700 rounded-lg"><DollarSign size={18} /></span>
          </div>

          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={departmentSpendingData}
                margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
              >
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(val) => formatCurrency(val)} />
                <Tooltip 
                  formatter={(value) => [formatCurrency(value as number), 'Department Sales']} 
                  contentStyle={{ borderRadius: '8px' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {departmentSpendingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Two Columns: Recent Interactions and Top Spenders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Top Spenders Table (List Component) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-gray-900 text-base">Top 5 Valuable Guests</h4>
              <p className="text-xs text-gray-500 mt-1">Leaderboard of historical room & ancillary spend</p>
            </div>
            <div className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer flex items-center gap-1" onClick={() => onSetFilterType("All")}>
              View All <ArrowUpRight size={14} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs whitespace-nowrap">
              <thead>
                <tr className="border-b border-gray-100 text-gray-500 font-medium">
                  <th className="pb-3 text-left">Guest Name</th>
                  <th className="pb-3 text-center">Loyalty Tier</th>
                  <th className="pb-3 text-center">Stays</th>
                  <th className="pb-3 text-right">Lifetime Spend</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {topSpenders.map((g) => (
                  <tr key={g.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-900/5 text-indigo-600 font-bold text-xs flex items-center justify-center">
                          {g.name?.charAt(0) || "G"}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{g.name || "Unnamed Guest"}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{g.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-center">
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        g.loyaltyTier === "Platinum" ? "bg-purple-100 text-purple-800" :
                        g.loyaltyTier === "Gold" ? "bg-yellow-100 text-yellow-800" :
                        g.loyaltyTier === "Silver" ? "bg-slate-100 text-slate-800" :
                        "bg-gray-100 text-gray-600"
                      }`}>
                        {g.loyaltyTier}
                      </span>
                    </td>
                    <td className="py-3 text-center font-medium text-gray-900">{g.totalStays}</td>
                    <td className="py-3 text-right font-semibold text-gray-900">${g.totalSpend.toLocaleString()}</td>
                    <td className="py-3 text-right">
                      <button 
                        onClick={() => onSelectGuest(g)}
                        className="p-1 text-gray-400 group-hover:text-indigo-600 hover:bg-gray-100 rounded transition-colors"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Communication Logs */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-gray-900 text-base">Recent Touchpoints Log</h4>
              <p className="text-xs text-gray-500 mt-1">Central communications and hotel check-points</p>
            </div>
            <span className="p-1 px-2.5 bg-gray-50 rounded-full text-[10px] font-semibold text-gray-500 flex items-center gap-1">
              <Activity size={10} className="text-gray-400 animate-pulse" /> GRM Live
            </span>
          </div>

          <div className="space-y-4 max-h-[260px] overflow-y-auto custom-scrollbar pr-1">
            {communications.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-xs">No recent touchpoints logged.</div>
            ) : (
              communications.slice(0, 4).map((log: any) => {
                const guest = enrichedGuests.find(g => g.id === log.guestId);
                const firstChar = guest?.name?.charAt(0) || "?";
                
                return (
                  <div key={log.id} className="flex gap-3 text-xs leading-relaxed border-b border-gray-50 pb-3 last:border-b-0 last:pb-0">
                    <div className="shrink-0 mt-1">
                      <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xxs">
                        {firstChar}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-gray-900 truncate">{guest?.name || "Guest"}</span>
                        <span className="text-[9px] text-gray-400 font-medium shrink-0">
                          {log.timestamp ? format(log.timestamp instanceof Date ? log.timestamp : log.timestamp.toDate ? log.timestamp.toDate() : new Date(log.timestamp), "h:mm a") : ""}
                        </span>
                      </div>
                      <p className="text-gray-500 font-medium line-clamp-1 flex items-center gap-1 mt-0.5">
                        {log.type === "EMAIL" && <MailOpen size={10} className="text-blue-500" />}
                        {log.type === "SMS" && <MessageSquare size={10} className="text-emerald-500" />}
                        {log.subject}
                      </p>
                      <p className="text-gray-400 line-clamp-1 mt-0.5">{log.message}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
