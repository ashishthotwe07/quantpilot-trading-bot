import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuantPilot | Personal Algo Trading",
  description: "Personal NSE trading terminal connected to Zerodha Kite Connect.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}