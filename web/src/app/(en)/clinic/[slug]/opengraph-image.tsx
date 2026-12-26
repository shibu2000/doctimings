import { clinicOgImage } from "@/lib/og-images";
import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og";

export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

export const alt = "Clinic doctor list and chamber timings on DocTimings";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return clinicOgImage((await params).slug);
}
