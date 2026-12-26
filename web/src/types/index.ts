export interface Establishment {
  id: string;
  name: string;
  type: string;
  district: string;
  subDistrict: string;
  address: string;
  pinCode: string;
  phone: string;
  proprietorName?: string;
  licenseNumber?: string;
  latitude: number;
  longitude: number;
  verificationStatus: string;
  accountStatus?: string;
  isActive?: boolean;
  townId?: string;
  updatedAt?: string;
}

export interface PracticeLocation {
  id: string;
  establishmentId: string;
  name: string;
  roomDesignation: string;
  floor: string;
  isActive: boolean;
}

export interface Schedule {
  id: string;
  doctorId: string;
  establishmentId: string;
  practiceLocationId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  shiftName: string;
  roomNumber: string;
  tokenPolicy: string;
  maxTokens: number;
  isActive: boolean;
}

export interface ScheduleOverride {
  id: string;
  doctorId: string;
  establishmentId: string;
  date: string;
  dayOfWeek: string;
  overrideType: "unavailable" | "changed" | "additional";
  standardShift: string;
  newStartTime: string | null;
  newEndTime: string | null;
  publicReason: string;
}

export type AvailabilityStatus = "available" | "cancelled" | "not_today" | "no_schedule";

export interface TodayAvailability {
  isAvailable: boolean;
  status?: AvailabilityStatus;
  day: string;
  date?: string;
  shifts: string[];
  note: string;
}

export type LiveStatusKind = "late" | "arrived" | "left";

export interface Live {
  doctorId: string;
  establishmentId: string;
  status: LiveStatusKind;
  expectedAt: string | null;
  currentToken: number | null;
  tokensFull: boolean;
  note: string;
  updatedAt: string;
}

export interface LiveResponse {
  data: Live[];
  date: string;
}

export interface Doctor {
  id: string;
  fullName: string;
  specialty: string;
  registrationNumber: string;
  council: string;
  qualifications: string;
  experienceYears: number;
  primaryPhone?: string;
  email?: string;
  languages: string[];
  photoUrl?: string;
  verificationStatus: string;
  isActive: boolean;
  updatedAt?: string;
  affiliatedEstablishmentIds: string[];
  distanceKm?: number;
  primaryEstablishment?: Establishment | null;
  affiliatedEstablishments: Establishment[];
  schedules: Schedule[];
  overrides?: ScheduleOverride[];
  todayAvailability: TodayAvailability;
  live?: Live[];
}

export interface SearchApiResponse {
  data: Doctor[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  searchMeta: {
    query: string | null;
    specialty: string | null;
    coordinates: { latitude: number; longitude: number } | null;
    appliedRadiusKm: number;
    autoExpandedRadius: boolean;
    targetDay: string;
  };
}

export interface Town {
  id: string;
  name: string;
  nameBn?: string | null;
  district: string;
  latitude: number;
  longitude: number;
  doctorCount: number;
  establishmentCount: number;
}

export interface SearchLocation {
  name: string;
  district: string;
  latitude: number;
  longitude: number;
  townId?: string;
  source: "gps" | "town";
}

export interface Meta {
  specialties: string[];
  establishmentTypes: string[];
  plans: string[];
}

export type StatEventType = "view" | "call" | "directions" | "share";

export interface SpecialtyCount {
  name: string;
  count: number;
}

export interface DirectoryTownSummary {
  id: string;
  name: string;
  nameBn: string | null;
  district: string;
  doctorCount: number;
  establishmentCount: number;
  specialties: SpecialtyCount[];
}

export interface DirectoryIndex {
  towns: DirectoryTownSummary[];
  doctors: { id: string; fullName: string; specialty: string; townIds: string[]; establishmentIds: string[]; updatedAt: string }[];
  establishments: { id: string; name: string; type: string; townId: string; updatedAt: string }[];
}

export interface TownRef {
  id: string;
  name: string;
  nameBn: string | null;
  district: string;
}

export interface DirectoryDoctor extends Omit<Doctor, "affiliatedEstablishments" | "todayAvailability" | "primaryEstablishment"> {
  townIds: string[];
  establishments?: Establishment[];
  overrides: ScheduleOverride[];
  live: Live[];
}

export interface TownDirectory {
  town: TownRef & { latitude: number; longitude: number; doctorCount: number; establishmentCount: number };
  specialty: string | null;
  specialties: SpecialtyCount[];
  doctors: DirectoryDoctor[];
  establishments: (Establishment & { townId: string; doctorCount: number })[];
}

export interface ClinicDirectory extends Establishment {
  townId: string;
  town: TownRef;
  doctorCount: number;
  doctors: DirectoryDoctor[];
}
