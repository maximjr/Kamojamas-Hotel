import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { RoomData } from '../types';

let cachedRooms: RoomData[] | null = null;
let roomsSubscriberCount = 0;

export function useRooms(includeUnpublished: boolean = false) {
  const [rooms, setRooms] = useState<RoomData[]>(cachedRooms || []);
  const [loading, setLoading] = useState(!cachedRooms);

  useEffect(() => {
    if (!db) {
       console.warn("Firebase initialized in limited mode.");
       setRooms([]);
       setLoading(false);
       return;
    }

    roomsSubscriberCount++;
    console.log("useRooms: Fetching 'rooms' collection...");
    const q = query(collection(db, 'rooms'));
    
    const unsub = onSnapshot(q, async (snapshot) => {
        if (!snapshot.empty) {
            let fetchedRooms = snapshot.docs.map(doc => {
              const data = doc.data();
              const r = {
                id: doc.id,
                roomId: data.roomId || doc.id,
                roomNumber: data.roomNumber || data.id || 'N/A',
                roomName: data.roomName || data.name || 'Unnamed Room',
                roomType: data.roomType || data.category || 'Standard',
                description: data.description || '',
                pricePerNight: Number(data.pricePerNight) || Number(data.price) || 0,
                currency: data.currency || 'USD',
                capacity: Number(data.capacity) || 1,
                beds: Number(data.beds) || 1,
                bathrooms: Number(data.bathrooms) || 1,
                amenities: data.amenities || data.features || [],
                images: data.images || (data.image ? [data.image] : []),
                thumbnail: data.thumbnail || data.image || '',
                status: data.status || (data.isMaintenance ? 'MAINTENANCE' : 'AVAILABLE'),
                isPublished: data.isPublished !== false,
                isArchived: data.isArchived === true,
                featured: !!data.featured,
                createdAt: data.createdAt,
                updatedAt: data.updatedAt,
                createdBy: data.createdBy,
                updatedBy: data.updatedBy,
                offset: data.offset
              } as RoomData;
              
              if (r.roomName && r.roomName.toLowerCase().includes('twin') && r.roomName.toLowerCase().includes('executive')) {
                r.thumbnail = 'https://i.imgur.com/mYTXeWr.jpg';
                r.images = [r.thumbnail];
              }
              
              return r;
            }).filter(r => !r.isArchived);
            
            fetchedRooms.sort((a, b) => a.pricePerNight - b.pricePerNight);
            cachedRooms = fetchedRooms;
            
            if (!includeUnpublished) {
                setRooms(fetchedRooms.filter(r => r.isPublished));
            } else {
                setRooms(fetchedRooms);
            }
        } else {
            setRooms([]);
            cachedRooms = [];
        }
        setLoading(false);
    }, (error) => {
        console.error("useRooms snapshot error:", error);
        setRooms(cachedRooms || []);
        setLoading(false);
    });

    return () => {
        roomsSubscriberCount--;
        unsub();
    };
  }, [includeUnpublished]);

  return { rooms, loading };
}

// Dynamic currency decorator based on price magnitude
export function formatRoomPrice(priceStr: string | number): string {
  const cleanPrice = String(priceStr).replace(/,/g, '');
  const numValue = Number(cleanPrice);
  if (isNaN(numValue)) {
    return String(priceStr);
  }
  if (numValue >= 3000) {
    return `₦${numValue.toLocaleString()}`;
  }
  return `$${numValue.toLocaleString()}`;
}

