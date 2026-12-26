import { HomeView, homeMetadata } from "@/views/HomeView";

export const revalidate = 1800;

export const metadata = homeMetadata("bn");

export default function Page() {
  return <HomeView lang="bn" />;
}
