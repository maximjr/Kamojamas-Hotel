import { doc, updateDoc, setDoc, deleteDoc, serverTimestamp, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { RoomData } from "../types";

const cleanUndefined = <T extends Record<string, any>>(obj: T): T => {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value !== undefined) {
      (acc as any)[key] = value;
    }
    return acc;
  }, {} as T);
};

export const roomService = {
  createRoom: async (data: Omit<RoomData, 'id' | 'roomId' | 'createdAt' | 'updatedAt'>, userId?: string) => {
    const roomId = Math.random().toString(36).substring(2, 10);
    const roomRef = doc(db, "rooms", roomId);
    
    // Remove undefined fields
    const cleanedData = cleanUndefined(data);

    const newRoom: RoomData = {
      ...cleanedData,
      roomId,
      id: roomId,
      status: data.status || 'AVAILABLE',
      isPublished: data.isPublished ?? true,
      isArchived: false,
      featured: data.featured ?? false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: userId,
      updatedBy: userId
    };

    // Make sure we strip undefined from the final object too (e.g. if createdBy/updatedBy is undefined)
    const finalRoom = cleanUndefined(newRoom);

    await setDoc(roomRef, finalRoom);
    return roomId;
  },

  updateRoom: async (roomId: string, data: Partial<RoomData>, userId?: string) => {
    if (!roomId) throw new Error("Room ID is required");
    const roomRef = doc(db, "rooms", roomId);
    
    // Remove undefined fields to prevent Firestore errors
    const cleanedData = cleanUndefined(data);

    await updateDoc(roomRef, {
      ...cleanedData,
      updatedAt: serverTimestamp(),
      ...(userId ? { updatedBy: userId } : {})
    });
  },

  duplicateRoom: async (roomId: string, userId?: string) => {
    if (!roomId) throw new Error("Room ID is required");
    const roomRef = doc(db, "rooms", roomId);
    const snapshot = await getDoc(roomRef);
    if (!snapshot.exists()) throw new Error("Room not found");
    const data = snapshot.data() as RoomData;
    
    const { id, roomId: _oldId, createdAt, updatedAt, createdBy, updatedBy, ...rest } = data;
    const newRoomId = Math.random().toString(36).substring(2, 10);
    const newRoom: RoomData = {
      ...rest,
      roomId: newRoomId,
      roomName: `${data.roomName || ''} (Copy)`,
      roomNumber: `${data.roomNumber || ''} (Copy)`,
      isPublished: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: userId,
      updatedBy: userId
    };

    const finalRoom = cleanUndefined(newRoom);

    await setDoc(doc(db, "rooms", newRoomId), finalRoom);
    return newRoomId;
  },

  archiveRoom: async (roomId: string, userId?: string) => {
    await roomService.updateRoom(roomId, { isArchived: true, isPublished: false }, userId);
  },

  restoreRoom: async (roomId: string, userId?: string) => {
    await roomService.updateRoom(roomId, { isArchived: false }, userId);
  },

  publishRoom: async (roomId: string, userId?: string) => {
    await roomService.updateRoom(roomId, { isPublished: true }, userId);
  },

  unpublishRoom: async (roomId: string, userId?: string) => {
    await roomService.updateRoom(roomId, { isPublished: false }, userId);
  },

  softDeleteRoom: async (roomId: string, userId?: string) => {
    await roomService.updateRoom(roomId, { 
      isArchived: true,
      isPublished: false,
      status: 'OUT_OF_ORDER' 
    }, userId);
  },

  permanentDeleteRoom: async (roomId: string) => {
    if (!roomId) throw new Error("Room ID is required");
    await deleteDoc(doc(db, "rooms", roomId));
  }
};
