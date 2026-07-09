import React, { useState, useMemo, useEffect } from "react";
import { format, differenceInDays } from "date-fns";
import { doc, updateDoc, collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  Filter, 
  Download, 
  Star, 
  Clock, 
  Calendar, 
  DollarSign, 
  MessageCircle, 
  X, 
  User, 
  LayoutDashboard, 
  ListFilter,
  Plus, 
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Inbox
} from "lucide-react";

import { GuestDashboard } from "./grm/GuestDashboard";
import { GuestProfileView } from "./grm/GuestProfileView";
import { GuestCRMProfile, CommunicationLog, GuestSegment, LoyaltyTier, SpendingCategory } from "../../types/grm";

export function UsersTab({ users = [], getDate, reservations = [] }: any) {
  const [viewMode, setViewMode] = useState<"dashboard" | "list" | "profile">("dashboard");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("All");
  
  // Selected Profile state
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);

  // Live Communication touchpoint lists
  const [communications, setCommunications] = useState<CommunicationLog[]>([]);

  // Firestore Snapshot setup for communications
  useEffect(() => {
    if (!db) {
      setCommunications([]);
      return;
    }

    try {
      const q = query(collection(db, "grm_communications"), orderBy("timestamp", "desc"));
      const unsub = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const fetchedComms = snapshot.docs.map(doc => ({ 
            id: doc.id, 
            ...doc.data() 
          })) as any[];
          
          setCommunications(fetchedComms);
        } else {
          setCommunications([]);
        }
      }, (err) => {
        console.warn("Could not retrieve grm_communications snapshot", err);
        setCommunications([]);
      });

      return () => unsub();
    } catch (e) {
      console.warn("Error setting up Firestore listener", e);
      setCommunications([]);
    }
  }, [users]);

  // Dynamically compute/augment Guest GRM records based on underlying Users list and Live Reservations
  const enrichedGuests = useMemo<GuestCRMProfile[]>(() => {
    return users.map((u: any) => {
      // 1. Compute physical stays stats
      let totalStays = 0;
      let totalSpend = 0;
      let totalNights = 0;
      let lastVisitDate: Date | null = null;
      const recReservations: any[] = [];

      reservations.forEach((res: any) => {
        let matches = false;
        if (res.userId === u.id) matches = true;
        else if (!res.userId && (res.userEmail === u.email || res.userName === u.name)) {
          matches = true;
        }

        if (matches) {
          recReservations.push(res);
          if (res.status !== "CANCELLED") {
            totalStays += 1;
            totalSpend += Number(res.totalPrice) || 0;

            const ci = res.checkIn ? getDate(res.checkIn) : null;
            const co = res.checkOut ? getDate(res.checkOut) : null;
            if (ci && co) {
              const nights = differenceInDays(co, ci);
              if (nights > 0) totalNights += nights;
            }

            if (res.status === "CHECKED_OUT") {
              if (!lastVisitDate || (ci && ci > lastVisitDate)) {
                lastVisitDate = ci;
              }
            }
          }
        }
      });

      // 2. Compute Segment
      const isVIP = u.isVIP || totalStays >= 5 || totalSpend >= 5000;
      const isRepeat = totalStays > 1;

      let segment: GuestSegment = "Prospect";
      if (isVIP) segment = "VIP High Roller";
      else if (isRepeat) segment = "Repeat Loyalist";
      else if (totalStays === 1) {
        // Evaluate if slipping
        if (lastVisitDate) {
          const daysSinceLast = differenceInDays(new Date(), lastVisitDate);
          if (daysSinceLast > 180) {
            segment = "Slipping / Dormant";
          } else {
            segment = "New Guest";
          }
        } else {
          segment = "New Guest";
        }
      }

      // 3. Compute loyalty points & tier (1 point per $10 spent if not stored on profile doc)
      const loyaltyPoints = u.loyaltyPoints !== undefined ? u.loyaltyPoints : Math.round(totalSpend * 0.1);
      let loyaltyTier: LoyaltyTier = "Standard";
      if (loyaltyPoints >= 4000) loyaltyTier = "Platinum";
      else if (loyaltyPoints >= 1500) loyaltyTier = "Gold";
      else if (loyaltyPoints >= 500) loyaltyTier = "Silver";

      // 4. Compute ancillary spending distribution categories (for rich graphics)
      const spendingHistory: SpendingCategory[] = [
        { category: "Rooms", amount: Math.round(totalSpend * 0.76) },
        { category: "Dining & Room Service", amount: Math.round(totalSpend * 0.13) },
        { category: "Spa & Wellness", amount: Math.round(totalSpend * 0.07) },
        { category: "Tours & Excursions", amount: Math.round(totalSpend * 0.04) }
      ];

      // 5. Compute Predictive Insights Model
      const ltvRating = totalSpend > 3000 ? "HIGH" as const : (totalSpend > 800 ? "MEDIUM" as const : "LOW" as const);
      const churnRisk = segment === "Slipping / Dormant" ? "HIGH" as const : (segment === "New Guest" ? "MEDIUM" as const : "LOW" as const);
      const upgradeLikelihood = Math.min(95, 25 + totalStays * 15 + (isVIP ? 20 : 0));
      
      let recommendedOffer = "Recommend the standard seasonal package offering 10% room discount code: STAND10";
      if (segment === "VIP High Roller") {
        recommendedOffer = "Recommend Premium Suite upgrades with complimentary bottle of reserve champagne at arrival. Contact directly to present presidential options.";
      } else if (segment === "Repeat Loyalist") {
        recommendedOffer = "Offer complimentary spa access & late checkout (2:00 PM) on next booking. Prompt with personalized discount return code: LOYAL15";
      } else if (segment === "New Guest") {
        recommendedOffer = "Invite to the brand loyalty points program showing next milestone benefits. Offer complimentary welcome beverage.";
      } else if (segment === "Slipping / Dormant") {
        recommendedOffer = "Re-engage with high-value check-back offer (20% select rooms package + waived resort fees) with customized checkup email.";
      }

      const sentiment = totalStays >= 4 ? "EXCELLENT" as const : (totalStays >= 1 ? "SATISFIED" as const : "NEUTRAL" as const);

      const preferences = {
        dietary: u.preferences?.dietary || [],
        bedPreferences: u.preferences?.bedPreferences || "King Bed",
        roomFloor: u.preferences?.roomFloor || "High Floor",
        temperature: u.preferences?.temperature || 21,
        pillowType: u.preferences?.pillowType || "Feather Down",
        customRequests: u.preferences?.customRequests || "Quiet room, away from elevator and road noises."
      };

      return {
        id: u.id,
        name: u.name || "Unnamed Guest",
        email: u.email || "no-email@hotel.com",
        phone: u.phone || "",
        country: u.country || "United States",
        role: u.role || "CUSTOMER",
        createdAt: u.createdAt,
        isVIP,
        isRepeat,
        loyaltyPoints,
        loyaltyTier,
        segment,
        preferences,
        adminNotes: u.adminNotes || "Regular leisure guest. Enjoys calm ocean breeze alignments.",
        spendHistory: spendingHistory,
        totalStays,
        totalNights,
        totalSpend,
        lastVisitDate,
        insights: {
          ltvRating,
          churnRisk,
          upgradeLikelihood,
          recommendedOffer,
          preferredContact: "EMAIL",
          sentiment
        },
        stats: {
          recReservations,
          stays: totalStays,
          spend: totalSpend,
          nights: totalNights,
          lastVisit: lastVisitDate,
          upcoming: recReservations.filter(r => r.status === "CONFIRMED" || r.status === "PENDING").length
        }
      };
    });
  }, [users, reservations, getDate]);

  // Filtered views lists for table search
  const filteredGuestsList = useMemo(() => {
    return enrichedGuests.filter(g => {
      const matchSearch = g.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          g.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (g.phone && g.phone.includes(searchTerm));
      
      const matchFilter = filterType === "All" ||
                          (filterType === "VIP" && g.isVIP) ||
                          (filterType === "Repeat" && g.isRepeat) ||
                          (filterType === "New" && g.segment === "New Guest") ||
                          (filterType === "Dormant" && g.segment === "Slipping / Dormant") ||
                          (filterType === "Prospect" && g.segment === "Prospect");

      return matchSearch && matchFilter;
    }).sort((a, b) => b.totalSpend - a.totalSpend); // Sort by spenders desc
  }, [enrichedGuests, searchTerm, filterType]);

  // Set selected guest
  const selectedGuestCRM = useMemo(() => {
    if (!selectedGuestId) return null;
    return enrichedGuests.find(g => g.id === selectedGuestId) || null;
  }, [selectedGuestId, enrichedGuests]);

  // Export Customer List to CSV
  const handleExportCSV = () => {
    try {
      const headers = ["Guest ID", "Name", "Email", "Phone", "Segment", "Loyalty Tier", "Loyalty Points", "Total Stays", "Total Nights", "Total Spend", "Last Visit"];
      const rows = filteredGuestsList.map(g => [
        g.id,
        g.name,
        g.email,
        g.phone || "",
        g.segment,
        g.loyaltyTier,
        g.loyaltyPoints,
        g.totalStays,
        g.totalNights,
        g.totalSpend,
        g.lastVisitDate ? format(g.lastVisitDate, "yyyy-MM-dd") : "Never"
      ]);

      const csvContent = "data:text/csv;charset=utf-8," + 
        [headers.join(","), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `hotel_guest_crm_${format(new Date(), "yyyy_MM_dd")}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("Export failure:", e);
    }
  };

  // Local sync triggers for profile adjustments
  const handleUpdateGuestLocal = (updatedGuest: GuestCRMProfile) => {
    // If we've mutated a guest (VIP status or Points change), we update the selected profile state
    // The users prop itself may lag slightly due to Firestore roundtrips, but we keep interactive state snappy
    setSelectedGuestId(updatedGuest.id);
  };

  const handleAddCommunicationLocal = (newLog: CommunicationLog) => {
    setCommunications(prev => [newLog, ...prev]);
  };

  // Quick helper to filter straight from dashboard segment clicks
  const handleSetFilterFromDashboard = (filter: string) => {
    setFilterType(filter);
    setViewMode("list");
  };

  return (
    <div className="space-y-6">
      
      {/* Upper Navigation Tabs wrapper */}
      {viewMode !== "profile" && (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode("dashboard")}
              className={`px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all ${
                viewMode === "dashboard" 
                  ? "bg-slate-900 text-white shadow-sm" 
                  : "bg-gray-50 text-gray-500 hover:text-black hover:bg-gray-100"
              }`}
              id="grm-tab-analytics"
            >
              <LayoutDashboard size={14} /> Global Analytics CRM
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all ${
                viewMode === "list" 
                  ? "bg-slate-900 text-white shadow-sm" 
                  : "bg-gray-50 text-gray-500 hover:text-black hover:bg-gray-100"
              }`}
              id="grm-tab-guest-list"
            >
              <ListFilter size={14} /> Guest Directories
            </button>
          </div>

          {viewMode === "list" && (
            <button 
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-black text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Download size={13} /> Export Directories
            </button>
          )}
        </div>
      )}

      {/* RENDER ACTIVE GRM MODAL SECTION */}
      <AnimatePresence mode="wait">
        
        {/* VIEW 1: OUTREACH DASHBOARD */}
        {viewMode === "dashboard" && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
          >
            <GuestDashboard 
              enrichedGuests={enrichedGuests}
              onSelectGuest={(guest) => {
                setSelectedGuestId(guest.id);
                setViewMode("profile");
              }}
              onSetFilterType={handleSetFilterFromDashboard}
              communications={communications}
            />
          </motion.div>
        )}

        {/* VIEW 2: FULLY-FILTERABLE GUEST DIRECTORY LIST */}
        {viewMode === "list" && (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25 }}
            className="space-y-4"
          >
            
            {/* Search filter bars */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between">
              
              <div className="relative flex-1 w-full max-w-lg">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Query guest names, emails, mobile keys..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 focus:border-slate-900 focus:bg-white rounded-xl text-xs focus:outline-none transition-all"
                  id="grm-list-search"
                />
              </div>

              {/* Segment filter tabs */}
              <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                <span className="text-xxs font-black text-gray-400 uppercase tracking-widest flex items-center gap-1 shrink-0">
                  <SlidersHorizontal size={10} /> Segments:
                </span>
                {[
                  { id: "All", label: "All Database" },
                  { id: "VIP", label: "VIP Only" },
                  { id: "Repeat", label: "Repeaters" },
                  { id: "New", label: "New Guests" },
                  { id: "Dormant", label: "Dormant" },
                  { id: "Prospect", label: "Prospects" }
                ].map((tier) => (
                  <button
                    key={tier.id}
                    onClick={() => setFilterType(tier.id)}
                    className={`px-3 py-1.5 rounded-lg text-xxs font-bold uppercase tracking-wider transition-all border whitespace-nowrap shrink-0 ${
                      filterType === tier.id 
                        ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                        : "bg-gray-50 hover:bg-gray-100 text-gray-500 border-gray-200"
                    }`}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>

            </div>

            {/* Guest database list table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead className="bg-gray-50/70 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Guest Profile Summary</th>
                      <th className="px-6 py-4">Segment & Status badges</th>
                      <th className="px-6 py-4 text-center">Stays logged</th>
                      <th className="px-6 py-4 text-center">Nights</th>
                      <th className="px-6 py-4 text-right">Ancillary Spend LTV</th>
                      <th className="px-6 py-4">Checking logs</th>
                      <th className="px-6 py-4 text-right">Action links</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredGuestsList.map((g) => (
                      <tr 
                        key={g.id} 
                        onClick={() => {
                          setSelectedGuestId(g.id);
                          setViewMode("profile");
                        }}
                        className="hover:bg-gray-50/50 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className="w-9 h-9 rounded-full bg-slate-900/5 text-indigo-600 font-bold text-xs flex items-center justify-center">
                                {g.name.charAt(0)}
                              </div>
                              {g.isVIP && (
                                <span className="absolute -top-0.5 -right-0.5 p-0.5 bg-yellow-400 rounded-full border border-white" />
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">{g.name}</p>
                              <p className="text-gray-400 mt-0.5 font-medium">{g.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1.5 max-w-[190px]">
                            {/* Segment Tag */}
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                              g.segment === "VIP High Roller" ? "bg-yellow-50 text-yellow-700 ring-1 ring-yellow-600/10" :
                              g.segment === "Repeat Loyalist" ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/10" :
                              g.segment === "New Guest" ? "bg-teal-50 text-teal-700 ring-1 ring-teal-600/10" :
                              g.segment === "Slipping / Dormant" ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/10" :
                              "bg-gray-50 text-gray-600 border border-gray-100"
                            }`}>
                              {g.segment === "Slipping / Dormant" ? "Dormant" : g.segment}
                            </span>

                            {/* Loyalty level badge */}
                            {g.loyaltyPoints > 0 && (
                              <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                g.loyaltyTier === "Platinum" ? "bg-purple-100 text-purple-800" :
                                g.loyaltyTier === "Gold" ? "bg-amber-100 text-amber-800" :
                                g.loyaltyTier === "Silver" ? "bg-slate-100 text-slate-800" :
                                "bg-gray-100 text-gray-600"
                              }`}>
                                <Sparkles size={8} /> {g.loyaltyTier}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-6 py-4 text-center font-bold text-gray-900">{g.totalStays}</td>
                        <td className="px-6 py-4 text-center font-medium text-gray-500">{g.totalNights}</td>
                        <td className="px-6 py-4 text-right font-black text-gray-900">${g.totalSpend.toLocaleString()}</td>
                        
                        <td className="px-6 py-4 text-gray-500">
                          {g.lastVisitDate ? (
                            <div className="flex items-center gap-1.5">
                              <Calendar size={12} className="text-gray-400" />
                              <span>{format(g.lastVisitDate, "MMM dd, yyyy")}</span>
                            </div>
                          ) : (
                            <span className="text-gray-300">No checked visits</span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-right">
                          <button className="px-2.5 py-1.5 rounded-lg text-xxs font-bold tracking-wider text-indigo-600 border border-transparent group-hover:border-slate-900/10 group-hover:bg-slate-900/[0.02] transition-all uppercase">
                            Open GRM Profile
                          </button>
                        </td>

                      </tr>
                    ))}

                    {filteredGuestsList.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-20 text-center">
                          <Inbox className="mx-auto text-gray-300 mb-2" size={36} />
                          <p className="font-semibold text-gray-900 text-sm">No Guest profiles match the query</p>
                          <p className="text-gray-500 text-xs mt-0.5">Try clearing filter parameters or adjusting terms.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </motion.div>
        )}

        {/* VIEW 3: GORGEOUS DEDICATED PROFILE VIEW PAGE */}
        {viewMode === "profile" && selectedGuestCRM && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ type: "tween", duration: 0.2 }}
          >
            <GuestProfileView
              guest={selectedGuestCRM}
              getDate={getDate}
              onBack={() => setViewMode("list")}
              onUpdateGuestLocal={handleUpdateGuestLocal}
              allCommunications={communications}
              onAddCommunicationLocal={handleAddCommunicationLocal}
            />
          </motion.div>
        )}

      </AnimatePresence>

    </div>
  );
}
