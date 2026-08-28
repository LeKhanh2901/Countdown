import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { QueryProvider } from "@/components/QueryProvider";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin", "vietnamese"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  interactiveWidget: "resizes-content",
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F8FD" },
    { media: "(prefers-color-scheme: dark)", color: "#030712" },
  ],
};

export const metadata: Metadata = {
  title: "MyCountdown · Mỗi ngày tốt hơn 1%",
  description: "Đếm ngược mục tiêu, theo dõi thói quen và xây dựng kỷ luật mỗi ngày. Mỗi ngày tốt hơn 1% — sau 1 năm bạn sẽ tốt hơn 37 lần.",
  keywords: ["đếm ngược", "countdown", "mục tiêu", "thói quen", "kỷ luật", "tối ưu 1%", "habit tracker"],
  authors: [{ name: "MyCountdown" }],
  manifest: "/manifest.json",
  openGraph: {
    title: "MyCountdown · Mỗi ngày tốt hơn 1%",
    description: "Đếm ngược mục tiêu, theo dõi thói quen và xây dựng kỷ luật mỗi ngày.",
    type: "website",
    locale: "vi_VN",
  },
  twitter: {
    card: "summary",
    title: "MyCountdown · Mỗi ngày tốt hơn 1%",
    description: "Đếm ngược mục tiêu, theo dõi thói quen và xây dựng kỷ luật mỗi ngày.",
  },
};

// Register service worker on client side
const swScript = `
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(console.error);
    });
  }
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={plusJakarta.variable}>
      <body className="min-h-[100dvh] bg-[#F7F8FD] dark:bg-gray-950 antialiased overscroll-none">
        <QueryProvider>{children}</QueryProvider>
        <Script
          id="register-sw"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: swScript }}
        />
      </body>
    </html>
  );
}
