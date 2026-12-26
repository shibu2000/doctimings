"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import type { Doctor } from "@/types";
import { trackEvent } from "@/lib/api";
import { canNativeShare, doctorShareTarget, shareUrl, whatsappShareLink, type ShareTarget } from "@/lib/share";
import { button } from "@/lib/ui";
import { useI18n } from "@/i18n/client";

type ShareButtonProps = {
  placement?: "up" | "down";
  compact?: boolean;
  label?: string;
} & ({ doctor: Doctor; target?: never } | { target: ShareTarget; doctor?: never });

interface SharePayload {
  text: string;
  url: string;
}

export const ShareButton: React.FC<ShareButtonProps> = ({ doctor, target, placement = "up", compact = false, label }) => {
  const { lang, t } = useI18n();
  const [payload, setPayload] = useState<SharePayload | null>(null);
  const [copied, setCopied] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const open = payload !== null;
  const share = target ?? doctorShareTarget(doctor as Doctor, lang);
  const recordShare = () => trackEvent("share", share.establishmentId, share.doctorId);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setPayload(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const close = () => {
    setPayload(null);
    triggerRef.current?.focus();
  };

  const handleClick = async () => {
    if (open) {
      setPayload(null);
      return;
    }
    const next = { text: share.text, url: shareUrl(share.path) };
    if (canNativeShare()) {
      try {
        await navigator.share({ title: share.title, text: next.text, url: next.url });
        recordShare();
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    setCopied(false);
    setPayload(next);
  };

  const handleCopy = async () => {
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(payload.url);
      setCopied(true);
      recordShare();
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={handleClick}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={compact ? t.share.shareAria(share.title) : undefined}
        className={compact ? button("secondary", "icon") : label ? button("secondary", "sm") : button("ghost", "sm")}
      >
        {label ? <MessageCircle className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
        {!compact && (label ?? t.share.share)}
      </button>

      {payload && (
        <div
          id={menuId}
          role="group"
          aria-label={t.share.shareAria(share.title)}
          className={`absolute right-0 z-20 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-surface p-3 shadow-xl animate-fade-in flex flex-col gap-2 ${
            placement === "up" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <span className="text-xs font-bold text-ink">{share.heading}</span>
          <a
            href={whatsappShareLink(payload.text, payload.url)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              recordShare();
              setPayload(null);
            }}
            className={button("primary", "sm", "w-full")}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            {t.share.whatsapp}
          </a>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={payload.url}
              onFocus={(event) => event.currentTarget.select()}
              aria-label={t.share.linkAria(share.title)}
              className="min-w-0 flex-1 min-h-11 sm:min-h-9 rounded-xl border border-border bg-canvas px-3 text-xs text-muted focus:outline-none focus:border-primary"
            />
            <button type="button" onClick={handleCopy} className={button("secondary", "sm")}>
              {copied ? <Check className="size-4 text-success-strong" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? t.share.copied : t.share.copy}
            </button>
          </div>
          <p className="sr-only" aria-live="polite">
            {copied ? t.share.linkCopied : ""}
          </p>
        </div>
      )}
    </div>
  );
};
