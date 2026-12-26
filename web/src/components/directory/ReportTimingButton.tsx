"use client";

import React, { useId, useState } from "react";
import { CheckCircle2, Flag, Loader2, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { ApiError, submitReport, type ReportIssueType } from "@/lib/api";
import { getDictionary } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { button, FIELD } from "@/lib/ui";

interface ReportTimingButtonProps {
  doctorId?: string;
  subject: string;
  clinics: { id: string; name: string }[];
  variant?: "timing" | "info";
}

const ISSUES: ReportIssueType[] = ["sched_change", "doc_unavailable", "no_longer_practices", "est_closed", "info_incorrect", "other"];

const ADMIN_LABELS = getDictionary("en").report;

const MIN_DESCRIPTION = 10;

const ReportForm: React.FC<ReportTimingButtonProps & { titleId: string; onClose: () => void }> = ({ doctorId, subject, clinics, titleId, onClose }) => {
  const { lang, t } = useI18n();
  const r = t.report;
  const fieldId = useId();
  const [issueType, setIssueType] = useState<ReportIssueType>("sched_change");
  const [clinicId, setClinicId] = useState(clinics[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (description.trim().length < MIN_DESCRIPTION) {
      setError(r.minLength(MIN_DESCRIPTION));
      return;
    }
    setSending(true);
    setError(null);
    try {
      const issue = ADMIN_LABELS.issues[issueType] ?? ADMIN_LABELS.fallbackIssue;
      await submitReport({
        doctorId,
        establishmentId: clinicId || undefined,
        issueType,
        issueTitle: `${issue}: ${subject}`.slice(0, 200),
        description: description.trim().slice(0, 2000),
        reporterPhone: phone.trim() || undefined,
      });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) setError(r.rateLimited);
      else setError(lang === "en" && err instanceof ApiError && err.status < 500 ? err.message : r.failed);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 pl-5 pr-3 py-3 border-b border-border">
        <h2 id={titleId} className="text-base font-bold text-ink">
          {r.title}
        </h2>
        <button type="button" onClick={onClose} className={button("subtle", "icon")} aria-label={t.common.close}>
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      {sent ? (
        <div className="p-6 flex flex-col items-center text-center gap-3" role="status">
          <CheckCircle2 className="size-10 text-success-strong" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">{r.thanks}</p>
          <button type="button" onClick={onClose} className={button("primary")} data-autofocus>
            {r.done}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4 overflow-y-auto">
          <p className="text-xs text-muted">{r.about(subject)}</p>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
            {r.what}
            <select value={issueType} onChange={(e) => setIssueType(e.target.value as ReportIssueType)} className={`${FIELD} h-11 px-3`} data-autofocus>
              {ISSUES.map((issue) => (
                <option key={issue} value={issue}>
                  {r.issues[issue]}
                </option>
              ))}
            </select>
          </label>
          {clinics.length > 1 && (
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink">
              {r.which}
              <select value={clinicId} onChange={(e) => setClinicId(e.target.value)} className={`${FIELD} h-11 px-3`}>
                {clinics.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldId}-details`} className="text-xs font-semibold text-ink">
              {r.details}
            </label>
            <textarea
              id={`${fieldId}-details`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              maxLength={2000}
              required
              minLength={MIN_DESCRIPTION}
              placeholder={r.placeholder}
              className={`${FIELD} p-3`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fieldId}-phone`} className="text-xs font-semibold text-ink">
              {r.phone}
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
            <span className="text-[11px] text-muted">{r.phoneHint}</span>
          </div>
          {error && (
            <p role="alert" className="text-xs text-danger-strong">
              {error}
            </p>
          )}
          <button type="submit" disabled={sending} className={button("primary")}>
            {sending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {sending ? r.sending : r.send}
          </button>
        </form>
      )}
    </>
  );
};

export const ReportTimingButton: React.FC<ReportTimingButtonProps> = ({ variant = "timing", ...props }) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={button("secondary", "sm")}>
        <Flag className="size-3.5 text-muted" aria-hidden="true" />
        {variant === "info" ? t.report.infoButton : t.report.timingButton}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy={titleId} className="max-w-md">
        {open && <ReportForm {...props} titleId={titleId} onClose={() => setOpen(false)} />}
      </Modal>
    </>
  );
};
