import type { Metadata } from "next";
import { TownSpecialtyPageView, townSpecialtyMetadata } from "@/views/TownViews";

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ townId: string; specialty: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { townId, specialty } = await params;
  return townSpecialtyMetadata("bn", townId, specialty);
}

export default async function Page({ params }: Props) {
  const { townId, specialty } = await params;
  return <TownSpecialtyPageView lang="bn" townId={townId} specialty={specialty} />;
}
