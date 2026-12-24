import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

const title = "GreenRanger: recycling map of Astana and Seoul";
const description =
  "Find the nearest place to recycle plastic, paper, glass, clothes, batteries and more in Astana and Seoul.";

export const metadata: Metadata = {
  metadataBase: new URL("https://greenranger.kz"),
  title,
  description,
  keywords: ["recycling", "Astana", "Seoul", "переработка", "Астана", "Сеул", "분리수거", "서울"],
  openGraph: {
    title,
    description,
    siteName: "GreenRanger",
    locale: "en_US",
    alternateLocale: ["ru_KZ", "kk_KZ", "ko_KR"],
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
