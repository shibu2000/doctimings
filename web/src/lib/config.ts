export const CONTACT_WHATSAPP_NUMBER = "";
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "shibudhara147@gmail.com";
export const PATIENT_APP_URL =
  process.env.NEXT_PUBLIC_PATIENT_APP_URL?.trim() || "https://expo.dev/artifacts/eas/n3HAsz5o685BZeChs3N7Lh9_qMuLZo3HOu8tCmkUEFE.apk";
export const PARTNER_APP_URL =
  process.env.NEXT_PUBLIC_PARTNER_APP_URL?.trim() || "https://expo.dev/artifacts/eas/sJMwW1ILV5TkrNTfWCuCwMmZBNx1mvHn9MmQAKguKZM.apk";

export const whatsappLink = (message: string) => {
  const digits = CONTACT_WHATSAPP_NUMBER.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
};
