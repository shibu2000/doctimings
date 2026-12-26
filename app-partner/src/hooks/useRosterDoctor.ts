import { usePartner } from '../store/PartnerContext';

export const useRosterDoctor = (id?: string) => {
  const { rosterDoctors, isRosterReady, currentEstablishment } = usePartner();
  const doctor = id ? rosterDoctors.find(d => d.id === id) ?? null : null;
  return { doctor, isLoading: !doctor && Boolean(currentEstablishment) && !isRosterReady };
};
