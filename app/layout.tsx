import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quorix Bank",
  description: "Modern banking for everyday spending, saving, investing, and global payments."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
