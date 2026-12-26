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
  return townMetadata("en", (await params).townId);
}

export default async function Page({ params }: Props) {
  return <TownPageView lang="en" townId={(await params).townId} />;
}
