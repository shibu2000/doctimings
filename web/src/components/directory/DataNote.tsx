import React from "react";
import { Info } from "lucide-react";
import { getDictionary, type Lang } from "@/i18n";

export const DataNote: React.FC<{ lang: Lang }> = ({ lang }) => (
  <p className="flex items-start gap-2 text-xs text-muted leading-relaxed">
    <Info className="size-4 shrink-0 mt-px" aria-hidden="true" />
    {getDictionary(lang).directory.dataNote}
  </p>
);
