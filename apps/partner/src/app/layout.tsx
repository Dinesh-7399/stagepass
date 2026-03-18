import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "StagePass Partner",
  description: "Theatre & event partner portal",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
