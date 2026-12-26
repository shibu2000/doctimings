import { CONTACT_EMAIL } from "@/lib/config";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ShieldCheck, Lock, MapPin, EyeOff, Mail } from "lucide-react";
import type { Metadata } from "next";
import { button } from "@/lib/ui";
import { pageMetadata } from "@/lib/seo";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export const privacyMetadata = (lang: Lang): Metadata => {
  const t = getDictionary(lang).privacy;
  return pageMetadata({ lang, title: t.metaTitle, description: t.metaDescription, path: "/privacy" });
};

export function PrivacyView({ lang }: { lang: Lang }) {
  const t = getDictionary(lang).privacy;
  const common = getDictionary(lang).common;
  const href = (path: string) => localePath(lang, path);
  const bodyLang = lang === "en" ? undefined : "en";
  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col justify-between">
      <header className="sticky top-0 z-40 w-full bg-surface/95 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href={href("/")} className="flex items-center gap-2.5 rounded-xl">
            <div className="relative size-9 rounded-xl overflow-hidden shrink-0 bg-primary-tint border border-primary-soft">
              <Image
                src="/icon.svg"
                alt=""
                fill
                className="object-contain"
                priority
              />
            </div>
            <span className="text-ink font-bold text-lg tracking-tight">DocTimings</span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-2">
            <LanguageSwitcher />
            <Link href={href("/")} className={button("soft", "sm")}>
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>{t.backHome}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full flex-1">
        <div className="bg-surface rounded-2xl border border-border p-5 sm:p-10 shadow-xs space-y-8">
          <div className="border-b border-border pb-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-tint border border-primary-soft text-primary-dark text-xs font-semibold mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.badge}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">{t.title}</h1>
            <p className="text-sm text-muted mt-2">{t.effective}</p>
            {t.englishNote && <p className="text-sm text-primary-dark mt-3 p-3 rounded-xl bg-primary-tint border border-primary-soft">{t.englishNote}</p>}
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <span>{t.sections[0]}</span>
            </h2>
            <p lang={bodyLang} className="text-sm text-muted leading-relaxed">
              DocTimings (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) operates the DocTimings website, public applications, and partner management systems. Our primary objective is to eliminate queue uncertainty by providing clear, up-to-date doctor chamber visiting hours, clinic schedules, and consultation availability across West Bengal and India.
            </p>
            <p lang={bodyLang} className="text-sm text-muted leading-relaxed">
              We are committed to maintaining the highest privacy and transparency standards. This Privacy Policy describes how we handle information across our website and mobile applications.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary" />
              <span>{t.sections[1]}</span>
            </h2>
            <div lang={bodyLang} className="p-4 rounded-xl bg-primary-tint border border-primary-soft text-sm text-primary-dark leading-relaxed">
              <strong>Patient Privacy Guarantee:</strong> DocTimings is strictly a healthcare logistics and timing directory. We do <strong>not</strong> collect, process, store, or sell confidential patient medical charts, prescriptions, diagnostic reports, medical histories, or health insurance information.
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              <span>{t.sections[2]}</span>
            </h2>
            <div lang={bodyLang} className="space-y-3 text-sm text-muted leading-relaxed">
              <p>
                <strong>Location Data (Optional):</strong> If you grant location permission on your device, we use your approximate geographic coordinates (GPS or network-based) exclusively to display medical chambers and doctors sorted by proximity to your town or subdivision. We do not track your location in the background or store your location history.
              </p>
              <p>
                <strong>Partner &amp; Staff Account Details:</strong> For clinic proprietors, counter staff, and verified doctors accessing our Partner App, we process account credentials including name, business email, mobile phone number, and medical council registration number (e.g., WBMC) to enable verified roster coordination.
              </p>
              <p>
                <strong>Technical Diagnostics:</strong> We may collect standard crash logs, device model information, and operating system versions to ensure app stability and maintain uptime.
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <EyeOff className="w-4 h-4 text-primary" />
              <span>{t.sections[3]}</span>
            </h2>
            <p lang={bodyLang} className="text-sm text-muted leading-relaxed">
              Doctor profiles, medical qualifications, registration numbers (WBMC), chamber visiting days and shift hours shown on the platform are public directory information. They are compiled from publicly available sources and updated by partner clinics and pharmacies. Timings can change at short notice, so please confirm with the chamber before visiting. Doctors or clinics who want a listing corrected or removed can contact us using the details below.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <span>{t.sections[4]}</span>
            </h2>
            <p lang={bodyLang} className="text-sm text-muted leading-relaxed">
              We never sell, rent, or monetize your personal data. We only share information with trusted infrastructure providers required to operate our services (such as secure cloud databases and application hosting). These providers are legally obligated to protect your data under strict confidentiality agreements.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <span>{t.sections[5]}</span>
            </h2>
            <p lang={bodyLang} className="text-sm text-muted leading-relaxed">
              We implement industry-standard encryption protocols (HTTPS/TLS) for data in transit and secure database hashing (bcrypt) for authentication credentials. Authentication tokens expire automatically, and sessions are immediately terminated upon password change or account revocation.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <span>{t.sections[6]}</span>
            </h2>
            <p lang={bodyLang} className="text-sm text-muted leading-relaxed">
              You have the right to request access, correction, or deletion of your personal or partner account information. To request account deactivation or removal of contact details, please contact us at our dedicated privacy desk.
            </p>
          </section>

          <section className="space-y-3 border-t border-border pt-6">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Mail className="w-4 h-4 text-primary" />
              <span>{t.sections[7]}</span>
            </h2>
            <p lang={bodyLang} className="text-sm text-muted leading-relaxed">
              If you have any questions or concerns regarding this Privacy Policy or data practices, you can contact our privacy officer:
            </p>
            <div lang={bodyLang} className="p-4 rounded-xl bg-canvas border border-border text-xs sm:text-sm text-ink space-y-1">
              <p><strong>DocTimings Healthcare Privacy Desk</strong></p>
              {CONTACT_EMAIL && (
                <p>Email: <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary font-semibold hover:underline">{CONTACT_EMAIL}</a></p>
              )}
              <p>Region: Paschim Medinipur, West Bengal, India</p>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full bg-ink text-white/60 py-6 text-center text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>{t.rights(new Date().getFullYear())}</span>
          <div className="flex items-center gap-2">
            <Link href={href("/")} className="inline-flex items-center min-h-11 sm:min-h-8 px-2 rounded-lg hover:text-white transition-colors focus-visible:outline-white">
              {common.home}
            </Link>
            <Link href={href("/privacy")} aria-current="page" className="inline-flex items-center min-h-11 sm:min-h-8 px-2 rounded-lg text-primary-soft font-medium focus-visible:outline-white">
              {t.title}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
