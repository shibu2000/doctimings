import type { Metadata } from "next";
import { TownPageView, townMetadata } from "@/views/TownViews";

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ townId: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return townMetadata("bn", (await params).townId);
}

export default async function Page({ params }: Props) {
  return <TownPageView lang="bn" townId={(await params).townId} />;
}
