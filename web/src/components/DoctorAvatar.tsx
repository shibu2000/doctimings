"use client";

import React, { useState } from "react";
import Image from "next/image";
import { stripDoctorPrefix } from "@/lib/slug";

interface DoctorAvatarProps {
  name: string;
  photoUrl?: string;
  sizes: string;
  className?: string;
  textClassName?: string;
}

const initialsOf = (name: string) =>
  stripDoctorPrefix(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "Dr";

const isUsableUrl = (url?: string): url is string => Boolean(url && /^(https:\/\/|\/)/.test(url));

export const DoctorAvatar: React.FC<DoctorAvatarProps> = ({ name, photoUrl, sizes, className = "", textClassName = "text-lg" }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = isUsableUrl(photoUrl) && failedUrl !== photoUrl;

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-primary-tint border border-primary-soft flex items-center justify-center ${className}`}
    >
      {showPhoto ? (
        <Image
          src={photoUrl}
          alt={name}
          fill
          unoptimized
          sizes={sizes}
          className="object-cover"
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        <span className={`font-bold text-primary select-none ${textClassName}`} aria-hidden="true">
          {initialsOf(name)}
        </span>
      )}
    </div>
  );
};
