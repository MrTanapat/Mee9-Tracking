import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mee9 (มีไหน) — Thai Parcel Tracking",
  description:
    "Zero-friction, single-input parcel tracking web application tailored for Thai couriers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
