import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "QuantPilot | Trading Intelligence",
  description: "Multi-market trading terminal with strategy signals, portfolio analytics and risk controls."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}