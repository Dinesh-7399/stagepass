import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@stagepass/ui/styles.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "StagePass Partner",
  description: "Theatre & event partner portal",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
