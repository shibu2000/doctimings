export type AvailabilityStatus =
  | 'available_today'
  | 'scheduled_today'
  | 'unknown'
  | 'not_available'
  | 'delayed';

export type EstablishmentType =
  | 'Pharmacy'
  | 'Clinic'
  | 'Doctor Chamber'
  | 'Polyclinic'
  | 'Diagnostic Center'
  | 'Nursing Home'
  | 'Hospital';

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type OverrideType = 'unavailable' | 'changed' | 'additional';

export type VerificationStatus = 'Verified' | 'Needs Review' | 'Pending';

export type PlanName = 'Free' | 'Partner';

export type LiveStatus = 'late' | 'arrived' | 'left';

export interface LiveUpdate {
  id: string;
  doctorId: string;
  establishmentId: string;
  date: string;
  status: LiveStatus;
  expectedAt: string | null;
  currentToken: number | null;
  tokensFull: boolean;
  note: string;
  updatedBy: string;
  updatedAt: string;
}

export interface LivePatch {
  status?: LiveStatus;
  expectedAt?: string | null;
  currentToken?: number | null;
  advanceToken?: true;
  tokensFull?: boolean;
  note?: string;
}

export interface SessionWindow {
  start: string;
  end: string;
  kind: 'regular' | 'changed' | 'extra';
}

export interface LiveSitting {
  key: string;
  doctorId: string;
  doctorName: string;
  establishmentId: string;
  establishmentName: string;
  sessions: SessionWindow[];
  live: LiveUpdate | null;
  canUse: boolean;
  planExpired: boolean;
}

export interface PartnerUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'Partner' | 'Staff' | 'Super Admin' | 'Operations Admin' | 'District Lead' | 'Verifier' | 'Patient';
  status?: string;
}

export interface PracticeLocation {
  id: string;
  establishmentId: string;
  name: string;
  roomDesignation: string;
  floor?: string;
  isActive: boolean;
  assignedDoctorsCount?: number;
}

export interface Establishment {
  id: string;
  name: string;
  type: EstablishmentType;
  district: string;
  subDistrict: string;
  address: string;
  pinCode: string;
  phone: string;
  proprietorName: string;
  licenseNumber: string;
  latitude: number;
  longitude: number;
  verificationStatus: VerificationStatus;
  accountStatus: 'Platform Managed' | 'Invitation Pending' | 'Account Active';
  isActive: boolean;
  memberRole?: 'Owner' | 'Staff';
  plan?: PlanName;
  planExpiresAt?: string | null;
  activePlan?: PlanName;
  features?: string[];
  practiceLocations?: PracticeLocation[];
  createdAt?: string;
  updatedAt?: string;
}

export interface DoctorScheduleSlot {
  id: string;
  doctorId: string;
  establishmentId: string;
  practiceLocationId?: string;
  locationName?: string;
  doctorName?: string;
  establishmentName?: string;
  roomNumber?: string;
  dayOfWeek: DayOfWeek;
  shiftName: string;
  startTime: string;
  endTime: string;
  tokenPolicy?: string;
  maxTokens?: number;
  isActive: boolean;
  updatedAt?: string;
}

export interface TemporaryOverride {
  id: string;
  scheduleId?: string;
  doctorId: string;
  doctorName?: string;
  establishmentId: string;
  establishmentName?: string;
  overrideDate: string;
  overrideType: OverrideType;
  note: string;
  standardShift?: string;
  startTime?: string;
  endTime?: string;
  reportedBy?: string;
  createdAt?: string;
}

export interface Doctor {
  id: string;
  fullName: string;
  specialty: string;
  registrationNumber: string;
  council: string;
  qualifications: string;
  experienceYears: number;
  primaryPhone: string;
  email?: string;
  languages: string[];
  photoUrl?: string;
  verificationStatus: VerificationStatus;
  isActive: boolean;
  affiliatedEstablishmentIds?: string[];
  schedules?: DoctorScheduleSlot[];
  createdAt?: string;
  updatedAt?: string;
}

export type AccessRole = 'Owner' | 'Staff' | 'Doctor';

export interface PartnerAccount {
  user: { id: string; name: string; email: string; role: string };
  establishments: Establishment[];
  doctor: (Doctor & { establishments: Establishment[] }) | null;
}

export interface TeamMemberView {
  id: string;
  role: 'Owner' | 'Staff';
  userId: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  lastActive: string | null;
}

export interface InvitationView {
  id: string;
  role: string;
  name: string;
  phone: string;
  expiresAt: string;
}

export interface TeamView {
  members: TeamMemberView[];
  invitations: InvitationView[];
}

export interface CreatedInvite {
  invitation: InvitationView;
  code: string;
}

export interface PlatformMeta {
  specialties: string[];
  establishmentTypes: string[];
  plans: string[];
}

export type StatRange = 7 | 30 | 90;

export interface StatTotals {
  views: number;
  calls: number;
  directions: number;
  shares: number;
}

export type StatMetric = keyof StatTotals;

export interface DailyStat extends StatTotals {
  date: string;
}

export interface DoctorStat extends StatTotals {
  doctorId: string;
  fullName: string;
}

export interface EstablishmentStats {
  days: StatRange;
  locked: boolean;
  totals: StatTotals;
  previousTotals: StatTotals | null;
  daily: DailyStat[];
  doctors: DoctorStat[];
}
