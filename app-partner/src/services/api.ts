import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  Doctor,
  Establishment,
  PracticeLocation,
  DoctorScheduleSlot,
  TemporaryOverride,
  PartnerUser,
  PartnerAccount,
  TeamView,
  CreatedInvite,
  LiveUpdate,
  LivePatch,
  PlatformMeta,
  EstablishmentStats,
  StatRange
} from '../types';

const DEFAULT_API_HOST = Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
const API_BASE_URL = `${process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_HOST}/api/v1`;

const TOKEN_KEY = '@doctimings_partner_token';
const ESTABLISHMENT_KEY = '@doctimings_partner_current_establishment_id';

const SECURE_TOKEN_KEY = 'doctimings_partner_token';

const tokenStore = {
  get: () => (Platform.OS === 'web' ? AsyncStorage.getItem(TOKEN_KEY) : SecureStore.getItemAsync(SECURE_TOKEN_KEY)),
  set: (value: string) =>
    Platform.OS === 'web' ? AsyncStorage.setItem(TOKEN_KEY, value) : SecureStore.setItemAsync(SECURE_TOKEN_KEY, value),
  clear: () => (Platform.OS === 'web' ? AsyncStorage.removeItem(TOKEN_KEY) : SecureStore.deleteItemAsync(SECURE_TOKEN_KEY))
};

const REQUEST_TIMEOUT_MS = 15000;

export type ApiResult<T> = { success: boolean; status?: number; data?: T; error?: { code?: string; message: string } };

export type EstablishmentEdit = Partial<Pick<Establishment, 'phone' | 'address' | 'proprietorName' | 'licenseNumber'>>;

export type ScheduleInput = {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  practiceLocationId?: string;
  shiftName?: string;
  maxTokens?: number;
};

export type OverrideInput = {
  doctorId: string;
  establishmentId: string;
  date: string;
  overrideType: 'unavailable' | 'changed' | 'additional';
  publicReason: string;
  startTime?: string;
  endTime?: string;
};

const OFFLINE_MESSAGE = 'No internet connection. Check your connection and try again.';
const TIMEOUT_MESSAGE = 'The server is taking too long to respond. Check your connection and try again.';

const mapOverride = (o: any): TemporaryOverride => ({
  id: o.id,
  doctorId: o.doctorId,
  doctorName: o.doctorName,
  establishmentId: o.establishmentId,
  establishmentName: o.establishmentName,
  overrideDate: o.date,
  overrideType: o.overrideType,
  note: o.publicReason ?? '',
  standardShift: o.standardShift ?? undefined,
  startTime: o.newStartTime ?? undefined,
  endTime: o.newEndTime ?? undefined,
  reportedBy: o.reportedBy ?? undefined,
  createdAt: o.createdAt
});

const withoutEmpty = <T extends Record<string, unknown>>(data: T) =>
  Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined && v !== '')) as Partial<T>;

class ApiService {
  private token: string | null = null;
  private unauthorizedListener: (() => void) | null = null;

  onUnauthorized(listener: (() => void) | null) {
    this.unauthorizedListener = listener;
  }

  async initToken(): Promise<string | null> {
    try {
      this.token = await tokenStore.get();
      const legacyKeys = Platform.OS === 'web' ? ['@docnear_partner_token'] : [TOKEN_KEY, '@docnear_partner_token'];
      await AsyncStorage.multiRemove(legacyKeys).catch(() => {});
      return this.token;
    } catch {
      return null;
    }
  }

  async setToken(token: string | null): Promise<void> {
    this.token = token;
    if (token) {
      await tokenStore.set(token);
    } else {
      await tokenStore.clear().catch(() => {});
    }
  }

  getToken(): string | null {
    return this.token;
  }

  async getSavedEstablishmentId(): Promise<string | null> {
    try {
      return (await AsyncStorage.getItem(ESTABLISHMENT_KEY)) || (await AsyncStorage.getItem('@docnear_partner_current_establishment_id'));
    } catch {
      return null;
    }
  }

  async saveEstablishmentId(id: string): Promise<void> {
    try {
      await AsyncStorage.setItem(ESTABLISHMENT_KEY, id);
    } catch {}
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResult<T>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string>),
      };
      if (this.token) headers.Authorization = `Bearer ${this.token}`;

      const res = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers, signal: controller.signal });
      const json = await res.json().catch(() => null);

      if (res.status === 401 && this.token && !endpoint.startsWith('/auth/login')) {
        this.unauthorizedListener?.();
      }

      if (!res.ok || !json?.success) {
        return {
          success: false,
          status: res.status,
          error: json?.error || { message: res.status >= 500 ? 'Something went wrong on our side. Please try again shortly.' : `Request failed (${res.status})` },
        };
      }

      return { success: true, status: res.status, data: json.data };
    } catch (e) {
      return {
        success: false,
        error: { code: 'NETWORK', message: (e as Error)?.name === 'AbortError' ? TIMEOUT_MESSAGE : OFFLINE_MESSAGE },
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async getAccount() {
    return this.request<PartnerAccount>('/auth/partner');
  }

  async activate(data: { code: string; name: string; email: string; phone: string; password: string }) {
    const res = await this.request<{ token: string; user: PartnerUser }>('/auth/activate', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (res.success && res.data?.token) {
      await this.setToken(res.data.token);
    }
    return res;
  }

  async changePassword(currentPassword: string, newPassword: string) {
    const res = await this.request<{ token: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.success && res.data?.token) {
      await this.setToken(res.data.token);
    }
    return res;
  }

  async getTeam(establishmentId: string) {
    return this.request<TeamView>(`/establishments/${establishmentId}/access`);
  }

  async inviteStaff(establishmentId: string, data: { name: string; phone: string }) {
    return this.request<CreatedInvite>(`/establishments/${establishmentId}/invitations`, {
      method: 'POST',
      body: JSON.stringify({ ...data, role: 'Staff' }),
    });
  }

  async removeMember(establishmentId: string, memberId: string) {
    return this.request<unknown>(`/establishments/${establishmentId}/members/${memberId}`, { method: 'DELETE' });
  }

  async cancelInvite(id: string) {
    return this.request<unknown>(`/admin/invitations/${id}`, { method: 'DELETE' });
  }

  async searchDirectory(search: string) {
    return this.request<Doctor[]>(`/doctors?search=${encodeURIComponent(search)}&limit=20`);
  }

  async submitClaim(
    doctorId: string,
    data: { claimantName: string; phone: string; email?: string; registrationNumber: string; message?: string }
  ) {
    return this.request<{ id: string }>(`/doctors/${doctorId}/claims`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(email: string, password: string) {
    const res = await this.request<{ token: string; user: PartnerUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.success && res.data?.token) {
      await this.setToken(res.data.token);
    }
    return res;
  }

  async getMe() {
    return this.request<PartnerUser>('/auth/me');
  }

  async logout() {
    await this.setToken(null);
    await AsyncStorage.multiRemove([ESTABLISHMENT_KEY, '@docnear_partner_current_establishment_id']).catch(() => {});
  }

  async getEstablishments() {
    return this.request<Establishment[]>('/establishments');
  }

  async getEstablishmentById(id: string) {
    return this.request<Establishment>(`/establishments/${id}`);
  }

  async updateEstablishment(id: string, data: EstablishmentEdit) {
    return this.request<Establishment>(`/establishments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async confirmEstablishment(id: string) {
    return this.request<Establishment>(`/establishments/${id}`, { method: 'PUT', body: '{}' });
  }

  async getPracticeLocations(establishmentId: string) {
    return this.request<PracticeLocation[]>(`/establishments/${establishmentId}/locations`);
  }

  async addPracticeLocation(
    establishmentId: string,
    data: { name: string; roomDesignation: string; floor?: string }
  ) {
    return this.request<PracticeLocation>(`/establishments/${establishmentId}/locations`, {
      method: 'POST',
      body: JSON.stringify({
        establishmentId,
        name: data.name,
        roomDesignation: data.roomDesignation,
        floor: data.floor || 'Ground Floor',
      }),
    });
  }

  async getDoctors(params: { establishmentId?: string; specialty?: string; q?: string } = {}) {
    const query = new URLSearchParams();
    if (params.establishmentId) query.append('establishmentId', params.establishmentId);
    if (params.specialty) query.append('specialty', params.specialty);
    if (params.q) query.append('search', params.q);
    query.append('limit', '200');

    return this.request<Doctor[]>(`/doctors?${query.toString()}`);
  }

  async getDoctorById(id: string) {
    return this.request<Doctor>(`/doctors/${id}`);
  }

  async createDoctor(data: {
    fullName: string;
    specialty: string;
    registrationNumber?: string;
    council?: string;
    qualifications?: string;
    experienceYears?: number;
    primaryPhone?: string;
    email?: string;
    affiliatedEstablishmentIds: string[];
  }) {
    return this.request<Doctor>('/doctors', {
      method: 'POST',
      body: JSON.stringify(withoutEmpty(data)),
    });
  }

  async confirmDoctor(id: string) {
    return this.request<Doctor>(`/doctors/${id}`, { method: 'PUT', body: '{}' });
  }

  async getSchedules(params: { doctorId?: string; establishmentId?: string } = {}) {
    const query = new URLSearchParams(withoutEmpty(params) as Record<string, string>).toString();
    return this.request<DoctorScheduleSlot[]>(`/schedules${query ? `?${query}` : ''}`);
  }

  async createSchedule(data: ScheduleInput & { doctorId: string; establishmentId: string }) {
    return this.request<DoctorScheduleSlot>('/schedules', {
      method: 'POST',
      body: JSON.stringify(withoutEmpty(data)),
    });
  }

  async updateSchedule(id: string, data: Partial<ScheduleInput>) {
    return this.request<DoctorScheduleSlot>(`/schedules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(withoutEmpty(data)),
    });
  }

  async deleteSchedule(id: string) {
    return this.request<{ success: boolean }>(`/schedules/${id}`, {
      method: 'DELETE',
    });
  }

  async getOverrides(params: { doctorId?: string; establishmentId?: string } = {}) {
    const query = new URLSearchParams(withoutEmpty(params) as Record<string, string>).toString();
    const res = await this.request<any[]>(`/schedules/overrides${query ? `?${query}` : ''}`);
    return { ...res, data: res.data?.map(mapOverride) } as ApiResult<TemporaryOverride[]>;
  }

  async createOverride(data: OverrideInput) {
    const res = await this.request<any>('/schedules/overrides', {
      method: 'POST',
      body: JSON.stringify({
        doctorId: data.doctorId,
        establishmentId: data.establishmentId,
        date: data.date,
        overrideType: data.overrideType,
        newStartTime: data.startTime,
        newEndTime: data.endTime,
        publicReason: data.publicReason.trim(),
      }),
    });
    return { ...res, data: res.data ? mapOverride(res.data) : undefined } as ApiResult<TemporaryOverride>;
  }

  async getLive(params: { doctorId?: string; establishmentId?: string }) {
    const query = new URLSearchParams(withoutEmpty(params) as Record<string, string>).toString();
    return this.request<LiveUpdate[]>(`/live${query ? `?${query}` : ''}`);
  }

  async updateLive(doctorId: string, establishmentId: string, patch: LivePatch) {
    return this.request<LiveUpdate>(`/live/${doctorId}/${establishmentId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  async clearLive(doctorId: string, establishmentId: string) {
    return this.request<unknown>(`/live/${doctorId}/${establishmentId}`, { method: 'DELETE' });
  }

  async getMeta() {
    return this.request<PlatformMeta>('/meta');
  }

  async getEstablishmentStats(establishmentId: string, days: StatRange) {
    return this.request<EstablishmentStats>(`/establishments/${establishmentId}/stats?days=${days}`);
  }

  async deleteOverride(id: string) {
    return this.request<{ success: boolean }>(`/schedules/overrides/${id}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiService();
