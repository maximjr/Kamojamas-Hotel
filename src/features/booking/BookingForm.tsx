import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, setDoc, where } from 'firebase/firestore';
import { db, functions } from '../../lib/firebase';
import { httpsCallable } from 'firebase/functions';
import { createConversation, sendMessage } from '../../services/messagingService';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils';

export default function BookingForm() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    roomId: '',
    checkInDate: '',
    checkOutDate: '',
    guests: 1
  });

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        console.log("Fetching active rooms from 'rooms' collection...");
        if (!db) {
           setRooms([]);
           setLoading(false);
           return;
        }

        const q = query(collection(db, 'rooms'));
        const snap = await getDocs(q);
        console.log(`Firestore returned ${snap.docs.length} documents matching query.`);
        let roomsData = snap.docs.map(doc => {
          const data = doc.data() as any;
          console.log(`Room mapped: ID=${doc.id}, Name=${data.name}, isArchived=${data.isArchived}, isPublished=${data.isPublished}`);
          return { id: doc.id, ...data };
        }).filter((r: any) => r.isArchived !== true && r.isPublished !== false);
        
        setRooms(roomsData);
        if (roomsData.length > 0) {
          setFormData(prev => ({ ...prev, roomId: roomsData[0].id }));
        }
      } catch (err) {
        console.error("Failed to fetch rooms", err);
        setRooms([]);
      } finally {
        setLoading(false);
      }
    };
    fetchRooms();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const calculateTotal = () => {
    if (!formData.roomId || !formData.checkInDate || !formData.checkOutDate) return 0;
    const room = rooms.find(r => r.id === formData.roomId);
    if (!room) return 0;
    
    const checkIn = new Date(formData.checkInDate + 'T00:00:00');
    const checkOut = new Date(formData.checkOutDate + 'T00:00:00');
    
    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime()) || checkOut <= checkIn) return 0;
    
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Parse room price
    const price = typeof room.pricePerNight === 'string' ? parseFloat(room.pricePerNight.replace(/[^0-9.-]+/g, "")) : (room.pricePerNight || 0);
    return price * diffDays;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    if (!user) {
      setError("Please log in to make a reservation.");
      return;
    }

    setSubmitting(true);
    
    try {
      const totalAmount = calculateTotal();
      
      const createReservationCall = httpsCallable(functions, 'createReservation');
      
      const result = await createReservationCall({
        roomId: formData.roomId,
        checkInDate: formData.checkInDate,
        checkOutDate: formData.checkOutDate,
        guests: Number(formData.guests),
        totalAmount
      });
      
      const data = result.data as any;
      
      setSuccess(`Reservation successful! Your booking number is ${data.bookingNumber}`);

      // Auto-create conversation
      try {
        const convId = await createConversation({
          guestId: user.uid,
          guestName: user.displayName || user.email || 'Guest',
          guestEmail: user.email || '',
          guestPhone: '',
          priority: 'MEDIUM',
          reservationId: data.reservationId || data.bookingNumber,
        });

        await sendMessage(convId, {
          senderId: 'system',
          senderRole: 'SYSTEM',
          senderName: 'Hotel Concierge',
          message: `Welcome ${user.displayName || 'Guest'}! Thank you for choosing Kamojamas Villa Hotel & Suite. Your reservation (Ref: ${data.bookingNumber}) has been received. Let us know if you need any assistance such as airport pickup or early check-in.`,
          attachments: [],
        });
      } catch (err) {
        console.error("Failed to auto-create conversation", err);
      }

      // Reset form
      setFormData(prev => ({
        ...prev,
        checkInDate: '',
        checkOutDate: '',
        guests: 1
      }));
    } catch (err: any) {
      console.error("Booking error:", err);
      setError(err.message || "An error occurred while making your reservation.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading rooms...</div>;
  }

  const total = calculateTotal();

  return (
    <div className="bg-white p-8 shadow-xl max-w-4xl mx-auto w-full border border-gray-100">
      <h2 className="text-2xl font-serif text-oxblood mb-6">Make a Reservation</h2>
      
      {rooms.length === 0 ? (
        <div className="p-8 text-center bg-gray-50 border border-gray-200">
          <p className="text-gray-600 font-medium">There are currently no rooms available for booking.</p>
          <p className="text-gray-500 text-sm mt-2">Please check back later or contact us for more information.</p>
        </div>
      ) : (
        <>
          {error && (
            <div className="bg-red-50 text-red-700 p-4 mb-6 text-sm border border-red-100">
              {error}
            </div>
          )}
          
          {success && (
            <div className="bg-green-50 text-green-700 p-4 mb-6 text-sm border border-green-100">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2">Room Type</label>
                <select 
                  name="roomId" 
                  value={formData.roomId} 
                  onChange={handleChange}
                  required
                  className="w-full border-b border-gray-300 py-2 bg-transparent focus:outline-none focus:border-gold transition-colors text-sm"
                >
                  <option value="" disabled>Select a room</option>
                  {rooms.map(room => (
                    <option key={room.id} value={room.id}>{room.roomName}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2">Guests</label>
                <input 
                  type="number" 
                  name="guests" 
                  min="1" 
                  max="10" 
                  value={formData.guests} 
                  onChange={handleChange}
                  required
                  className="w-full border-b border-gray-300 py-2 bg-transparent focus:outline-none focus:border-gold transition-colors text-sm"
                />
              </div>
              
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2">Check-In</label>
                <input 
                  type="date" 
                  name="checkInDate" 
                  value={formData.checkInDate} 
                  onChange={handleChange}
                  required
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full border-b border-gray-300 py-2 bg-transparent focus:outline-none focus:border-gold transition-colors text-sm"
                />
              </div>
              
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-2">Check-Out</label>
                <input 
                  type="date" 
                  name="checkOutDate" 
                  value={formData.checkOutDate} 
                  onChange={handleChange}
                  required
                  min={formData.checkInDate || new Date().toISOString().split('T')[0]}
                  className="w-full border-b border-gray-300 py-2 bg-transparent focus:outline-none focus:border-gold transition-colors text-sm"
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between pt-6 border-t border-gray-100">
              <div>
                <span className="block text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">Estimated Total</span>
                <span className="text-2xl font-serif text-oxblood">{formatCurrency(total)}</span>
              </div>
              
              <button 
                type="submit" 
                disabled={submitting}
                className="bg-oxblood text-white px-8 py-3 text-xs uppercase tracking-widest font-bold hover:bg-gold transition-colors disabled:opacity-50"
              >
                {submitting ? 'Processing...' : 'Book Now'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
