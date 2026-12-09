import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuantPilot | Zerodha Trading Terminal",
  description: "Zerodha Kite Connect workspace for live Indian equity quotes, holdings, positions and guarded order routing."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
