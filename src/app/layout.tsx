import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Every.org Donation Processor",
  description: "Internal dashboard for processing and managing donations."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
