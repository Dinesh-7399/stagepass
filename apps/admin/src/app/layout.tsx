import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@stagepass/ui/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "StagePass Admin",
  description: "Internal operations dashboard",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
