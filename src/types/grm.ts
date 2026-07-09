export type LoyaltyTier = "Standard" | "Silver" | "Gold" | "Platinum";

export type GuestSegment = "VIP High Roller" | "Repeat Loyalist" | "New Guest" | "Slipping / Dormant" | "Prospect";

export interface CommunicationLog {
  id: string;
  guestId: string;
  timestamp: any; // Firestore Timestamp or Date
  type: "EMAIL" | "SMS" | "CALL" | "IN_PERSON" | "SYSTEM";
  subject: string;
  message: string;
  senderName: string;
  status: "SENT" | "PENDING" | "DELIVERED" | "READ";
}

interface GuestPreferences {
  dietary?: string[];
  bedPreferences?: string;
  roomFloor?: string;
  specialService?: string[];
  temperature?: number;
  pillowType?: string;
  customRequests?: string;
}

export interface SpendingCategory {
  category: string; // e.g. Room, Spa, Dining, Room Service, Tour
  amount: number;
}

interface GuestInsights {
  ltvRating: "HIGH" | "MEDIUM" | "LOW";
  churnRisk: "HIGH" | "MEDIUM" | "LOW";
  upgradeLikelihood: number; // percentage 0-100
  recommendedOffer: string;
  preferredContact: "EMAIL" | "SMS" | "PHONE";
  nextScheduledTouchpoint?: string;
  sentiment: "EXCELLENT" | "SATISFIED" | "NEUTRAL" | "FRUSTRATED";
}

interface GuestStats {
  recReservations: any[];
  stays: number;
  spend: number;
  nights: number;
  lastVisit: any | null;
  upcoming: number;
}

export interface GuestCRMProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  country?: string;
  role: string;
  createdAt: any;
  isVIP: boolean;
  isRepeat: boolean;
  loyaltyPoints: number;
  loyaltyTier: LoyaltyTier;
  segment: GuestSegment;
  preferences: GuestPreferences;
  adminNotes?: string;
  insights: GuestInsights;
  spendHistory: SpendingCategory[];
  totalStays: number;
  totalNights: number;
  totalSpend: number;
  lastVisitDate: any | null;
  stats: GuestStats;
}
