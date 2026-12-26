import { Linking, Share } from 'react-native';

export const clinicShareMessage = (url: string) => `Check our doctors' chamber timings / আমাদের ডাক্তারদের চেম্বারের সময় দেখুন\n${url}`;

export const doctorShareMessage = (name: string, url: string) => `Check ${name}'s chamber timings / ${name}-এর চেম্বারের সময় দেখুন\n${url}`;

export const shareNative = (message: string) => Share.share({ message }).catch(() => undefined);

export const shareOnWhatsApp = (message: string) =>
  Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`).catch(() => shareNative(message));

export const openLink = (url: string) => Linking.openURL(url).catch(() => undefined);
