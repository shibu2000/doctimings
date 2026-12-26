import React from "react";
import {
  Building,
  BarChart3,
  CalendarClock,
  CalendarX,
  Check,
  ListPlus,
  Mail,
  MessageCircle,
  Printer,
  Radio,
  Share2,
  Smartphone,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { CONTACT_EMAIL, PARTNER_APP_URL, whatsappLink } from "@/lib/config";
import { button } from "@/lib/ui";
import { BADGE, TONE } from "@/lib/tone";
import { getDictionary, type Lang } from "@/i18n";

const FREE_ICONS: LucideIcon[] = [ListPlus, CalendarClock, CalendarX, Printer, Share2];

const PARTNER_ICONS: LucideIcon[] = [Radio, Ticket, Check, BarChart3];

interface Contact {
  href: string;
  external: boolean;
}

const mailto = (subject: string, body: string) =>
  CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null;

const contactFor = (message: string, subject: string): Contact | null => {
  const whatsapp = whatsappLink(message);
  if (whatsapp) return { href: whatsapp, external: true };
  const email = mailto(subject, message);
  return email ? { href: email, external: false } : null;
};

const ContactLink: React.FC<{ contact: Contact; className: string; children: React.ReactNode }> = ({ contact, className, children }) => (
  <a href={contact.href} target={contact.external ? "_blank" : undefined} rel={contact.external ? "noopener noreferrer" : undefined} className={className}>
    {contact.external ? <MessageCircle className="size-4" aria-hidden="true" /> : <Mail className="size-4" aria-hidden="true" />}
    {children}
  </a>
);

const FeatureList: React.FC<{ items: string[]; icons: LucideIcon[]; iconClass: string }> = ({ items, icons, iconClass }) => (
  <ul className="flex flex-col gap-2.5">
    {items.map((text, index) => {
      const Icon = icons[index] ?? Check;
      return (
        <li key={text} className="flex items-start gap-2.5 text-xs text-ink">
          <span className={`size-7 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}>
            <Icon className="size-3.5" aria-hidden="true" />
          </span>
          <span className="pt-1.5 leading-snug">{text}</span>
        </li>
      );
    })}
  </ul>
);

export const ForClinics: React.FC<{ lang: Lang }> = ({ lang }) => {
  const t = getDictionary(lang).forClinics;
  const freeContact = contactFor(t.enquiry, t.emailSubject);
  const partnerContact = contactFor(t.partnerEnquiry, t.partnerEmailSubject);

  return (
    <section id="for-clinics" aria-labelledby="for-clinics-title" className="mt-6 rounded-2xl bg-surface border border-border shadow-xs overflow-hidden">
      <div className="bg-primary-dark text-white p-5 sm:p-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3 max-w-2xl">
          <span className="size-11 rounded-xl bg-white/10 flex items-center justify-center">
            <Building className="size-5" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary-soft">{t.eyebrow}</span>
          <h2 id="for-clinics-title" className="text-xl font-bold leading-snug">
            {t.title}
          </h2>
          <p className="text-xs text-white/75 leading-relaxed">{t.body}</p>
        </div>
        {PARTNER_APP_URL && (
          <a href={PARTNER_APP_URL} target="_blank" rel="noopener noreferrer" className={button("inverseOutline", "sm", "self-start md:self-end")}>
            <Smartphone className="size-4" aria-hidden="true" />
            {t.partnerApp}
          </a>
        )}
      </div>

      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <h3 className="text-base font-bold text-ink">{t.compareTitle}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <article aria-labelledby="plan-free" className="rounded-2xl border border-border p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <h4 id="plan-free" className="text-lg font-extrabold text-ink">
                {t.freeName}
              </h4>
              <p className="text-xs text-muted leading-relaxed">{t.freeTagline}</p>
            </div>
            <FeatureList items={t.freeFeatures} icons={FREE_ICONS} iconClass="bg-primary-tint text-primary" />
            {freeContact && (
              <ContactLink contact={freeContact} className={button("secondary", "sm", "self-start mt-auto")}>
                {t.listClinic}
              </ContactLink>
            )}
          </article>

          <article aria-labelledby="plan-partner" className="rounded-2xl border border-success/40 bg-success-soft/30 p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className={`${BADGE} ${TONE.success.badge} self-start`}>
                <span className={`size-2 rounded-full ${TONE.success.dot}`} aria-hidden="true" />
                {t.partnerBadge}
              </span>
              <p className="text-xs text-muted leading-relaxed">{t.partnerTagline}</p>
            </div>
            <div className="flex flex-col gap-2.5">
              <h4 id="plan-partner" className="text-xs font-bold text-ink">
                {t.partnerIncludes}
              </h4>
              <FeatureList items={t.partnerFeatures} icons={PARTNER_ICONS} iconClass="bg-surface border border-success/30 text-success-strong" />
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-3">
              <p className="text-sm font-bold text-ink">{t.pricing}</p>
              {partnerContact && (
                <ContactLink contact={partnerContact} className={button("primary", "sm")}>
                  {t.askPartner}
                </ContactLink>
              )}
            </div>
          </article>
        </div>
        <p className="text-xs text-muted leading-relaxed">{t.fairness}</p>
      </div>
    </section>
  );
};
