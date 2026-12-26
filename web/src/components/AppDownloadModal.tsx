"use client";

import React, { useId } from "react";
import { X, Smartphone, CheckCircle2, Download, BellRing, WifiOff, Clock } from "lucide-react";
import { PATIENT_APP_URL } from "@/lib/config";
import { Modal } from "@/components/Modal";
import { button } from "@/lib/ui";
import { useI18n } from "@/i18n/client";

interface AppDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FEATURE_STYLES = [
  { icon: Clock, tone: "bg-primary-tint text-primary" },
  { icon: BellRing, tone: "bg-warning-soft text-warning-strong" },
  { icon: WifiOff, tone: "bg-success-soft text-success-strong" },
];

export const AppDownloadModal: React.FC<AppDownloadModalProps> = ({ isOpen, onClose }) => {
  const titleId = useId();
  const { t } = useI18n();
  const a = t.appModal;
  const features = FEATURE_STYLES.map((style, index) => ({ ...style, ...a.features[index] }));

  return (
    <Modal open={isOpen} onClose={onClose} labelledBy={titleId} className="max-w-md">
      <div className="bg-primary text-white p-6 relative">
        <button
          type="button"
          onClick={onClose}
          className={button("inverseGhost", "icon", "absolute top-3 right-3")}
          aria-label={t.common.close}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <div className="size-12 rounded-2xl bg-white/10 flex items-center justify-center mb-3">
          <Smartphone className="w-6 h-6" />
        </div>
        <h2 id={titleId} className="text-xl font-bold">
          {a.title}
        </h2>
        <p className="text-xs text-primary-soft mt-1">{a.subtitle}</p>
      </div>

      <div className="p-6 flex flex-col gap-5 overflow-y-auto">
        <ul className="flex flex-col gap-3">
          {features.map(({ icon: Icon, tone, title, body }) => (
            <li key={title} className="flex items-start gap-3">
              <span className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
                <Icon className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-ink">{title}</h3>
                <p className="text-xs text-muted leading-relaxed">{body}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-2">
          {PATIENT_APP_URL ? (
            <a
              href={PATIENT_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={button("primary", "md", "w-full")}
            >
              <Download className="size-4" aria-hidden="true" />
              {a.download}
            </a>
          ) : (
            <span className="w-full min-h-11 px-4 rounded-xl bg-canvas border border-dashed border-border text-muted font-semibold text-sm flex items-center justify-center">
              {a.soon}
            </span>
          )}
          <span className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
            <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
            {a.free}
          </span>
        </div>
      </div>
    </Modal>
  );
};
