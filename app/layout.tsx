import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "City Wallet",
  description: "AI-powered city wallet prototype for DSV Gruppe challenge"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
