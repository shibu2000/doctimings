import type { Metadata } from "next";
import { ClinicView, clinicMetadata } from "@/views/ClinicView";

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return clinicMetadata("bn", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <ClinicView lang="bn" slug={(await params).slug} />;
}
