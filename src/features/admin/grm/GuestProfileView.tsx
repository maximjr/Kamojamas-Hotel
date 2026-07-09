import React, { useState, useMemo } from "react";
import { 
  ArrowLeft, 
  Crown, 
  Star, 
  Clock, 
  Tag, 
  Mail, 
  Phone, 
  Globe, 
  Award,
  Plus, 
  Calendar, 
  DollarSign, 
  FileText, 
  MessageSquare, 
  Heart,
  Settings,
  Flame,
  Zap,
  CheckCircle,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  Send,
  UserCheck
} from "lucide-react";
import { GuestCRMProfile, CommunicationLog, SpendingCategory } from "../../../types/grm";
import { format, differenceInDays } from "date-fns";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { db } from "../../../lib/firebase";
import { doc, updateDoc, collection, addDoc, serverTimestamp } from "firebase/firestore";

interface GuestProfileViewProps {
  guest: GuestCRMProfile;
  getDate: (val: any) => Date;
  onBack: () => void;
  onUpdateGuestLocal: (updatedGuest: GuestCRMProfile) => void;
  allCommunications: CommunicationLog[];
  onAddCommunicationLocal: (log: CommunicationLog) => void;
}

const COLORS = ["#4F46E5", "#F59E0B", "#4F46E5", "#06B6D4", "#F59E0B", "#10B981"];

export function GuestProfileView({ 
  guest, 
  getDate, 
  onBack, 
  onUpdateGuestLocal,
  allCommunications,
  onAddCommunicationLocal
}: GuestProfileViewProps) {
  const [activeTab, setActiveTab] = useState<"reservations" | "spend" | "preferences" | "comms" | "insights">("reservations");
  
  // States for logging a quick touchpoint / message
  const [commType, setCommType] = useState<"EMAIL" | "SMS" | "CALL" | "IN_PERSON">("EMAIL");
  const [commSubject, setCommSubject] = useState("");
  const [commMessage, setCommMessage] = useState("");
  const [commSending, setCommSending] = useState(false);

  // States for updating points
  const [pointsDelta, setPointsDelta] = useState("");
  const [pointsUpdating, setPointsUpdating] = useState(false);

  // States for editing preferences & internal notes
  const [tempNotes, setTempNotes] = useState(guest.adminNotes || "");
  const [tempPrefsText, setTempPrefsText] = useState(guest.preferences?.customRequests || "");
  const [bedPreference, setBedPreference] = useState(guest.preferences?.bedPreferences || "King");
  const [roomFloor, setRoomFloor] = useState(guest.preferences?.roomFloor || "High Floor");
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Filter communications specifically for this guest
  const guestComms = useMemo(() => {
    return allCommunications
      .filter(c => c.guestId === guest.id)
      .sort((a, b) => {
        const timeA = a.timestamp ? (a.timestamp.toDate ? a.timestamp.toDate().getTime() : new Date(a.timestamp).getTime()) : 0;
        const timeB = b.timestamp ? (b.timestamp.toDate ? b.timestamp.toDate().getTime() : new Date(b.timestamp).getTime()) : 0;
        return timeB - timeA;
      });
  }, [allCommunications, guest.id]);

  // Generate spending trend data for charts (recharts)
  const spendingTrend = useMemo(() => {
    // We map out reservations and synthesize sequential staying milestones
    if (guest.stats?.recReservations && guest.stats.recReservations.length > 0) {
      return [...guest.stats.recReservations]
        .reverse()
        .map((res: any, index: number) => ({
          name: `Stay ${index + 1}`,
          amount: res.totalPrice || 0,
          room: res.roomType || "Standard"
        }));
    }
    // Fallback if 0 stays but has some default layout
    return [
      { name: "Initial", amount: 0, room: "No history yet" },
      { name: "Profile Created", amount: guest.totalSpend > 0 ? guest.totalSpend : 0, room: "Registered" }
    ];
  }, [guest]);

  // Handle VIP Status toggle in Firestore
  const handleToggleVIP = async () => {
    const updatedStatus = !guest.isVIP;
    try {
      if (db) {
        await updateDoc(doc(db, "users", guest.id), { isVIP: updatedStatus });
      }
      onUpdateGuestLocal({
        ...guest,
        isVIP: updatedStatus,
        segment: updatedStatus ? "VIP High Roller" : (guest.totalStays > 1 ? "Repeat Loyalist" : "New Guest")
      });
    } catch (e) {
      console.error("Failed to toggle VIP:", e);
    }
  };

  // Log a new communication touchpoint to Firestore
  const handleLogCommunication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commSubject.trim() || !commMessage.trim()) return;

    setCommSending(true);
    try {
      const newLogData = {
        guestId: guest.id,
        type: commType,
        subject: commSubject,
        message: commMessage,
        senderName: "Front Desk GRM Team",
        status: "SENT" as const,
        timestamp: new Date()
      };

      if (db) {
        await addDoc(collection(db, "grm_communications"), {
          ...newLogData,
          timestamp: serverTimestamp()
        });
      }

      const clientLog: CommunicationLog = {
        id: Math.random().toString(),
        ...newLogData
      };

      onAddCommunicationLocal(clientLog);
      setCommSubject("");
      setCommMessage("");
    } catch (e) {
      console.error("Failed to log communication:", e);
    } finally {
      setCommSending(false);
    }
  };

  // Adjust loyalty points manually
  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(pointsDelta);
    if (isNaN(amount) || amount === 0) return;

    setPointsUpdating(true);
    try {
      const currentPoints = guest.loyaltyPoints || 0;
      const newPoints = Math.max(0, currentPoints + amount);
      
      // Determine new tier
      let loyaltyTier: "Standard" | "Silver" | "Gold" | "Platinum" = "Standard";
      if (newPoints >= 4000) loyaltyTier = "Platinum";
      else if (newPoints >= 1500) loyaltyTier = "Gold";
      else if (newPoints >= 500) loyaltyTier = "Silver";

      if (db) {
        await updateDoc(doc(db, "users", guest.id), {
          loyaltyPoints: newPoints,
          loyaltyTier
        });
      }

      onUpdateGuestLocal({
        ...guest,
        loyaltyPoints: newPoints,
        loyaltyTier
      });
      setPointsDelta("");
    } catch (e) {
      console.error("Failed to update points:", e);
    } finally {
      setPointsUpdating(false);
    }
  };

  // Save Preferences & Admin Notes
  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      const updatedPrefs = {
        ...guest.preferences,
        bedPreferences: bedPreference,
        roomFloor: roomFloor,
        customRequests: tempPrefsText
      };

      if (db) {
        await updateDoc(doc(db, "users", guest.id), {
          preferences: updatedPrefs,
          adminNotes: tempNotes
        });
      }

      onUpdateGuestLocal({
        ...guest,
        preferences: updatedPrefs,
        adminNotes: tempNotes
      });
    } catch (e) {
      console.error("Failed to save preferences:", e);
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Back & Title Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={onBack}
          className="p-2 bg-white hover:bg-gray-100 text-gray-500 hover:text-black rounded-lg border border-gray-200 shadow-sm transition-all"
        >
          <ArrowLeft size={16} />
        </button>
        <div>
          <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">Guest Relationship Management</span>
          <h2 className="text-xl font-bold font-serif text-gray-900 mt-0.5">Guest Profile Sheet</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Essential widgets (Quick facts, points, message loggers) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Main Guest Summary Panel */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 relative overflow-hidden">
            
            {/* VIP Glow Accent */}
            {guest.isVIP && (
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-600" />
            )}

            <div className="flex flex-col items-center text-center mt-3">
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-slate-900 text-amber-500 font-bold text-2xl flex items-center justify-center border-4 border-gray-50 shadow-md">
                  {guest.name?.charAt(0) || "G"}
                </div>
                {guest.isVIP && (
                  <span className="absolute -top-1 -right-1 p-1 bg-yellow-400 text-yellow-900 rounded-full border-2 border-white shadow-sm" title="VIP Status">
                    <Crown size={12} className="fill-yellow-900" />
                  </span>
                )}
              </div>

              <h3 className="font-bold text-lg text-gray-900 mt-4 flex items-center gap-1.5 justify-center">
                {guest.name || "Unnamed Guest"}
                {guest.isRepeat && (
                  <span className="p-0.5 px-1.5 bg-blue-50 text-blue-700 text-[9px] font-bold rounded-full uppercase tracking-wider flex items-center gap-0.5">
                    <Clock size={8} /> Repeat
                  </span>
                )}
              </h3>
              
              <p className="text-xs text-gray-500 mt-1 font-mono">{guest.email}</p>
              
              {/* Segmentation Label */}
              <div className="mt-3 flex flex-wrap gap-1.5 justify-center">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  guest.segment === "VIP High Roller" ? "bg-amber-100 text-amber-900 border border-amber-200" :
                  guest.segment === "Repeat Loyalist" ? "bg-indigo-100 text-indigo-900 border border-indigo-200" :
                  guest.segment === "New Guest" ? "bg-teal-100 text-teal-900 border border-teal-200" :
                  guest.segment === "Slipping / Dormant" ? "bg-rose-100 text-rose-900 border border-rose-200" :
                  "bg-gray-100 text-gray-700 border border-gray-200"
                }`}>
                  {guest.segment}
                </span>

                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  guest.loyaltyTier === "Platinum" ? "bg-purple-100 text-purple-900 border border-purple-200" :
                  guest.loyaltyTier === "Gold" ? "bg-yellow-100 text-yellow-900 border border-yellow-200" :
                  guest.loyaltyTier === "Silver" ? "bg-slate-100 text-slate-900 border border-slate-200" :
                  "bg-gray-100 text-gray-700 border border-gray-200"
                }`}>
                  {guest.loyaltyTier} Tier
                </span>
              </div>

              {/* Toggle actions */}
              <div className="w-full grid grid-cols-2 gap-2 mt-6 border-t border-gray-100 pt-4">
                <button 
                  onClick={handleToggleVIP}
                  className={`py-2 px-3 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 transition-colors ${
                    guest.isVIP 
                      ? "bg-yellow-50 text-yellow-800 border-yellow-200/80 hover:bg-yellow-100" 
                      : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <Star size={13} className={guest.isVIP ? "fill-yellow-500 text-yellow-600" : ""} />
                  {guest.isVIP ? "Revoke VIP" : "Make VIP"}
                </button>
                <div onClick={() => setActiveTab("insights")} className="py-2 px-3 text-xs font-semibold rounded-xl border bg-purple-50 text-purple-800 border-purple-200/80 hover:bg-purple-100 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <Zap size={13} className="fill-purple-500 text-purple-600" />
                  Insights Panel
                </div>
              </div>

            </div>

          </div>

          {/* Loyalty Widget */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <Award size={16} className="text-amber-500" /> Loyalty Tracking
              </h4>
              <span className="p-1 px-2.5 bg-amber-500/10 text-amber-500-800 rounded-full text-[10px] font-bold">
                {guest.loyaltyPoints} Points
              </span>
            </div>

            {/* Loyalty Milestone Progress */}
            <div>
              <div className="flex justify-between text-xxs font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                <span>Silver (500)</span>
                <span>Gold (1500)</span>
                <span>Platinum (4000)</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden shadow-inner">
                <div 
                  className="bg-slate-900 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(100, (guest.loyaltyPoints / 4000) * 100)}%` }}
                />
              </div>
            </div>

            {/* Add or Remove points manual form */}
            <form onSubmit={handleAdjustPoints} className="border-t border-gray-100 pt-4 flex gap-2">
              <input 
                type="number" 
                placeholder="e.g. +100 or -50"
                value={pointsDelta}
                onChange={e => setPointsDelta(e.target.value)}
                disabled={pointsUpdating}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs focus:ring-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none transition-all font-mono"
              />
              <button 
                type="submit"
                disabled={pointsUpdating || !pointsDelta}
                className="bg-slate-900 hover:bg-slate-900/90 text-white text-xs px-3 py-1.5 rounded-xl font-semibold transition-all disabled:opacity-50"
              >
                {pointsUpdating ? "..." : "Adjust Pts"}
              </button>
            </form>
          </div>

          {/* Logging interaction touchpoints directly */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h4 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-1.5">
              <MessageSquare size={16} className="text-gray-500" /> Log Guest Touchpoint
            </h4>
            
            <form onSubmit={handleLogCommunication} className="space-y-3">
              <div className="grid grid-cols-4 gap-1">
                {(["EMAIL", "SMS", "CALL", "IN_PERSON"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setCommType(type)}
                    className={`py-1 rounded text-[10px] font-bold border transition-all ${
                      commType === type 
                        ? "bg-slate-900 border-slate-900 text-white shadow-sm" 
                        : "bg-gray-50 hover:bg-gray-100 border-gray-200 text-gray-600"
                    }`}
                  >
                    {type === "IN_PERSON" ? "Meet" : type}
                  </button>
                ))}
              </div>

              <input 
                type="text"
                placeholder="Subject (e.g. Post check-out email)"
                value={commSubject}
                onChange={e => setCommSubject(e.target.value)}
                required
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none transition-colors"
                id="grm-communication-subject"
              />

              <textarea 
                placeholder="Type communication message or notes..."
                value={commMessage}
                onChange={e => setCommMessage(e.target.value)}
                required
                rows={3}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none transition-colors custom-scrollbar"
                id="grm-communication-message"
              />

              <button 
                type="submit"
                disabled={commSending || !commSubject.trim() || !commMessage.trim()}
                className="w-full py-2 bg-slate-900 hover:bg-slate-900/90 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
              >
                <Send size={12} />
                {commSending ? "Logging touchpoint..." : "Log Communication"}
              </button>
            </form>
          </div>

        </div>

        {/* Right Column: Multi-tab layout (History, Spending graphs, Insights, Preferences checklist) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Navigation Tab links */}
          <div className="bg-white rounded-xl border border-gray-100 p-1.5 shadow-sm flex flex-wrap gap-1">
            <button 
              onClick={() => setActiveTab("reservations")}
              className={`flex-1 py-2 text-center text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "reservations" ? "bg-slate-900 text-white" : "text-gray-500 hover:text-black hover:bg-gray-50"
              }`}
            >
              <Calendar size={14} /> Room Bookings ({guest.stats?.recReservations?.length || 0})
            </button>

            <button 
              onClick={() => setActiveTab("spend")}
              className={`flex-1 py-2 text-center text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "spend" ? "bg-slate-900 text-white" : "text-gray-500 hover:text-black hover:bg-gray-50"
              }`}
            >
              <DollarSign size={14} /> Spend History
            </button>

            <button 
              onClick={() => setActiveTab("preferences")}
              className={`flex-1 py-2 text-center text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "preferences" ? "bg-slate-900 text-white" : "text-gray-500 hover:text-black hover:bg-gray-50"
              }`}
            >
              <Heart size={14} /> Preferences & Notes
            </button>

            <button 
              onClick={() => setActiveTab("comms")}
              className={`flex-1 py-2 text-center text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "comms" ? "bg-slate-900 text-white" : "text-gray-500 hover:text-black hover:bg-gray-50"
              }`}
            >
              <MessageSquare size={14} /> Communications ({guestComms.length})
            </button>

            <button 
              onClick={() => setActiveTab("insights")}
              className={`flex-1 py-2 text-center text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "insights" ? "bg-purple-900 text-amber-500 border border-purple-950 shadow-sm" : "text-gray-500 hover:text-black hover:bg-gray-50"
              }`}
            >
              <Flame size={14} className="text-amber-500 animate-pulse" /> Guest Insights Panel
            </button>
          </div>

          {/* Dynamic Tab Body */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 min-h-[460px]">
             
             {/* 1. RESERVATIONS HISTORY */}
             {activeTab === "reservations" && (
               <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div>
                   <h4 className="font-serif font-bold text-gray-900 text-lg">History of Stays</h4>
                   <p className="text-xs text-gray-500 mt-1">Timeline of bookings, room occupancies, and check-out logs.</p>
                 </div>

                 {(!guest.stats?.recReservations || guest.stats.recReservations.length === 0) ? (
                   <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
                     <Calendar className="mx-auto text-gray-300 mb-3" size={40} />
                     <p className="text-gray-600 font-medium text-sm">No bookings registered for this guest account yet.</p>
                   </div>
                 ) : (
                   <div className="space-y-4">
                     {guest.stats.recReservations.map((res: any) => {
                       const ci = res.checkIn ? getDate(res.checkIn) : null;
                       const co = res.checkOut ? getDate(res.checkOut) : null;
                       const nights = (ci && co) ? differenceInDays(co, ci) : 0;
                       
                       return (
                         <div 
                           key={res.id} 
                           className="border border-gray-100 rounded-xl p-5 hover:border-slate-900/10 hover:shadow-sm transition-all bg-gradient-to-r from-transparent to-gray-50/20"
                         >
                           <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-3">
                             <div>
                               <p className="font-bold text-gray-900 text-sm sm:text-base">{res.roomType}</p>
                               <p className="text-xxs font-mono text-gray-400 mt-0.5">Booking ID: {res.id}</p>
                             </div>
                             <span className={`self-start px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                               res.status === 'CONFIRMED' ? 'bg-green-50 text-green-700 ring-1 ring-green-600/20' :
                               res.status === 'CANCELLED' ? 'bg-red-50 text-red-700 ring-1 ring-red-600/20' :
                               res.status === 'CHECKED_IN' ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/20' :
                               res.status === 'CHECKED_OUT' ? 'bg-gray-100 text-gray-700' :
                               'bg-yellow-50 text-yellow-700 ring-1 ring-yellow-600/20'
                             }`}>
                               {res.status}
                             </span>
                           </div>

                           <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 border-t border-gray-100 pt-4 text-xs">
                             <div>
                               <p className="text-gray-400 font-medium">Check-In</p>
                               <p className="text-gray-900 font-semibold mt-0.5">{ci ? format(ci, "MMM dd, yyyy") : "N/A"}</p>
                             </div>
                             <div>
                               <p className="text-gray-400 font-medium">Check-Out</p>
                               <p className="text-gray-900 font-semibold mt-0.5">{co ? format(co, "MMM dd, yyyy") : "N/A"}</p>
                             </div>
                             <div>
                               <p className="text-gray-400 font-medium">Duration</p>
                               <p className="text-gray-900 font-semibold mt-0.5">{nights} {nights === 1 ? "Night" : "Nights"}</p>
                             </div>
                             <div>
                               <p className="text-gray-400 font-medium">Booking Price</p>
                               <p className="text-indigo-600 font-extrabold mt-0.5">${res.totalPrice?.toLocaleString()}</p>
                             </div>
                           </div>
                         </div>
                       );
                     })}
                   </div>
                 )}
               </div>
             )}

             {/* 2. SPENDING HISTORY */}
             {activeTab === "spend" && (
               <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div>
                   <h4 className="font-serif font-bold text-gray-900 text-lg">Spending Profile & Revenue Timeline</h4>
                   <p className="text-xs text-gray-500 mt-1">Interactive spend progression over consecutive stays and auxiliary sales.</p>
                 </div>

                 {/* KPI grid for spend */}
                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                   <div className="bg-gray-50 p-4 border border-gray-100 rounded-xl">
                     <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">Lifetime Room Spend</p>
                     <p className="text-xl font-bold text-gray-900">${guest.totalSpend.toLocaleString()}</p>
                   </div>
                   <div className="bg-gray-50 p-4 border border-gray-100 rounded-xl">
                     <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">Average Spend per Stay</p>
                     <p className="text-xl font-bold text-gray-900">
                       ${guest.totalStays > 0 ? (guest.totalSpend / guest.totalStays).toLocaleString(undefined, {maximumFractionDigits: 0}) : "0"}
                     </p>
                   </div>
                   <div className="bg-gray-50 p-4 border border-gray-100 rounded-xl">
                     <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-1">Room Ancillary Spend %</p>
                     <p className="text-xl font-bold text-gray-900">22.4%</p>
                   </div>
                 </div>

                 {/* Recharts Area Curve representation of stays */}
                 <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50/50">
                   <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-4">Spend Progression Graph</p>
                   <div className="h-[220px]">
                     <ResponsiveContainer width="100%" height="100%">
                       <AreaChart data={spendingTrend}>
                         <defs>
                           <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.2}/>
                             <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                           </linearGradient>
                         </defs>
                         <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                         <YAxis tick={{ fontSize: 10 }} />
                         <Tooltip 
                           formatter={(value) => [`$${value}`, "Amount"]}
                           contentStyle={{ borderRadius: '8px' }}
                         />
                         <Area type="monotone" dataKey="amount" stroke="#4F46E5" strokeWidth={2} fillOpacity={1} fill="url(#colorSpend)" />
                       </AreaChart>
                     </ResponsiveContainer>
                   </div>
                 </div>

                 {/* Itemized Spend Distribution */}
                 <div>
                   <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">Itemized Ancillary Category Allocations</p>
                   <div className="space-y-2">
                     {guest.spendHistory.map((item, index) => {
                       const percent = guest.totalSpend > 0 ? (item.amount / guest.totalSpend) * 100 : 0;
                       return (
                         <div key={item.category} className="flex items-center gap-4 text-xs">
                           <div className="w-40 font-medium text-gray-700">{item.category}</div>
                           <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                             <div 
                               className="h-full rounded-full" 
                               style={{ backgroundColor: COLORS[index % COLORS.length], width: `${Math.max(1.5, percent)}%` }} 
                             />
                           </div>
                           <div className="w-16 text-right font-bold text-gray-900">${item.amount.toLocaleString()}</div>
                         </div>
                       );
                     })}
                   </div>
                 </div>

               </div>
             )}

             {/* 3. PREFERENCES & NOTES */}
             {activeTab === "preferences" && (
               <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div className="flex justify-between items-center">
                   <div>
                     <h4 className="font-serif font-bold text-gray-900 text-lg">Hospitality Preferences & Private Notes</h4>
                     <p className="text-xs text-gray-500 mt-1">Configure accommodations, pillows, dietary restrictions, and reception diaries.</p>
                   </div>
                   <button 
                     onClick={handleSavePreferences}
                     disabled={savingPrefs}
                     className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-900/90 transition-colors shadow-sm disabled:opacity-50"
                   >
                     {savingPrefs ? "Saving..." : "Save Config"}
                   </button>
                 </div>

                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                   
                   {/* Accommodation presets */}
                   <div className="space-y-4">
                     <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 pb-1 flex items-center gap-1">
                       <CheckCircle size={10} /> Stay Amenities Checklist
                     </p>
                     
                     <div className="space-y-3 text-xs text-gray-800">
                       <div>
                         <label className="block font-medium text-gray-400 mb-1">Bed Preference</label>
                         <select 
                           value={bedPreference} 
                           onChange={e => setBedPreference(e.target.value)}
                           className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 font-semibold text-gray-900"
                         >
                           <option value="King">King size bed</option>
                           <option value="Queen">Queen size bed</option>
                           <option value="Twin">Two double/Twin beds</option>
                           <option value="Executive Room">Executive Suite suite bedding</option>
                         </select>
                       </div>

                       <div>
                         <label className="block font-medium text-gray-400 mb-1">Room Level</label>
                         <select 
                           value={roomFloor} 
                           onChange={e => setRoomFloor(e.target.value)}
                           className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 font-semibold text-gray-900"
                         >
                           <option value="High Floor">High Floor Suite</option>
                           <option value="Low Floor">Low Floor Accessible</option>
                           <option value="Near Elevator">Near Elevator Access</option>
                           <option value="Away from Elevator">Away from noise/elevator</option>
                         </select>
                       </div>

                       <div>
                         <label className="block font-medium text-gray-400 mb-1">Standard Special Request Comments</label>
                         <textarea 
                           className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 font-medium text-gray-900 custom-scrollbar focus:bg-white"
                           rows={3}
                           placeholder="Describe any food allergies, dietary profiles or specific arrival needs..."
                           value={tempPrefsText}
                           onChange={e => setTempPrefsText(e.target.value)}
                         />
                       </div>
                     </div>
                   </div>

                   {/* Private internal front desk log */}
                   <div className="space-y-4">
                     <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 pb-1 flex items-center gap-1 text-red-600">
                       <AlertTriangle size={10} /> Private Front Desk Alerts & Notes
                     </p>

                     <textarea 
                       className="w-full bg-red-50/10 border border-red-100 rounded-2xl p-4 font-mono text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 h-48 custom-scrollbar focus:bg-white"
                       placeholder="Log private notes about guest requirements, payment histories, or special services. ONLY visible to administrators..."
                       value={tempNotes}
                       onChange={e => setTempNotes(e.target.value)}
                     />
                     <div className="p-3 bg-yellow-50 border border-yellow-200 text-yellow-800 text-xxs font-medium rounded-xl leading-relaxed">
                       Note: Private logs are synced instantly under Firestore. They help receptionists and shift managers provide cohesive, curated guest experiences.
                     </div>
                   </div>

                 </div>

               </div>
             )}

             {/* 4. COMMUNICATIONS HISTORY */}
             {activeTab === "comms" && (
               <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div>
                   <h4 className="font-serif font-bold text-gray-900 text-lg">Engagement & Communications Diary</h4>
                   <p className="text-xs text-gray-500 mt-1">Consolidated timeline of staff outreach, messages, system confirmations, and surveys.</p>
                 </div>

                 {guestComms.length === 0 ? (
                   <div className="text-center py-16 bg-gray-50 rounded-2xl border border-gray-100">
                     <MessageSquare className="mx-auto text-gray-300 mb-3" size={40} />
                     <p className="text-gray-600 font-medium text-sm">No touchpoint logs available for this guest yet.</p>
                   </div>
                 ) : (
                   <div className="relative border-l-2 border-gray-100 pl-6 space-y-6 ml-3">
                     {guestComms.map((log) => {
                       const logTime = log.timestamp ? (log.timestamp.toDate ? log.timestamp.toDate() : new Date(log.timestamp)) : new Date();
                       return (
                         <div key={log.id} className="relative group">
                           
                           {/* Timeline Dot Icon */}
                           <span className="absolute -left-[32px] top-1 p-1 bg-white border-2 border-gray-200 text-gray-500 rounded-full group-hover:border-slate-900 group-hover:text-indigo-600 transition-colors shadow">
                             {log.type === "EMAIL" && <Mail size={10} />}
                             {log.type === "SMS" && <MessageSquare size={10} />}
                             {log.type === "CALL" && <Phone size={10} />}
                             {log.type === "IN_PERSON" && <UserCheck size={10} />}
                           </span>

                           {/* Communication Item Card */}
                           <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                             <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-1">
                               <div>
                                 <h5 className="font-bold text-gray-900 text-sm">{log.subject}</h5>
                                 <p className="text-[10px] text-gray-400 mt-0.5">
                                   Logged by {log.senderName} • Channel: {log.type}
                                 </p>
                               </div>
                               <span className="text-xxs text-gray-400 font-medium whitespace-nowrap pt-1">
                                 {format(logTime, "MMM dd, yyyy h:mm a")}
                               </span>
                             </div>

                             <p className="text-xs text-gray-600 mt-2 bg-white p-3 rounded-lg border border-gray-50 whitespace-pre-wrap leading-relaxed shadow-inner">
                               {log.message}
                             </p>
                           </div>

                         </div>
                       );
                     })}
                   </div>
                 )}
               </div>
             )}

             {/* 5. DEDICATED GUEST INSIGHTS PANEL */}
             {activeTab === "insights" && (
               <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div className="flex items-center justify-between">
                   <div>
                     <h4 className="font-serif font-bold text-purple-900 text-lg flex items-center gap-1.5">
                       <Zap className="fill-amber-500 text-purple-700" size={18} /> Guest Insights Summary
                     </h4>
                     <p className="text-xs text-purple-600/80 mt-1">Smart predictive metrics and curated upsell actions.</p>
                   </div>
                   <span className="px-3 py-1 bg-purple-50 text-purple-700 text-xxs font-bold uppercase rounded-lg border border-purple-200 animate-pulse">
                     AI Prediction Panel
                   </span>
                 </div>

                 {/* Insights Metrics Grid */}
                 <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                   <div className="bg-purple-50/30 border border-purple-100 rounded-xl p-4 text-center">
                     <p className="text-xxs text-purple-600 uppercase font-bold tracking-wider mb-1">Lifetime Value Rating</p>
                     <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-black ${
                       guest.insights.ltvRating === "HIGH" ? "bg-green-100 text-green-800" :
                       guest.insights.ltvRating === "MEDIUM" ? "bg-yellow-100 text-yellow-800" :
                       "bg-gray-100 text-gray-800"
                     }`}>
                       {guest.insights.ltvRating} LTV
                     </span>
                   </div>

                   <div className="bg-purple-50/30 border border-purple-100 rounded-xl p-4 text-center">
                     <p className="text-xxs text-purple-600 uppercase font-bold tracking-wider mb-1">Churn/Slipping Risk</p>
                     <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-black ${
                       guest.insights.churnRisk === "HIGH" ? "bg-red-100 text-red-800 animate-bounce" :
                       guest.insights.churnRisk === "MEDIUM" ? "bg-yellow-100 text-yellow-800" :
                       "bg-green-100 text-green-800"
                     }`}>
                       {guest.insights.churnRisk}
                     </span>
                   </div>

                   <div className="bg-purple-50/30 border border-purple-100 rounded-xl p-4 text-center">
                     <p className="text-xxs text-purple-600 uppercase font-bold tracking-wider mb-1">Upgrade Propensity</p>
                     <p className="text-lg font-black text-purple-900 mt-1">{guest.insights.upgradeLikelihood}%</p>
                   </div>

                   <div className="bg-purple-50/30 border border-purple-100 rounded-xl p-4 text-center">
                     <p className="text-xxs text-purple-600 uppercase font-bold tracking-wider mb-1">Channel Preference</p>
                     <p className="text-xs font-extrabold text-purple-900 mt-1">{guest.insights.preferredContact}</p>
                   </div>
                 </div>

                 {/* Curated Recommendations Area */}
                 <div className="p-4 bg-gradient-to-r from-purple-900 to-indigo-950 rounded-2xl shadow-md border border-purple-950 text-white flex items-start gap-4">
                    <span className="p-3 bg-purple-100/10 text-amber-500 rounded-xl shrink-0"><Lightbulb size={24} /></span>
                    <div>
                      <h5 className="font-extrabold text-amber-500 text-sm tracking-wide">Targeted Marketing Recommendation</h5>
                      <p className="text-xs text-purple-100 leading-relaxed mt-1">{guest.insights.recommendedOffer}</p>
                    </div>
                 </div>

                 {/* Segment Analytics Detail List */}
                 <div className="space-y-4">
                   <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Hospitality Sentiment Analyzer</p>
                   <div className="flex items-center gap-4 text-sm bg-gray-50 p-4 rounded-xl border border-gray-100">
                     <span className="text-lg">
                       {guest.insights.sentiment === "EXCELLENT" && "👑 Excellent"}
                       {guest.insights.sentiment === "SATISFIED" && "😊 Satisfied"}
                       {guest.insights.sentiment === "NEUTRAL" && "😐 Neutral"}
                       {guest.insights.sentiment === "FRUSTRATED" && "⚠️ Frustrated"}
                     </span>
                     <p className="text-xs text-gray-500 leading-relaxed">
                       Sentiment is automatically aggregated by reviewing reservation flags, communications logs, and past check-out ratings.
                     </p>
                   </div>
                 </div>

                 {/* Dynamic outreach action suggestions */}
                 <div className="space-y-3">
                   <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Next Recommended Staff Action</p>
                   <div className="p-4 rounded-xl border border-gray-200 hover:border-slate-900/10 transition-colors flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-gradient-to-r from-transparent to-gray-50/10">
                     <div>
                       <p className="text-xs font-bold text-gray-900">Send Loyalty Welcome Back Email Offer</p>
                       <p className="text-xxs text-gray-500 mt-0.5">Send a personalized 15% booking discount coupon with complimentary late checkout validation.</p>
                     </div>
                     <button 
                       onClick={() => {
                         setActiveTab("comms");
                         setCommSubject("Loyalty Special Offer: Curated VIP Package");
                         setCommMessage(`Dear ${guest.name || "Guest"},\n\nWe would love to welcome you back! Enjoy a 15% discount on your next reservation with late check-out till 2:00 PM. Code: UNIQUE15\n\nWarm regards,\nGRM Guest Care Team`);
                       }}
                       className="p-1 px-3 bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-extrabold rounded-lg border border-purple-200 transition-colors shrink-0"
                     >
                       Draft Email
                     </button>
                   </div>
                 </div>

               </div>
             )}

          </div>

        </div>

      </div>

    </div>
  );
}
