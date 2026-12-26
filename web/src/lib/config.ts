export const CONTACT_WHATSAPP_NUMBER = "";
export const CONTACT_EMAIL = "support@doctimings.com";
export const PATIENT_APP_URL = "";
export const PARTNER_APP_URL = "";

export const whatsappLink = (message: string) => {
  const digits = CONTACT_WHATSAPP_NUMBER.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}` : null;
};
