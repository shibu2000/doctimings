"use client";

import React from "react";
import { Printer } from "lucide-react";
import { button } from "@/lib/ui";

export const PrintButton: React.FC<{ label: string }> = ({ label }) => (
  <button type="button" onClick={() => window.print()} className={button("primary")}>
    <Printer className="size-4" aria-hidden="true" />
    {label}
  </button>
);
