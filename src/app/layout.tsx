import type { Metadata } from "next";
import { APP } from "@/config/app";

export const metadata: Metadata = {
  metadataBase: new URL(APP.url),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
