export interface KnownTown {
  id: string;
  name: string;
  nameBn: string;
  district: string;
  latitude: number;
  longitude: number;
}

export const KNOWN_TOWNS: KnownTown[] = [
  { id: 'gopiballavpur', name: 'Gopiballavpur', nameBn: 'গোপীবল্লভপুর', district: 'Jhargram', latitude: 22.2152, longitude: 86.9021 },
  { id: 'jhargram-sadar', name: 'Jhargram Sadar', nameBn: 'ঝাড়গ্রাম সদর', district: 'Jhargram', latitude: 22.45, longitude: 86.9833 },
  { id: 'belpahari', name: 'Belpahari', nameBn: 'বেলপাহাড়ি', district: 'Jhargram', latitude: 22.6333, longitude: 86.7667 },
  { id: 'nayagram', name: 'Nayagram', nameBn: 'নয়াগ্রাম', district: 'Jhargram', latitude: 21.9833, longitude: 87.1 },
  { id: 'bardhaman-sadar', name: 'Bardhaman Town', nameBn: 'বর্ধমান শহর', district: 'Purba Bardhaman', latitude: 23.2428, longitude: 87.8634 },
  { id: 'kalna', name: 'Kalna', nameBn: 'কালনা', district: 'Purba Bardhaman', latitude: 23.2201, longitude: 88.3644 },
  { id: 'katwa', name: 'Katwa', nameBn: 'কাটোয়া', district: 'Purba Bardhaman', latitude: 23.65, longitude: 88.1333 },
  { id: 'memari', name: 'Memari', nameBn: 'মেমারি', district: 'Purba Bardhaman', latitude: 23.1833, longitude: 88.1167 },
  { id: 'bhatar', name: 'Bhatar', nameBn: 'ভাতার', district: 'Purba Bardhaman', latitude: 23.4167, longitude: 87.9 },
  { id: 'kharagpur', name: 'Kharagpur', nameBn: 'খড়্গপুর', district: 'Paschim Medinipur', latitude: 22.3364, longitude: 87.3237 },
  { id: 'medinipur-sadar', name: 'Medinipur Town', nameBn: 'মেদিনীপুর শহর', district: 'Paschim Medinipur', latitude: 22.4257, longitude: 87.3199 },
  { id: 'ghatal', name: 'Ghatal', nameBn: 'ঘাটাল', district: 'Paschim Medinipur', latitude: 22.67, longitude: 87.72 },
  { id: 'chandrakona-town', name: 'Chandrakona Town', nameBn: 'চন্দ্রকোনা শহর', district: 'Paschim Medinipur', latitude: 22.7303, longitude: 87.5255 },
  { id: 'chandrakona-road', name: 'Chandrakona Road', nameBn: 'চন্দ্রকোনা রোড', district: 'Paschim Medinipur', latitude: 22.7214, longitude: 87.3755 },
  { id: 'khirpai', name: 'Khirpai', nameBn: 'ক্ষীরপাই', district: 'Paschim Medinipur', latitude: 22.7095, longitude: 87.6186 },
  { id: 'ramjibanpur', name: 'Ramjibanpur', nameBn: 'রামজীবনপুর', district: 'Paschim Medinipur', latitude: 22.8258, longitude: 87.6974 },
  { id: 'garbeta', name: 'Garbeta', nameBn: 'গড়বেতা', district: 'Paschim Medinipur', latitude: 22.8611, longitude: 87.3592 },
  { id: 'daspur', name: 'Daspur', nameBn: 'দাসপুর', district: 'Paschim Medinipur', latitude: 22.6074, longitude: 87.7216 },
  { id: 'salboni', name: 'Salboni', nameBn: 'শালবনি', district: 'Paschim Medinipur', latitude: 22.6423, longitude: 87.1895 },
  { id: 'keshpur', name: 'Keshpur', nameBn: 'কেশপুর', district: 'Paschim Medinipur', latitude: 22.5539, longitude: 87.4606 },
  { id: 'debra', name: 'Debra', nameBn: 'ডেবরা', district: 'Paschim Medinipur', latitude: 22.3833, longitude: 87.5667 },
  { id: 'bankura-sadar', name: 'Bankura Town', nameBn: 'বাঁকুড়া শহর', district: 'Bankura', latitude: 23.2324, longitude: 87.0715 },
  { id: 'bishnupur', name: 'Bishnupur', nameBn: 'বিষ্ণুপুর', district: 'Bankura', latitude: 23.0667, longitude: 87.3167 },
  { id: 'khatra', name: 'Khatra', nameBn: 'খাতড়া', district: 'Bankura', latitude: 22.9833, longitude: 86.85 },
  { id: 'chinsurah', name: 'Chinsurah', nameBn: 'চুঁচুড়া', district: 'Hooghly', latitude: 22.9031, longitude: 88.3966 },
  { id: 'arambagh', name: 'Arambagh', nameBn: 'আরামবাগ', district: 'Hooghly', latitude: 22.8833, longitude: 87.7833 },
  { id: 'serampore', name: 'Serampore', nameBn: 'শ্রীরামপুর', district: 'Hooghly', latitude: 22.75, longitude: 88.34 },
  { id: 'bolpur', name: 'Bolpur (Santiniketan)', nameBn: 'বোলপুর (শান্তিনিকেতন)', district: 'Birbhum', latitude: 23.67, longitude: 87.72 },
  { id: 'suri', name: 'Suri', nameBn: 'সিউড়ি', district: 'Birbhum', latitude: 23.91, longitude: 87.53 },
  { id: 'rampurhat', name: 'Rampurhat', nameBn: 'রামপুরহাট', district: 'Birbhum', latitude: 24.17, longitude: 87.78 },
  { id: 'krishnanagar', name: 'Krishnanagar', nameBn: 'কৃষ্ণনগর', district: 'Nadia', latitude: 23.4, longitude: 88.5 },
  { id: 'kalyani', name: 'Kalyani', nameBn: 'কল্যাণী', district: 'Nadia', latitude: 22.98, longitude: 88.48 }
];
