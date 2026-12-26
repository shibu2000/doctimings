import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Linking,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Phone,
  Navigation,
  Share2,
  Info,
  ChevronRight,
} from 'lucide-react-native';
import { useClinic } from '../../hooks/useDoctors';
import { useApp } from '../../store/AppContext';
import { Clinic, EstablishmentType } from '../../types';
import { LoadState } from '../../components/common/LoadState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { UpdatedBadge } from '../../components/common/UpdatedBadge';

const TYPE_LABEL_KEYS: Record<EstablishmentType, string> = {
  pharmacy: 'establishment.typePharmacy',
  clinic: 'establishment.typeClinic',
  hospital: 'establishment.typeHospital',
  nursing_home: 'establishment.typeNursingHome',
  diagnostic_center: 'establishment.typeDiagnostic',
  doctor_chamber: 'establishment.typeChamber',
};

const initials = (name: string) => name.replace(/^Dr\.?\s*/i, '').slice(0, 2).toUpperCase();

function ClinicProfile({ clinic }: { clinic: Clinic }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { language, theme, isDark } = useApp();
  const isBn = language === 'bn';
  const town = isBn && clinic.townNameBn ? clinic.townNameBn : clinic.townName;
  const address = [clinic.addressLine, clinic.locality, clinic.pincode && `PIN ${clinic.pincode}`].filter(Boolean).join(', ');

  const handleCall = () => {
    if (clinic.phone) {
      Linking.openURL(`tel:${clinic.phone.replace(/\s+/g, '')}`);
    }
  };

  const handleDirections = () => {
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${clinic.latitude},${clinic.longitude}`);
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: t('establishment.shareMessage', { name: clinic.name, address, phone: clinic.phone }),
      });
    } catch {}
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.surface }]} edges={['top', 'bottom']}>
      <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <TouchableOpacity style={styles.backButton} activeOpacity={0.7} onPress={() => router.back()}>
          <ArrowLeft size={20} color={theme.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>{t('establishment.title')}</Text>
        <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7} onPress={handleShare}>
          <Share2 size={18} color={theme.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={[styles.scroll, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.heroCard, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <View style={[styles.typeBadge, { backgroundColor: theme.primaryLight }]}>
            <Building2 size={14} color={theme.primaryDark} />
            <Text style={[styles.typeBadgeText, { color: theme.primaryDark }]}>{t(TYPE_LABEL_KEYS[clinic.type])}</Text>
          </View>

          <Text style={[styles.name, { color: theme.textPrimary }]}>{clinic.name}</Text>
          {town ? (
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {clinic.distanceKm !== undefined ? `${town} · ${clinic.distanceKm} km` : town}
            </Text>
          ) : null}

          <View style={styles.verifiedRow}>
            <UpdatedBadge date={clinic.updatedAt} />
          </View>

          <View style={[styles.infoBox, { backgroundColor: isDark ? theme.surfaceVariant : theme.background }]}>
            <View style={styles.infoRow}>
              <MapPin size={15} color={theme.primary} />
              <Text style={[styles.infoText, { color: theme.textPrimary }]}>{address}</Text>
            </View>

            {clinic.phone ? (
              <View style={styles.infoRow}>
                <Phone size={15} color={theme.primary} />
                <Text style={[styles.infoText, { color: theme.textPrimary }]}>{clinic.phone}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.dirBtn, { backgroundColor: theme.primaryLight, borderColor: theme.primary }]}
              activeOpacity={0.8}
              onPress={handleDirections}
            >
              <Navigation size={14} color={theme.primaryDark} />
              <Text style={[styles.dirBtnText, { color: theme.primaryDark }]}>{t('common.directions')}</Text>
            </TouchableOpacity>

            {clinic.phone ? (
              <TouchableOpacity style={[styles.callBtn, { backgroundColor: theme.primary }]} activeOpacity={0.8} onPress={handleCall}>
                <Phone size={14} color={theme.textInverse} />
                <Text style={[styles.callBtnText, { color: theme.textInverse }]}>{t('common.call')}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        <View style={[styles.noticeBox, { backgroundColor: theme.primaryLight }]}>
          <Info size={16} color={theme.primaryDark} />
          <Text style={[styles.noticeText, { color: theme.primaryDark }]}>{t('establishment.callCounterNotice')}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            {t('establishment.visitingDoctors', { count: clinic.doctors.length })}
          </Text>

          {clinic.doctors.length === 0 && (
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>{t('establishment.noDoctors')}</Text>
          )}

          {clinic.doctors.map((doctor) => {
            const practice = doctor.practices[0];
            const schedule = practice?.schedules.find((s) => s.isToday) ?? practice?.schedules[0];
            const docName = isBn && doctor.nameBn ? doctor.nameBn : doctor.name;
            const specialty = isBn ? doctor.specialtiesBn[0] : doctor.specialties[0];

            return (
              <TouchableOpacity
                key={doctor.id}
                style={[styles.doctorItemCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
                activeOpacity={0.8}
                onPress={() => router.push(`/doctor/${doctor.id}`)}
              >
                <View style={styles.docItemTop}>
                  <View style={[styles.docAvatar, { backgroundColor: theme.primaryLight }]}>
                    <Text style={[styles.docAvatarText, { color: theme.primaryDark }]}>{initials(doctor.name)}</Text>
                  </View>
                  <View style={styles.docItemInfo}>
                    <Text style={[styles.docItemName, { color: theme.textPrimary }]}>{docName}</Text>
                    <Text style={[styles.docItemSpecialty, { color: theme.primary }]}>{specialty}</Text>
                  </View>
                  <ChevronRight size={18} color={theme.textMuted} />
                </View>

                <View style={[styles.docItemStatus, { borderTopColor: theme.border }]}>
                  <StatusBadge status={practice?.availability ?? 'unknown'} size="sm" />
                  <Text style={[styles.docItemSchedule, { color: theme.textSecondary }]}>
                    {schedule
                      ? `${isBn ? schedule.dayNameBn : schedule.dayName} · ${isBn ? schedule.slotLabelBn : schedule.slotLabel}`
                      : t('establishment.noSchedule')}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function EstablishmentProfileScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useClinic(id);

  if (!query.data) {
    return (
      <LoadState
        loading={query.isPending && Boolean(id)}
        notFound={!id || (query.error as { status?: number } | null)?.status === 404}
        notFoundText={t('establishment.notFound')}
        errorText={t('establishment.loadFailed')}
        onRetry={() => query.refetch()}
      />
    );
  }

  return <ClinicProfile clinic={query.data} />;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroCard: {
    padding: 16,
    borderBottomWidth: 1,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
  },
  description: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 18,
  },
  verifiedRow: {
    marginTop: 10,
  },
  infoBox: {
    borderRadius: 8,
    padding: 12,
    marginTop: 14,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  dirBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  dirBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  callBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  callBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  noticeBox: {
    margin: 16,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  section: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  doctorItemCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  docItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  docAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docAvatarText: {
    fontSize: 14,
    fontWeight: '700',
  },
  docItemInfo: {
    flex: 1,
  },
  docItemName: {
    fontSize: 14,
    fontWeight: '700',
  },
  docItemSpecialty: {
    fontSize: 12,
    fontWeight: '500',
  },
  docItemStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  docItemSchedule: {
    fontSize: 11,
    fontWeight: '500',
  },
});
