export const CONTACT_WHATSAPP_NUMBER = "";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "shibudhara147@gmail.com";
export const PATIENT_APP_URL =
  process.env.NEXT_PUBLIC_PATIENT_APP_URL?.trim() || "https://github.com/shibu2000/doctimings/releases/latest/download/DocTimings.apk";
export const PARTNER_APP_URL =
  process.env.NEXT_PUBLIC_PARTNER_APP_URL?.trim() || "https://github.com/shibu2000/doctimings/releases/latest/download/DocTimings-Partner.apk";

export const whatsappLink = (message: string) => {
  const digits = CONTACT_WHATSAPP_NUMBER.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
};
