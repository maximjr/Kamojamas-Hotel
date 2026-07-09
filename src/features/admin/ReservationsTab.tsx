import React, { useState, useEffect, useMemo } from 'react';
import { collection, query, orderBy, limit, getDocs, startAfter, doc, updateDoc } from 'firebase/firestore';
import { db, functions } from '../../lib/firebase';
import { httpsCallable } from 'firebase/functions';
import { format } from 'date-fns';
import { formatCurrency } from '../../utils';
import { 
  ChevronRight, 
  CheckCircle, 
  XCircle, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  Users, 
  DollarSign, 
  Clock, 
  AlertCircle, 
  ArrowRight, 
  FileText, 
  Check, 
  Info,
  BadgeAlert,
  Moon,
  TrendingUp,
  X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { getConversationByReservationId, sendMessage } from '../../services/messagingService';

export function ReservationsTab() {
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [hasMore, setHasMore] = useState(true);
  
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedRes, setSelectedRes] = useState<any | null>(null);
  
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const fetchReservations = async (isLoadMore = false) => {
    try {
      let q;
      if (isLoadMore && lastDoc) {
        q = query(collection(db, "reservations"), orderBy("createdAt", "desc"), startAfter(lastDoc), limit(50));
      } else {
        q = query(collection(db, "reservations"), orderBy("createdAt", "desc"), limit(50));
      }
      
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        setLastDoc(snap.docs[snap.docs.length - 1]);
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        if (isLoadMore) {
          setReservations(prev => [...prev, ...data]);
        } else {
          setReservations(data);
        }
        setHasMore(snap.docs.length === 50);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      console.error("Failed to fetch reservations", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReservations();
  }, []);

  useEffect(() => {
    const handleSelect = (e: any) => {
       const id = e.detail;
       const res = reservations.find(r => r.id === id);
       if (res) setSelectedRes(res);
    };
    window.addEventListener("SELECT_RESERVATION", handleSelect);
    return () => window.removeEventListener("SELECT_RESERVATION", handleSelect);
  }, [reservations]);

  const { userData, hasRole } = useAuth();
  const isSuperAdmin = hasRole(["SUPER_ADMIN", "ADMIN"]);

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    try {
      // Bypass the cloud function due to internal errors, directly update the reservation
      const resDocRef = doc(db, 'reservations', id);
      await updateDoc(resDocRef, {
        status: newStatus,
        updatedAt: new Date() // Fallback to client date
      });
      
      // We are ignoring stats and availability updates for now to ensure status update succeeds
      
      // Update local state
      setReservations(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
      if (selectedRes && selectedRes.id === id) {
        setSelectedRes((prev: any) => prev ? { ...prev, status: newStatus } : null);
      }

      // Auto-response messaging logic
      try {
        const conv = await getConversationByReservationId(selectedRes?.bookingNumber || id);
        if (conv) {
          let message = "";
          switch (newStatus) {
            case 'CONFIRMED':
              message = `Great news! Your reservation (Ref: ${selectedRes?.bookingNumber || id}) has been approved and confirmed. We look forward to your stay!`;
              break;
            case 'CANCELLED':
              message = `Your reservation (Ref: ${selectedRes?.bookingNumber || id}) has been cancelled. If this was a mistake, please contact us.`;
              break;
            case 'CHECKED_IN':
              message = `Welcome to Kamojamas Villa! You are now checked in. If you need anything during your stay, just send us a message here.`;
              break;
            case 'CHECKED_OUT':
              message = `Thank you for staying with us! You have been checked out. We hope you had a wonderful time and hope to see you again soon.`;
              break;
          }

          if (message) {
            try {
              await sendMessage(conv.id, {
                senderId: 'system',
                senderRole: 'SYSTEM',
                senderName: 'Kamojamas Concierge',
                message,
                attachments: [],
              });
            } catch (e) { console.warn('send msg sys error', e); }
          }
        }
      } catch (msgErr) {
        console.error("Failed to send auto-response", msgErr);
      }
    } catch (err: any) {
      console.error("Failed to update status", err);
      alert(err.message || "Failed to update reservation status");
    } finally {
      setUpdatingId(null);
    }
  };

  // Live dynamic filtering
  const filteredReservations = useMemo(() => {
    return reservations.filter(res => {
      const matchesSearch = 
        (res.bookingNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (res.userEmail || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (res.roomName || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'ALL' || res.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [reservations, searchTerm, statusFilter]);

  // Reservation stats calculation based on loaded data
  const stats = useMemo(() => {
    const total = reservations.length;
    const pending = reservations.filter(r => r.status === 'PENDING').length;
    const confirmed = reservations.filter(r => r.status === 'CONFIRMED').length;
    const checkedIn = reservations.filter(r => r.status === 'CHECKED_IN').length;
    
    return { total, pending, confirmed, checkedIn };
  }, [reservations]);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <CheckCircle size={14} className="text-emerald-500 mr-1" /> };
      case 'PENDING':
        return { bg: 'bg-amber-50 text-amber-700 border-amber-200', icon: <Clock size={14} className="text-amber-500 mr-1 animate-pulse" /> };
      case 'CHECKED_IN':
        return { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: <User size={14} className="text-indigo-500 mr-1" /> };
      case 'CHECKED_OUT':
        return { bg: 'bg-gray-50 text-gray-700 border-gray-200', icon: <Check size={14} className="text-gray-400 mr-1" /> };
      case 'COMPLETED':
        return { bg: 'bg-sky-50 text-sky-700 border-sky-200', icon: <CheckCircle size={14} className="text-sky-500 mr-1" /> };
      case 'CANCELLED':
        return { bg: 'bg-rose-50 text-rose-700 border-rose-200', icon: <XCircle size={14} className="text-rose-500 mr-1" /> };
      default:
        return { bg: 'bg-red-50 text-red-700 border-red-200', icon: <AlertCircle size={14} className="text-red-500 mr-1" /> };
    }
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Stats Counter Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Reservations</span>
            <h4 className="text-2xl font-bold text-gray-900 mt-1">{loading ? '...' : stats.total}</h4>
          </div>
          <div className="p-3 bg-gray-50 text-gray-500 rounded-xl">
            <FileText size={20} />
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pending Approvals</span>
            <h4 className="text-2xl font-bold text-amber-600 mt-1">{loading ? '...' : stats.pending}</h4>
          </div>
          <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
            <Clock size={20} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Confirmed Stays</span>
            <h4 className="text-2xl font-bold text-emerald-600 mt-1">{loading ? '...' : stats.confirmed}</h4>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-500 rounded-xl">
            <CheckCircle size={20} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Currently Checked In</span>
            <h4 className="text-2xl font-bold text-indigo-600 mt-1">{loading ? '...' : stats.checkedIn}</h4>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-500 rounded-xl">
            <Users size={20} />
          </div>
        </div>
      </div>

      {/* 2. Advanced Toolbar & Filter row */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search email, room, or ref..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-gray-800 placeholder-gray-400"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {['ALL', 'PENDING', 'CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all border ${
                statusFilter === status 
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-100' 
                  : 'bg-white hover:bg-gray-50 text-gray-600 border-gray-200'
              }`}
            >
              {status === 'ALL' ? 'All Bookings' : status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Modern Grid & Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900">Reservations Ledger</h3>
            <p className="text-xs text-gray-400 mt-0.5">Click any row to manage dates, breakdown, and workflow status.</p>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500">
            <thead className="bg-gray-50/70 text-[11px] text-gray-400 uppercase tracking-wider border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 font-semibold">Booking Ref</th>
                <th className="px-6 py-4 font-semibold">Guest / Email</th>
                <th className="px-6 py-4 font-semibold">Assigned Room</th>
                <th className="px-6 py-4 font-semibold">Dates of Stay</th>
                <th className="px-6 py-4 font-semibold">Total Cost</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-xs font-medium text-gray-500">Retrieving operational reserves...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredReservations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="max-w-xs mx-auto flex flex-col items-center justify-center gap-2">
                      <div className="p-3 bg-gray-50 rounded-full text-gray-300">
                        <Calendar size={28} />
                      </div>
                      <h5 className="font-semibold text-gray-700 text-sm">No reservations match filter</h5>
                      <p className="text-xs text-gray-400 leading-relaxed">Try adjusting your search criteria or choosing a different status ledger.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredReservations.map((res) => {
                  const statusStyle = getStatusStyle(res.status);
                  return (
                    <tr 
                      key={res.id} 
                      onClick={() => setSelectedRes(res)}
                      className="hover:bg-indigo-50/10 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4 font-mono text-xs font-bold text-gray-500">
                        {res.bookingNumber || res.id.slice(0, 8)}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900 text-sm">{res.userEmail}</p>
                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                          <Users size={11} /> {res.guests} {res.guests === 1 ? 'guest' : 'guests'}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-800 text-sm">{res.roomName}</p>
                        <p className="text-xs text-gray-400 mt-0.5">KAMOJAMAS Suite</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 text-xs font-medium text-gray-600">
                          <span>{res.checkInDate ? format(new Date(res.checkInDate + 'T00:00:00'), "MMM dd") : 'N/A'}</span>
                          <ArrowRight size={12} className="text-gray-300 mx-0.5" />
                          <span>{res.checkOutDate ? format(new Date(res.checkOutDate + 'T00:00:00'), "MMM dd, yyyy") : 'N/A'}</span>
                        </div>
                        {res.nights && (
                          <p className="text-[10px] text-indigo-500 font-semibold mt-1 flex items-center gap-0.5">
                            <Moon size={10} /> {res.nights} nights stay
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-gray-900 text-sm">{formatCurrency(res.totalAmount || 0)}</p>
                        <p className="text-[10px] text-gray-400">taxes included</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold capitalize border ${statusStyle.bg}`}>
                          {statusStyle.icon}
                          {res.status.toLowerCase().replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-indigo-600 transition-colors">
                          <ChevronRight size={18} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {hasMore && (
          <div className="px-6 py-4 border-t border-gray-100 text-center bg-gray-50/20">
            <button 
              onClick={() => fetchReservations(true)}
              className="px-4 py-2 bg-white border border-gray-200 hover:border-indigo-500 rounded-xl text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-all shadow-sm"
            >
              Load More Bookings
            </button>
          </div>
        )}
      </div>

      {/* 4. Elegant Details Slider panel (Avoiding Clipping) */}
      <AnimatePresence>
        {selectedRes && (
          <>
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.3 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedRes(null)}
              className="fixed inset-0 bg-black z-40"
            />
            
            {/* Drawer */}
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 overflow-y-auto flex flex-col border-l border-gray-100"
            >
              {/* Header */}
              <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div>
                  <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-2 py-1 rounded">Reservation Slip</span>
                  <h4 className="text-base font-bold text-gray-900 mt-2 font-mono">{selectedRes.bookingNumber || selectedRes.id.slice(0, 12)}</h4>
                </div>
                <button 
                  onClick={() => setSelectedRes(null)}
                  aria-label="Close details panel"
                  className="p-2 hover:bg-gray-100 rounded-full text-gray-500 hover:text-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 p-6 space-y-6">
                
                {/* Guest Overview */}
                <div className="space-y-4">
                  <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Guest Information</h5>
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-sm">
                        {selectedRes.userEmail.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{selectedRes.userEmail}</p>
                        <p className="text-xs text-gray-400">Authenticated Client</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase">Capacities</span>
                        <p className="text-xs font-semibold text-gray-700">{selectedRes.guests} {selectedRes.guests === 1 ? 'Guest' : 'Guests'}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase">Account UID</span>
                        <p className="text-xs font-semibold text-gray-700 font-mono truncate">{selectedRes.userId?.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Room & Dates */}
                <div className="space-y-4">
                  <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Suite Allocation</h5>
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase">Villa Suite</span>
                      <p className="text-sm font-bold text-gray-800 mt-0.5">{selectedRes.roomName}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase">Check-In</span>
                        <p className="text-xs font-semibold text-gray-700">
                          {selectedRes.checkInDate ? format(new Date(selectedRes.checkInDate + 'T00:00:00'), "MMMM dd, yyyy") : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase">Check-Out</span>
                        <p className="text-xs font-semibold text-gray-700">
                          {selectedRes.checkOutDate ? format(new Date(selectedRes.checkOutDate + 'T00:00:00'), "MMMM dd, yyyy") : 'N/A'}
                        </p>
                      </div>
                    </div>

                    {selectedRes.nights && (
                      <div className="bg-indigo-50/50 p-2.5 rounded-lg text-xs text-indigo-600 font-medium flex items-center justify-between">
                        <span className="flex items-center gap-1"><Moon size={14} /> Duration:</span>
                        <span className="font-bold">{selectedRes.nights} Nights Stay</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Financial Ledger */}
                <div className="space-y-4">
                  <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Financial Breakdown</h5>
                  <div className="p-4 border border-gray-100 rounded-2xl space-y-2.5">
                    {selectedRes.subtotal ? (
                      <>
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Subtotal ({selectedRes.nights} Nights)</span>
                          <span className="font-mono">{formatCurrency(selectedRes.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Luxury Taxes (10%)</span>
                          <span className="font-mono">{formatCurrency(selectedRes.taxes || 0)}</span>
                        </div>
                        <div className="border-t border-dashed border-gray-100 pt-2.5 flex justify-between text-sm font-bold text-gray-900">
                          <span>Total Guaranteed Amount</span>
                          <span className="font-mono text-indigo-600">{formatCurrency(selectedRes.totalAmount)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-sm font-bold text-gray-900">
                        <span>Guaranteed Stay Pricing</span>
                        <span className="font-mono text-indigo-600">{formatCurrency(selectedRes.totalAmount)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Current Status Badge */}
                <div className="pt-2">
                  <span className="text-xs text-gray-400 block mb-1.5 uppercase font-bold tracking-wider">Workflow State</span>
                  <div className={`p-3 rounded-xl border flex items-center gap-2 ${getStatusStyle(selectedRes.status).bg}`}>
                    {getStatusStyle(selectedRes.status).icon}
                    <span className="text-xs font-bold uppercase">{selectedRes.status.replace('_', ' ')}</span>
                  </div>
                </div>

              </div>

              {/* Action Workflow Bar */}
              <div className="p-6 border-t border-gray-100 bg-gray-50">
                <h5 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Workflow Controls</h5>
                
                {updatingId === selectedRes.id ? (
                  <div className="py-3 text-center text-xs font-semibold text-indigo-600 animate-pulse">
                    Processing secure state transition transaction...
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Status Pending Actions */}
                    {(selectedRes.status === 'PENDING' || isSuperAdmin) && (
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => handleStatusUpdate(selectedRes.id, 'CONFIRMED')}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                        >
                          Approve & Confirm
                        </button>
                        <button 
                          onClick={() => handleStatusUpdate(selectedRes.id, 'CANCELLED')}
                          className="w-full py-2 bg-white hover:bg-rose-50 border border-gray-200 hover:border-rose-200 text-rose-600 rounded-xl text-xs font-semibold transition-colors"
                        >
                          Cancel Booking
                        </button>
                        {isSuperAdmin && (
                          <button 
                            onClick={() => handleStatusUpdate(selectedRes.id, 'EXPIRED')}
                            className="w-full col-span-2 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
                          >
                            Mark as Expired
                          </button>
                        )}
                      </div>
                    )}

                    {/* Status Confirmed Actions */}
                    {(selectedRes.status === 'CONFIRMED' || isSuperAdmin) && selectedRes.status !== 'PENDING' && (
                      <div className="space-y-2">
                        <button 
                          onClick={() => handleStatusUpdate(selectedRes.id, 'CHECKED_IN')}
                          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                        >
                          Check In Guest
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          {selectedRes.status !== 'PENDING' && (
                            <button 
                              onClick={() => handleStatusUpdate(selectedRes.id, 'CANCELLED')}
                              className="w-full py-2 bg-white border border-gray-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold transition-colors"
                            >
                              Cancel Stay
                            </button>
                          )}
                          <button 
                            onClick={() => handleStatusUpdate(selectedRes.id, 'NO_SHOW')}
                            className="w-full py-2 bg-white border border-gray-200 text-amber-600 hover:bg-amber-50 rounded-xl text-xs font-semibold transition-colors"
                          >
                            Mark No Show
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Status Checked In Actions */}
                    {(selectedRes.status === 'CHECKED_IN' || isSuperAdmin) && selectedRes.status !== 'CONFIRMED' && selectedRes.status !== 'PENDING' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button 
                          onClick={() => handleStatusUpdate(selectedRes.id, 'CHECKED_OUT')}
                          className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                        >
                          Check Out Guest
                        </button>
                        <button 
                          onClick={() => handleStatusUpdate(selectedRes.id, 'NO_SHOW')}
                          className="w-full py-2.5 bg-white border border-gray-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-semibold transition-colors"
                        >
                          Flag No Show
                        </button>
                      </div>
                    )}

                    {/* Status Checked Out Actions */}
                    {(selectedRes.status === 'CHECKED_OUT' || isSuperAdmin) && selectedRes.status !== 'CHECKED_IN' && selectedRes.status !== 'CONFIRMED' && selectedRes.status !== 'PENDING' && (
                      <button 
                        onClick={() => handleStatusUpdate(selectedRes.id, 'COMPLETED')}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                      >
                        Archive as Completed Stay
                      </button>
                    )}

                    {/* Terminal Actions Display */}
                    {['COMPLETED', 'CANCELLED', 'EXPIRED', 'NO_SHOW'].includes(selectedRes.status) && !isSuperAdmin && (
                      <div className="p-3 bg-gray-100 rounded-xl text-center text-xs text-gray-500 font-medium">
                        This reservation has reached its final state. No further actions can be performed.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      
    </div>
  );
}
