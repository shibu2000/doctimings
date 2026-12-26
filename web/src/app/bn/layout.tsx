import { RootDocument, rootMetadata, rootViewport } from "@/views/RootDocument";

export const metadata = rootMetadata("bn");

export const viewport = rootViewport;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootDocument lang="bn">{children}</RootDocument>;
}
