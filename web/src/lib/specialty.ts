import type { Lang } from "@/i18n/config";

interface SpecialtyTerms {
  one: string;
  many: string;
  schema?: string[];
}

interface BengaliTerms {
  name: string;
  practitioner: string;
}

const TERMS: Record<string, SpecialtyTerms> = {
  "General Medicine": { one: "General physician", many: "General physicians", schema: ["PrimaryCare"] },
  Pediatrics: { one: "Pediatrician", many: "Pediatricians", schema: ["Pediatric"] },
  "Gynecology & Obstetrics": { one: "Gynecologist", many: "Gynecologists", schema: ["Gynecologic", "Obstetric"] },
  Dermatology: { one: "Dermatologist", many: "Dermatologists", schema: ["Dermatology"] },
  Orthopedics: { one: "Orthopedic doctor", many: "Orthopedic doctors", schema: ["Musculoskeletal"] },
  Cardiology: { one: "Cardiologist", many: "Cardiologists", schema: ["Cardiovascular"] },
  ENT: { one: "ENT specialist", many: "ENT specialists", schema: ["Otolaryngologic"] },
  Ophthalmology: { one: "Eye specialist", many: "Eye specialists" },
  Dentistry: { one: "Dentist", many: "Dentists", schema: ["Dentistry"] },
  "General Surgery": { one: "General surgeon", many: "General surgeons", schema: ["Surgical"] },
  Pulmonology: { one: "Pulmonologist", many: "Pulmonologists", schema: ["Pulmonary"] },
  Gastroenterology: { one: "Gastroenterologist", many: "Gastroenterologists", schema: ["Gastroenterologic"] },
  Neurology: { one: "Neurologist", many: "Neurologists", schema: ["Neurologic"] },
  Psychiatry: { one: "Psychiatrist", many: "Psychiatrists", schema: ["Psychiatric"] },
  Urology: { one: "Urologist", many: "Urologists", schema: ["Urologic"] },
  Nephrology: { one: "Nephrologist", many: "Nephrologists", schema: ["Renal"] },
  Endocrinology: { one: "Endocrinologist", many: "Endocrinologists", schema: ["Endocrine"] },
  "Endocrinology & Diabetology": { one: "Endocrinologist & diabetologist", many: "Endocrinologists & diabetologists", schema: ["Endocrine"] },
  Diabetology: { one: "Diabetologist", many: "Diabetologists", schema: ["Endocrine"] },
  Oncology: { one: "Oncologist", many: "Oncologists", schema: ["Oncologic"] },
};

const BENGALI: Record<string, BengaliTerms> = {
  "General Medicine": { name: "জেনারেল মেডিসিন", practitioner: "জেনারেল ফিজিশিয়ান" },
  Pediatrics: { name: "শিশুরোগ", practitioner: "শিশুরোগ বিশেষজ্ঞ" },
  "Gynecology & Obstetrics": { name: "স্ত্রীরোগ ও প্রসূতি", practitioner: "স্ত্রীরোগ ও প্রসূতি বিশেষজ্ঞ" },
  Dermatology: { name: "চর্মরোগ", practitioner: "চর্মরোগ বিশেষজ্ঞ" },
  Orthopedics: { name: "অস্থিরোগ", practitioner: "অস্থিরোগ বিশেষজ্ঞ" },
  Cardiology: { name: "হৃদরোগ", practitioner: "হৃদরোগ বিশেষজ্ঞ" },
  ENT: { name: "নাক-কান-গলা", practitioner: "নাক-কান-গলা বিশেষজ্ঞ" },
  Ophthalmology: { name: "চক্ষুরোগ", practitioner: "চক্ষু বিশেষজ্ঞ" },
  Dentistry: { name: "দাঁতের চিকিৎসা", practitioner: "দন্ত চিকিৎসক" },
  "General Surgery": { name: "জেনারেল সার্জারি", practitioner: "জেনারেল সার্জন" },
  Pulmonology: { name: "বক্ষরোগ", practitioner: "বক্ষরোগ বিশেষজ্ঞ" },
  Gastroenterology: { name: "পেট ও লিভারের রোগ", practitioner: "পেট ও লিভারের রোগ বিশেষজ্ঞ" },
  Neurology: { name: "স্নায়ুরোগ", practitioner: "স্নায়ুরোগ বিশেষজ্ঞ" },
  Psychiatry: { name: "মানসিক রোগ", practitioner: "মানসিক রোগ বিশেষজ্ঞ" },
  Urology: { name: "মূত্ররোগ", practitioner: "মূত্ররোগ বিশেষজ্ঞ" },
  Nephrology: { name: "কিডনির রোগ", practitioner: "কিডনি রোগ বিশেষজ্ঞ" },
  Endocrinology: { name: "হরমোনের রোগ", practitioner: "হরমোন রোগ বিশেষজ্ঞ" },
  "Endocrinology & Diabetology": { name: "হরমোন ও ডায়াবেটিস", practitioner: "হরমোন ও ডায়াবেটিস বিশেষজ্ঞ" },
  Diabetology: { name: "ডায়াবেটিস", practitioner: "ডায়াবেটিস বিশেষজ্ঞ" },
  Oncology: { name: "ক্যান্সার", practitioner: "ক্যান্সার বিশেষজ্ঞ" },
};

export const specialtyLabel = (specialty: string, lang: Lang = "en") => (lang === "bn" ? (BENGALI[specialty]?.name ?? specialty) : specialty);

export const practitionerOf = (specialty: string, lang: Lang = "en") => {
  if (lang === "bn") return BENGALI[specialty]?.practitioner ?? (specialty ? `${specialty} বিশেষজ্ঞ` : "ডাক্তার");
  return TERMS[specialty]?.one ?? (specialty ? `${specialty} specialist` : "Doctor");
};

export const practitionersOf = (specialty: string, lang: Lang = "en") => {
  if (lang === "bn") return practitionerOf(specialty, lang);
  return TERMS[specialty]?.many ?? (specialty ? `${specialty} specialists` : "Doctors");
};

export const schemaSpecialties = (specialty: string) => (TERMS[specialty]?.schema ?? []).map((value) => `https://schema.org/${value}`);
