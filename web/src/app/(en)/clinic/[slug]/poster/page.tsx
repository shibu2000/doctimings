import type { Metadata } from "next";
import { PosterView, posterMetadata } from "@/views/PosterView";

export const revalidate = 1800;
export const dynamicParams = true;

export function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return posterMetadata("en", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <PosterView lang="en" slug={(await params).slug} />;
}
