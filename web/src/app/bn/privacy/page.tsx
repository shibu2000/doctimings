import { PrivacyView, privacyMetadata } from "@/views/PrivacyView";

export const metadata = privacyMetadata("bn");

export default function Page() {
  return <PrivacyView lang="bn" />;
}
