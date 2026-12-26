import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { notFoundMetadata } from "@/lib/seo";

export const metadata: Metadata = notFoundMetadata(getDictionary("en").notFound.metaTitle);

export default function Missing() {
  notFound();
}
