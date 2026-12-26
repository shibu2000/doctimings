import { TownsView, townsMetadata } from "@/views/TownsView";

export const revalidate = 1800;

export const metadata = townsMetadata("en");

export default function Page() {
  return <TownsView lang="en" />;
}
