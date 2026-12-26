import type { Metadata } from "next";
import { DoctorView, doctorMetadata } from "@/views/DoctorView";

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return doctorMetadata("en", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <DoctorView lang="en" slug={(await params).slug} />;
}
