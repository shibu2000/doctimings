import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  AccessRole,
  Doctor,
  DoctorScheduleSlot,
  Establishment,
  LivePatch,
  LiveSitting,
  LiveUpdate,
  PracticeLocation,
  TemporaryOverride,
} from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { LIVE_POLL_MS, liveKey, mergeLive, newerOf } from '../utils/live';
import { hasLiveFeature, isPlanExpired } from '../utils/plan';
import { sessionsOn } from '../utils/schedule';
import { todayInIndia } from '../utils/date';

export type LiveResult = { ok: true } | { ok: false; message: string; planRequired?: boolean };

type PendingLive = { count: number; confirmed: LiveUpdate | null };

const LIVE_PLAN_MESSAGE = 'Live status is part of the DocTimings Partner plan.';

interface PartnerContextType {
  currentEstablishment: Establishment | null;
  establishments: Establishment[];
  practiceLocations: PracticeLocation[];
  rosterDoctors: Doctor[];
  schedules: DoctorScheduleSlot[];
  overrides: TemporaryOverride[];
  isLoadingEstablishment: boolean;
  isRosterReady: boolean;
  liveSittings: LiveSitting[];
  isLiveReady: boolean;
  isLiveStale: boolean;
  canUseLive: (establishmentId: string) => boolean;
  refreshLive: () => Promise<void>;
  updateLive: (doctorId: string, establishmentId: string, patch: LivePatch) => Promise<LiveResult>;
  clearLive: (doctorId: string, establishmentId: string) => Promise<LiveResult>;
  accessRole: AccessRole | null;
  isDoctor: boolean;
  canManagePeople: boolean;
  setEstablishment: (est: Establishment) => Promise<void>;
  refreshAll: () => Promise<void>;
  refreshLocations: () => Promise<void>;
  refreshDoctors: () => Promise<void>;
  refreshOverrides: () => Promise<void>;
  refreshSchedules: () => Promise<void>;
}

const noop = async () => {};
const notReady = async (): Promise<LiveResult> => ({ ok: false, message: 'Please try again.' });

const PartnerContext = createContext<PartnerContextType>({
  currentEstablishment: null,
  establishments: [],
  practiceLocations: [],
  rosterDoctors: [],
  schedules: [],
  overrides: [],
  isLoadingEstablishment: false,
  isRosterReady: false,
  liveSittings: [],
  isLiveReady: false,
  isLiveStale: false,
  canUseLive: () => false,
  refreshLive: noop,
  updateLive: notReady,
  clearLive: notReady,
  accessRole: null,
  isDoctor: false,
  canManagePeople: false,
  setEstablishment: noop,
  refreshAll: noop,
  refreshLocations: noop,
  refreshDoctors: noop,
  refreshOverrides: noop,
  refreshSchedules: noop,
});

export const PartnerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, account, user, refreshAccount } = useAuth();
  const [establishments, setEstablishments] = useState<Establishment[]>([]);
  const [currentEstablishment, setCurrentEstablishment] = useState<Establishment | null>(null);
  const [practiceLocations, setPracticeLocations] = useState<PracticeLocation[]>([]);
  const [rosterDoctors, setRosterDoctors] = useState<Doctor[]>([]);
  const [overrides, setOverrides] = useState<TemporaryOverride[]>([]);
  const [schedules, setSchedules] = useState<DoctorScheduleSlot[]>([]);
  const [rosterLoadedFor, setRosterLoadedFor] = useState<string | null>(null);
  const [isLoadingEstablishment, setIsLoadingEstablishment] = useState(false);
  const [doctorDay, setDoctorDay] = useState<{ schedules: DoctorScheduleSlot[]; overrides: TemporaryOverride[] }>({ schedules: [], overrides: [] });
  const [liveUpdates, setLiveUpdates] = useState<LiveUpdate[]>([]);
  const [liveLoadedFor, setLiveLoadedFor] = useState<string | null>(null);
  const [isLiveStale, setIsLiveStale] = useState(false);
  const [planBlocked, setPlanBlocked] = useState<string[]>([]);
  const liveRef = useRef<LiveUpdate[]>([]);
  const pendingRef = useRef(new Map<string, PendingLive>());

  const linkedDoctorId = account?.doctor?.id ?? null;
  const isDoctor = Boolean(linkedDoctorId) && !account?.establishments.length;
  const accessRole: AccessRole | null = isDoctor ? 'Doctor' : currentEstablishment?.memberRole ?? null;
  const canManagePeople = accessRole === 'Owner';
  const establishmentId = currentEstablishment?.id ?? null;
  const liveScope = isDoctor && linkedDoctorId ? `doctor:${linkedDoctorId}` : establishmentId ? `place:${establishmentId}` : null;
  const liveScopeRef = useRef(liveScope);
  liveScopeRef.current = liveScope;

  const commitLive = useCallback((rows: LiveUpdate[]) => {
    liveRef.current = rows;
    setLiveUpdates(rows);
  }, []);

  const putLiveRow = useCallback(
    (key: string, row: LiveUpdate | null) =>
      commitLive([...liveRef.current.filter(r => liveKey(r.doctorId, r.establishmentId) !== key), ...(row ? [row] : [])]),
    [commitLive]
  );

  const clearWorkspace = useCallback(() => {
    setPracticeLocations([]);
    setRosterDoctors([]);
    setOverrides([]);
    setSchedules([]);
    setRosterLoadedFor(null);
  }, []);

  const refreshDoctorDay = useCallback(async () => {
    if (!isDoctor || !linkedDoctorId) return;
    const [slots, changes] = await Promise.all([api.getSchedules({ doctorId: linkedDoctorId }), api.getOverrides({ doctorId: linkedDoctorId })]);
    setDoctorDay(day => ({
      schedules: slots.success && slots.data ? slots.data : day.schedules,
      overrides: changes.success && changes.data ? changes.data : day.overrides,
    }));
  }, [isDoctor, linkedDoctorId]);

  const refreshLocations = useCallback(async () => {
    if (!establishmentId) return;
    const res = await api.getPracticeLocations(establishmentId);
    if (res.success && res.data) setPracticeLocations(res.data);
  }, [establishmentId]);

  const refreshDoctors = useCallback(async () => {
    if (!establishmentId) return;
    if (isDoctor && linkedDoctorId) {
      const res = await api.getDoctorById(linkedDoctorId);
      if (res.success && res.data) setRosterDoctors([res.data]);
    } else {
      const res = await api.getDoctors({ establishmentId });
      if (res.success && res.data) setRosterDoctors(res.data);
    }
    setRosterLoadedFor(establishmentId);
  }, [establishmentId, isDoctor, linkedDoctorId]);

  const refreshSchedules = useCallback(async () => {
    if (!establishmentId) return;
    const res = await api.getSchedules(isDoctor && linkedDoctorId ? { doctorId: linkedDoctorId, establishmentId } : { establishmentId });
    if (res.success && res.data) setSchedules(res.data);
  }, [establishmentId, isDoctor, linkedDoctorId]);

  const refreshOverrides = useCallback(async () => {
    if (!establishmentId) return;
    const res = await api.getOverrides({ establishmentId });
    if (res.success && res.data) setOverrides(res.data);
  }, [establishmentId]);

  const refreshLive = useCallback(async () => {
    const scope = liveScope;
    if (!scope) return;
    const res = await api.getLive(isDoctor && linkedDoctorId ? { doctorId: linkedDoctorId } : { establishmentId: establishmentId ?? undefined });
    if (liveScopeRef.current !== scope) return;
    if (!res.success || !res.data) {
      setIsLiveStale(true);
      setLiveLoadedFor(scope);
      return;
    }
    const pending = pendingRef.current;
    commitLive([
      ...res.data.filter(r => !pending.has(liveKey(r.doctorId, r.establishmentId))),
      ...liveRef.current.filter(r => pending.has(liveKey(r.doctorId, r.establishmentId))),
    ]);
    setIsLiveStale(false);
    setLiveLoadedFor(scope);
  }, [liveScope, isDoctor, linkedDoctorId, establishmentId, commitLive]);

  const loadEstablishments = useCallback(async () => {
    if (!isAuthenticated || !account) return;
    setIsLoadingEstablishment(true);
    try {
      const places = account.establishments.length ? account.establishments : account.doctor?.establishments ?? [];
      setEstablishments(places);
      const savedId = await api.getSavedEstablishmentId();
      const target = places.find(e => e.id === savedId) ?? places[0] ?? null;
      setCurrentEstablishment(target);
      if (target) await api.saveEstablishmentId(target.id);
    } finally {
      setIsLoadingEstablishment(false);
    }
  }, [isAuthenticated, account]);

  useEffect(() => {
    if (isAuthenticated) {
      loadEstablishments();
    } else {
      setCurrentEstablishment(null);
      setEstablishments([]);
      setPlanBlocked([]);
      setDoctorDay({ schedules: [], overrides: [] });
      clearWorkspace();
    }
  }, [isAuthenticated, loadEstablishments, clearWorkspace]);

  useEffect(() => {
    clearWorkspace();
  }, [establishmentId, clearWorkspace]);

  useEffect(() => {
    pendingRef.current.clear();
    commitLive([]);
    setLiveLoadedFor(null);
    setIsLiveStale(false);
  }, [liveScope, commitLive]);

  useEffect(() => {
    if (!establishmentId) return;
    refreshLocations();
    refreshDoctors();
    refreshOverrides();
    refreshSchedules();
    refreshDoctorDay();
  }, [establishmentId, refreshLocations, refreshDoctors, refreshOverrides, refreshSchedules, refreshDoctorDay]);

  useEffect(() => {
    refreshLive();
  }, [refreshLive]);

  const canUseLive = useCallback(
    (placeId: string) => !planBlocked.includes(placeId) && hasLiveFeature(establishments.find(e => e.id === placeId)),
    [establishments, planBlocked]
  );

  const pollLive = useMemo(() => establishments.some(e => canUseLive(e.id)), [establishments, canUseLive]);
  const refreshLiveRef = useRef(refreshLive);
  refreshLiveRef.current = refreshLive;

  useEffect(() => {
    if (!liveScope || !pollLive) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!timer) timer = setInterval(() => refreshLiveRef.current(), LIVE_POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    if (AppState.currentState === 'active') start();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') {
        refreshLiveRef.current();
        start();
      } else {
        stop();
      }
    });
    return () => {
      stop();
      subscription.remove();
    };
  }, [liveScope, pollLive]);

  const runLive = useCallback(
    async (
      doctorId: string,
      placeId: string,
      optimistic: (row: LiveUpdate | null) => LiveUpdate | null,
      send: () => Promise<{ success: boolean; status?: number; data?: unknown; error?: { code?: string; message: string } }>,
      confirm: (data: unknown, previous: LiveUpdate | null) => LiveUpdate | null
    ): Promise<LiveResult> => {
      const scope = liveScopeRef.current;
      const key = liveKey(doctorId, placeId);
      const row = liveRef.current.find(r => liveKey(r.doctorId, r.establishmentId) === key) ?? null;
      const track = pendingRef.current.get(key) ?? { count: 0, confirmed: row };
      track.count += 1;
      pendingRef.current.set(key, track);
      putLiveRow(key, optimistic(row));

      const res = await send();
      if (liveScopeRef.current !== scope) return res.success ? { ok: true } : { ok: false, message: res.error?.message || 'Please try again.' };

      if (res.success) track.confirmed = confirm(res.data, track.confirmed);
      track.count -= 1;
      if (track.count === 0) {
        pendingRef.current.delete(key);
        putLiveRow(key, track.confirmed);
      }
      if (res.success) return { ok: true };

      if (res.status === 402 || res.error?.code === 'PLAN_REQUIRED') {
        setPlanBlocked(list => (list.includes(placeId) ? list : [...list, placeId]));
        refreshAccount();
        return { ok: false, planRequired: true, message: LIVE_PLAN_MESSAGE };
      }
      return { ok: false, message: res.error?.message || 'Not saved. Please try again.' };
    },
    [putLiveRow, refreshAccount]
  );

  const updateLive = useCallback(
    (doctorId: string, placeId: string, patch: LivePatch) =>
      runLive(
        doctorId,
        placeId,
        row => mergeLive(row, patch, { doctorId, establishmentId: placeId, updatedBy: user?.name ?? '' }),
        () => api.updateLive(doctorId, placeId, patch),
        (data, previous) => newerOf(previous, data as LiveUpdate)
      ),
    [runLive, user?.name]
  );

  const clearLive = useCallback(
    (doctorId: string, placeId: string) =>
      runLive(
        doctorId,
        placeId,
        () => null,
        () => api.clearLive(doctorId, placeId),
        () => null
      ),
    [runLive]
  );

  const liveSittings = useMemo<LiveSitting[]>(() => {
    const today = todayInIndia();
    const byKey = new Map(liveUpdates.map(r => [liveKey(r.doctorId, r.establishmentId), r]));
    const build = (doctorId: string, doctorName: string, place: Establishment, day: { schedules: DoctorScheduleSlot[]; overrides: TemporaryOverride[] }) => {
      const sessions = sessionsOn(day.schedules, day.overrides, doctorId, place.id, today);
      if (!sessions.length) return null;
      const key = liveKey(doctorId, place.id);
      return {
        key,
        doctorId,
        doctorName,
        establishmentId: place.id,
        establishmentName: place.name,
        sessions,
        live: byKey.get(key) ?? null,
        canUse: canUseLive(place.id),
        planExpired: isPlanExpired(place),
      };
    };

    let list: (LiveSitting | null)[] = [];
    if (isDoctor && linkedDoctorId) {
      const name = account?.doctor?.fullName ?? user?.name ?? 'You';
      list = establishments.map(place => build(linkedDoctorId, name, place, place.id === establishmentId ? { schedules, overrides } : doctorDay));
    } else if (currentEstablishment) {
      const names = new Map(rosterDoctors.map(d => [d.id, d.fullName]));
      schedules.forEach(s => names.has(s.doctorId) || names.set(s.doctorId, s.doctorName || 'Doctor'));
      overrides
        .filter(o => o.overrideDate === today && o.overrideType === 'additional')
        .forEach(o => names.has(o.doctorId) || names.set(o.doctorId, o.doctorName || 'Doctor'));
      list = [...names].map(([doctorId, name]) => build(doctorId, name, currentEstablishment, { schedules, overrides }));
    }
    return list
      .filter((s): s is LiveSitting => Boolean(s))
      .sort((a, b) => a.sessions[0].start.localeCompare(b.sessions[0].start) || a.doctorName.localeCompare(b.doctorName));
  }, [
    liveUpdates,
    isDoctor,
    linkedDoctorId,
    establishmentId,
    account?.doctor?.fullName,
    user?.name,
    establishments,
    doctorDay,
    currentEstablishment,
    rosterDoctors,
    schedules,
    overrides,
    canUseLive,
  ]);

  const setEstablishment = useCallback(
    async (est: Establishment) => {
      if (!establishments.some(e => e.id === est.id)) return;
      setCurrentEstablishment(est);
      await api.saveEstablishmentId(est.id);
    },
    [establishments]
  );

  const refreshAll = useCallback(async () => {
    setPlanBlocked([]);
    await refreshAccount();
    await Promise.all([refreshLocations(), refreshDoctors(), refreshOverrides(), refreshSchedules(), refreshDoctorDay(), refreshLive()]);
  }, [refreshAccount, refreshLocations, refreshDoctors, refreshOverrides, refreshSchedules, refreshDoctorDay, refreshLive]);

  const value = useMemo(
    () => ({
      currentEstablishment,
      establishments,
      practiceLocations,
      rosterDoctors,
      schedules,
      overrides,
      isLoadingEstablishment,
      isRosterReady: Boolean(establishmentId) && rosterLoadedFor === establishmentId,
      liveSittings,
      isLiveReady: Boolean(liveScope) && liveLoadedFor === liveScope,
      isLiveStale,
      canUseLive,
      refreshLive,
      updateLive,
      clearLive,
      accessRole,
      isDoctor,
      canManagePeople,
      setEstablishment,
      refreshAll,
      refreshLocations,
      refreshDoctors,
      refreshOverrides,
      refreshSchedules,
    }),
    [
      currentEstablishment,
      establishments,
      practiceLocations,
      rosterDoctors,
      schedules,
      overrides,
      isLoadingEstablishment,
      establishmentId,
      rosterLoadedFor,
      liveSittings,
      liveScope,
      liveLoadedFor,
      isLiveStale,
      canUseLive,
      refreshLive,
      updateLive,
      clearLive,
      accessRole,
      isDoctor,
      canManagePeople,
      setEstablishment,
      refreshAll,
      refreshLocations,
      refreshDoctors,
      refreshOverrides,
      refreshSchedules,
    ]
  );

  return <PartnerContext.Provider value={value}>{children}</PartnerContext.Provider>;
};

export const usePartner = () => useContext(PartnerContext);
