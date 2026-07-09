import { useEffect, useState } from "react";
import { AnimatedPage } from "../components/AnimatedPage";
import SEO from "../components/SEO";
import { useAuth } from "../contexts/AuthContext";
import { User, LogOut, Calendar } from "lucide-react";
import { db, functions } from "../lib/firebase";
import { collection, query, where, getDocs, orderBy, doc, updateDoc } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { formatCurrency } from "../utils";
import { format } from "date-fns";

export default function Dashboard() {
  const { user, userData, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState("upcoming");
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    const fetchReservations = async () => {
      if (!user) return;
      try {
        const q = query(
          collection(db, "reservations"),
          where("userId", "==", user.uid)
        );
        const snap = await getDocs(q);
        const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a: any, b: any) => {
           const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : new Date(a.createdAt).getTime();
           const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : new Date(b.createdAt).getTime();
           return timeB - timeA;
        });
        setReservations(data);
      } catch (err) {
        console.error("Error fetching reservations", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReservations();
  }, [user]);

  const confirmCancel = async () => {
    if (!cancellingId) return;
    try {
      const resDocRef = doc(db, 'reservations', cancellingId);
      await updateDoc(resDocRef, {
        status: 'CANCELLED',
        updatedAt: new Date()
      });
      setReservations(prev => prev.map(r => r.id === cancellingId ? { ...r, status: "CANCELLED" } : r));
      setCancellingId(null);
    } catch (e: any) {
      console.error("Cancellation failed", e);
      setCancelError(e.message || "Failed to cancel reservation.");
    }
  };

  const upcomingReservations = reservations.filter(r => new Date(r.checkInDate) >= new Date(new Date().setHours(0,0,0,0)));
  const pastReservations = reservations.filter(r => new Date(r.checkInDate) < new Date(new Date().setHours(0,0,0,0)));

  const displayReservations = activeTab === "upcoming" ? upcomingReservations : pastReservations;

  return (
    <AnimatedPage className="min-h-[100dvh] pt-24 pb-20 bg-paper">
      <SEO 
        title="My Dashboard"
        description="View and manage your reservations at Kamojamas."
        url="https://kamojamas.com/dashboard"
      />
      <div className="container mx-auto px-6 lg:px-12">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-16">
          {/* Sidebar */}
          <aside className="w-full lg:w-1/4">
            <div className="bg-white p-6 shadow-xl border border-gray-100 mb-8">
              <div className="w-20 h-20 rounded-full bg-oxblood/5 flex items-center justify-center mb-6 text-oxblood">
                <User size={32} />
              </div>
              <h2 className="font-serif text-2xl text-oxblood mb-2">{userData?.name || user?.displayName || user?.email}</h2>
              <p className="text-gray-500 text-sm mb-6 pb-6 border-b border-gray-100">{user?.email}</p>
              
              <nav className="space-y-2">
                <button 
                  onClick={() => setActiveTab("upcoming")}
                  className={`w-full text-left px-4 py-3 text-sm font-medium transition-colors ${activeTab === "upcoming" ? "bg-oxblood text-white" : "text-gray-600 hover:bg-gray-50"}`}
                >
                  Upcoming Stays
                </button>
                <button 
                  onClick={() => setActiveTab("past")}
                  className={`w-full text-left px-4 py-3 text-sm font-medium transition-colors ${activeTab === "past" ? "bg-oxblood text-white" : "text-gray-600 hover:bg-gray-50"}`}
                >
                  Past Reservations
                </button>
                <button 
                  onClick={() => signOut()}
                  className="w-full text-left px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                >
                  <LogOut size={16} /> Sign Out
                </button>
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <main className="w-full lg:w-3/4">
             <div className="mb-8 flex justify-between items-end">
                <h1 className="text-3xl font-serif text-oxblood">
                   {activeTab === "upcoming" ? "Upcoming Stays" : "Past Reservations"}
                </h1>
                <span className="text-gray-500 text-sm">{displayReservations.length} reservations</span>
             </div>

             {loading ? (
                <div className="text-center py-20 text-gray-400">Loading...</div>
             ) : displayReservations.length === 0 ? (
                <div className="bg-white p-12 text-center shadow-xl border border-gray-100">
                   <Calendar size={48} className="mx-auto text-gray-300 mb-4" />
                   <h3 className="text-xl font-serif text-oxblood mb-2">No reservations found</h3>
                   <p className="text-gray-500 text-sm">You do not have any {activeTab} reservations.</p>
                </div>
             ) : (
                <div className="grid gap-6">
                   {displayReservations.map(res => (
                      <div key={res.id} className="bg-white p-6 md:p-8 shadow-xl border border-gray-100 flex flex-col md:flex-row gap-6 justify-between group hover:border-gold transition-colors duration-500">
                         <div className="flex-1">
                            <div className="flex items-center gap-3 mb-4">
                               <div className={`flex items-center gap-2.5 px-3 py-1.5 border shadow-sm rounded-full text-[10px] uppercase tracking-wider font-bold ${
                                 res.status === 'CONFIRMED' ? 'bg-green-50 border-green-100 text-green-700' :
                                 res.status === 'CANCELLED' ? 'bg-red-50 border-red-100 text-red-700' : 
                                 'bg-yellow-50 border-yellow-100 text-yellow-700'
                               }`}>
                                  {res.status}
                               </div>
                               <span className="text-xs text-gray-400 font-mono">ID: {res.bookingNumber || res.id.slice(0, 8)}</span>
                            </div>
                            <h3 className="text-xl font-serif text-oxblood mb-4">{res.roomName}</h3>
                            <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm text-gray-600">
                               <div>
                                  <span className="block text-[10px] text-gray-400 uppercase tracking-widest mb-1">Check-in</span>
                                  <span className="font-medium">{res.checkInDate ? format(new Date(res.checkInDate + 'T00:00:00'), "MMM dd, yyyy") : 'N/A'}</span>
                               </div>
                               <div>
                                  <span className="block text-[10px] text-gray-400 uppercase tracking-widest mb-1">Check-out</span>
                                  <span className="font-medium">{res.checkOutDate ? format(new Date(res.checkOutDate + 'T00:00:00'), "MMM dd, yyyy") : 'N/A'}</span>
                               </div>
                               <div>
                                  <span className="block text-[10px] text-gray-400 uppercase tracking-widest mb-1">Guests</span>
                                  <span className="font-medium">{res.guests} Guests</span>
                               </div>
                               <div>
                                  <span className="block text-[10px] text-gray-400 uppercase tracking-widest mb-1">Total</span>
                                  <span className="font-serif text-gold font-medium">{formatCurrency(res.totalAmount || 0)}</span>
                               </div>
                            </div>
                         </div>
                         
                         {['PENDING', 'CONFIRMED'].includes(res.status) && (
                            <div className="flex justify-end gap-3 mt-4 md:mt-0 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-6">
                               <button onClick={() => setCancellingId(res.id)} className="px-6 py-2 border border-red-200 text-red-600 text-[10px] uppercase tracking-[0.2em] font-bold hover:bg-red-50 hover:border-red-300 transition-colors h-fit">
                                  Cancel
                               </button>
                            </div>
                         )}
                      </div>
                   ))}
                </div>
             )}
          </main>
        </div>
      </div>

      {cancellingId && (
         <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white p-8 max-w-sm w-full shadow-2xl">
               <h3 className="text-xl font-serif text-oxblood mb-4">Cancel Reservation</h3>
               <p className="text-sm text-gray-600 mb-8">Are you sure you want to cancel this reservation? This action cannot be undone.</p>
               {cancelError && (
                 <p className="text-red-600 text-sm mb-4">{cancelError}</p>
               )}
               <div className="flex gap-4">
                  <button onClick={() => { setCancellingId(null); setCancelError(null); }} className="flex-1 py-3 text-xs uppercase tracking-widest font-bold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">Abort</button>
                  <button onClick={confirmCancel} className="flex-1 py-3 text-xs uppercase tracking-widest font-bold bg-red-600 text-white hover:bg-red-700 transition-colors">Confirm</button>
               </div>
            </div>
         </div>
      )}
    </AnimatedPage>
  );
}
