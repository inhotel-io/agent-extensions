import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mobile Chat for Travel & Hospitality AI Agents | inHotel",
  description: "Mobile-optimized chat for travel & hospitality. Enable guests and staff to interact with A2A AI agents for real-time bookings, service, requests, and support.",
  robots: "noindex, nofollow",
  icons: {
    icon: "https://cdn.prod.website-files.com/657ae60d92ed823479730a3f/69ceca652f4e4d491c35c879_mobile-chat-logo-green-400.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fefdfb",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
