import type { Metadata, Viewport } from "next";
import "./globals.css";
import { WellnessProvider } from "@/lib/store";
import { PwaRegister } from "@/components/PwaRegister";
import { NotificationScheduler } from "@/components/NotificationScheduler";

export const metadata: Metadata = {
  title: "MyFit Companion — Your wellness, your pace",
  description:
    "A calm, locally relevant personal wellness PWA for Nigerian & international nutrition, hydration, weight, movement, and sustainable progress.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MyFit",
  },
  icons: {
    icon: "/icons/icon-192.svg",
    apple: "/icons/icon-192.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#234C3B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-canvas text-ink antialiased">
        <WellnessProvider>
          <PwaRegister />
          <NotificationScheduler />
          {children}
        </WellnessProvider>
      </body>
    </html>
  );
}
