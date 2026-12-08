import type { Metadata, Viewport } from "next";
import Providers from "./providers";
import { DESCRIPTION, NAME, SITE, TAGLINE } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `${NAME}: ${TAGLINE}`, template: `%s | ${NAME}` },
  description: DESCRIPTION,
  openGraph: { title: `${NAME}: ${TAGLINE}`, description: DESCRIPTION, type: "website", siteName: NAME },
  twitter: { card: "summary_large_image", title: `${NAME}: ${TAGLINE}`, description: DESCRIPTION },
};
export const viewport: Viewport = { themeColor: "#17163A", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Providers>{children}</Providers></body></html>;
}
