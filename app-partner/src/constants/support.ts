export const SUPPORT = {
  phone: process.env.EXPO_PUBLIC_SUPPORT_PHONE?.trim() ?? '',
  email: process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() ?? '',
  whatsapp: process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP?.trim() ?? '',
  hours: process.env.EXPO_PUBLIC_SUPPORT_HOURS?.trim() ?? '',
};

export const hasSupportContact = Boolean(SUPPORT.phone || SUPPORT.email || SUPPORT.whatsapp);
