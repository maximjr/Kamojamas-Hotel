export interface GeneralKPIs {
  occupancyRate: number;
  revenue: number;
  adr: number;
  revPar: number;
  bookings: number;
  checkIns: number;
  checkOuts: number;
}

export interface DayTrend {
  date: Date;
  name: string;
  revenue: number;
  bookings: number;
  occupancy: number; // occupancy rate %
  adr: number;
  revPar: number;
  checkIns: number;
  checkOuts: number;
}

export interface RoomPerformance {
  name: string;
  bookingsCount: number;
  revenueGenerated: number;
  occupancyRate: number;
  adr: number;
  revPar: number;
}

export interface GuestOrigin {
  country: string;
  count: number;
  revenuePercentage: number;
}

export interface LeadTimeGroup {
  range: string; // "Same Day", "1-3 days", "4-7 days", "8-14 days", "15-30 days", "30+ days"
  count: number;
}

export interface StayDurationGroup {
  range: string; // "1 night", "2 nights", "3-4 nights", "5-7 nights", "8+ nights"
  count: number;
}

export interface AnalyticsDataset {
  kpis: GeneralKPIs;
  trends: DayTrend[];
  roomPerformance: RoomPerformance[];
  guestOrigins: GuestOrigin[];
  leadTimes: LeadTimeGroup[];
  stayDurations: StayDurationGroup[];
  bookingSources: { source: string; bookings: number; revenue: number }[];
  retention: { newGuests: number; returningGuests: number };
  anniversaryBookings: number;
}
