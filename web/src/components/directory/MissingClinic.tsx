"use client";

import React, { useId, useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, Loader2, Mail, MapPinPlus, ShieldCheck, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { ApiError, submitReport } from "@/lib/api";
import { CONTACT_EMAIL } from "@/lib/config";
import { button, FIELD } from "@/lib/ui";
import { useI18n } from "@/i18n/client";

interface MissingClinicProps {
  town?: string;
  townLabel?: string;
}

const MIN_NAME = 2;

const MissingClinicForm: React.FC<MissingClinicProps & { titleId: string; onClose: () => void }> = ({ town, townLabel, titleId, onClose }) => {
  const { lang, t } = useI18n();
  const m = t.missingClinic;
  const pathname = usePathname();
  const fieldId = useId();
  const [name, setName] = useState("");
  const [area, setArea] = useState(townLabel ?? "");
  const [details, setDetails] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const email = CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(m.emailSubject)}` : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const clinic = name.trim();
    if (clinic.length < MIN_NAME) {
      setError(m.nameRequired);
      return;
    }
    const place = area.trim();
    setSending(true);
    setError(null);
    try {
      await submitReport({
        issueType: "other",
        issueTitle: `Missing clinic: ${clinic}${place ? ` (${place})` : ""}`.slice(0, 200),
        description: [
          "Suggested missing clinic",
          `Clinic: ${clinic}`,
          place && `Town or area: ${place}`,
          town && town !== place && `Town page: ${town}`,
          details.trim() && `Details: ${details.trim()}`,
          `Page: ${pathname}`,
        ]
          .filter(Boolean)
          .join("\n")
          .slice(0, 2000),
        reporterPhone: phone.trim() || undefined,
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setError(m.rateLimited);
      else setError(lang === "en" && err instanceof ApiError && err.status < 500 ? err.message : m.failed);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 pl-5 pr-3 py-3 border-b border-border">
        <h2 id={titleId} className="text-base font-bold text-ink">
          {m.formTitle}
        </h2>
        <button type="button" onClick={onClose} className={button("subtle", "icon")} aria-label={t.common.close}>
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      {sent ? (
        <div className="p-6 flex flex-col items-center text-center gap-3" role="status">
          <CheckCircle2 className="size-10 text-success-strong" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">{m.thanks}</p>
          <button type="button" onClick={onClose} className={button("primary")} data-autofocus>
            {m.done}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4 overflow-y-auto">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldId}-name`} className="text-xs font-semibold text-ink">
              {m.clinicName}
            </label>
            <input
              id={`${fieldId}-name`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={MIN_NAME}
              maxLength={120}
              autoComplete="off"
              className={`${FIELD} h-11 px-3`}
              data-autofocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldId}-area`} className="text-xs font-semibold text-ink">
              {m.area}
            </label>
            <input
              id={`${fieldId}-area`}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              maxLength={80}
              autoComplete="off"
              className={`${FIELD} h-11 px-3`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldId}-details`} className="text-xs font-semibold text-ink">
              {m.details}
            </label>
            <textarea
              id={`${fieldId}-details`}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={3}
              maxLength={1500}
              placeholder={m.detailsPlaceholder}
              className={`${FIELD} p-3`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldId}-phone`} className="text-xs font-semibold text-ink">
              {m.phone}
            </label>
            <input
              id={`${fieldId}-phone`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={30}
              className={`${FIELD} h-11 px-3`}
            />
            <span className="text-[11px] text-muted">{m.phoneHint}</span>
          </div>
          <p className="flex items-start gap-2 rounded-xl bg-canvas border border-border p-3 text-[11px] text-muted">
            <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
            {m.privacy}
          </p>
          {error && (
            <p role="alert" className="text-xs text-danger-strong">
              {error}
            </p>
          )}
          <button type="submit" disabled={sending} className={button("primary")}>
            {sending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {sending ? m.sending : m.send}
          </button>
          {email && (
            <a href={email} className={button("ghost", "sm", "self-center")}>
              <Mail className="size-4" aria-hidden="true" />
              {m.orEmail}
            </a>
          )}
        </form>
      )}
    </>
  );
};

export const MissingClinicButton: React.FC<MissingClinicProps & { variant?: "primary" | "secondary" }> = ({ variant = "secondary", ...props }) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={button(variant, "sm")}>
        <MapPinPlus className="size-4" aria-hidden="true" />
        {t.missingClinic.button}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy={titleId} className="max-w-md">
        {open && <MissingClinicForm {...props} titleId={titleId} onClose={() => setOpen(false)} />}
      </Modal>
    </>
  );
};

export const MissingClinicCallout: React.FC<MissingClinicProps> = (props) => {
  const { t } = useI18n();
  return (
    <aside className="rounded-2xl border border-dashed border-border bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div>
        <h2 className="text-sm font-bold text-ink">{t.missingClinic.title}</h2>
        <p className="text-xs text-muted mt-0.5">{t.missingClinic.body(props.townLabel)}</p>
      </div>
      <div className="shrink-0 self-start sm:self-center">
        <MissingClinicButton {...props} />
      </div>
    </aside>
  );
};
