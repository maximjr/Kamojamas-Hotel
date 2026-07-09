export interface UserData {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  country?: string;
  role?: "SUPER_ADMIN" | "ADMIN" | "MANAGER" | "RECEPTIONIST" | "ACCOUNTANT" | "STAFF" | "CUSTOMER";
  createdAt?: any;
}

export interface RoomData {
  id?: string;
  roomId?: string;
  roomNumber: string;
  roomName: string;
  roomType: string;
  description: string;
  pricePerNight: number;
  currency: string;
  capacity: number;
  beds: number;
  bathrooms: number;
  amenities: string[];
  images: string[];
  thumbnail: string;
  status: 'AVAILABLE' | 'MAINTENANCE' | 'OCCUPIED' | 'OUT_OF_ORDER';
  isPublished: boolean;
  isArchived: boolean;
  featured: boolean;
  createdAt?: any;
  updatedAt?: any;
  createdBy?: string;
  updatedBy?: string;
  offset?: number;
}


