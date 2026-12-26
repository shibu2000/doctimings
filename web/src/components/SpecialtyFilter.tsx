"use client";

import React from "react";
import { chip } from "@/lib/ui";
import { specialtyLabel } from "@/lib/specialty";
import { useI18n } from "@/i18n/client";

export const ALL_SPECIALTIES = "All";

interface SpecialtyFilterProps {
  specialties: string[];
  selectedSpecialty: string;
  onSelectSpecialty: (specialty: string) => void;
}

export const SpecialtyFilter: React.FC<SpecialtyFilterProps> = ({ specialties, selectedSpecialty, onSelectSpecialty }) => {
  const { lang, t } = useI18n();
  const options = [ALL_SPECIALTIES, ...specialties.filter((s) => s !== ALL_SPECIALTIES)];
  if (selectedSpecialty !== ALL_SPECIALTIES && !options.includes(selectedSpecialty)) options.push(selectedSpecialty);

  return (
    <div className="-mx-4 overflow-x-auto no-scrollbar px-4 py-1" role="group" aria-label={t.specialtyFilter.aria}>
      <div className="flex items-center gap-2 w-max">
        {options.map((spec) => (
          <button
            type="button"
            key={spec}
            onClick={() => onSelectSpecialty(spec)}
            aria-pressed={selectedSpecialty === spec}
            className={chip(selectedSpecialty === spec)}
          >
            {spec === ALL_SPECIALTIES ? t.specialtyFilter.all : specialtyLabel(spec, lang)}
          </button>
        ))}
      </div>
    </div>
  );
};
