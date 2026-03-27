import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Dev TV",
  description: "Fullscreen IPTV player for Malayalam live channels.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
