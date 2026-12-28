import type { Metadata, Viewport } from "next";
import PwaRegistration from "@/components/layout/PwaRegistration";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CompareProvider } from "@/context/CompareContext";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { PublicRouteSponsor } from "@/components/ads/SponsoredPlacement";
import MobileNav from "@/components/layout/MobileNav";
import CompareBar from "@/components/layout/CompareBar";
import { NotificationProvider } from "@/context/NotificationContext";
import { MomentsProvider } from "@/context/MomentsContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = { themeColor: "#230D14", width: "device-width", initialScale: 1 };

export const metadata: Metadata = {
  title: "ExOwn – Exchange. Own. Repeat.",
  description: "ExOwn is a student marketplace for buying, selling, renting and exchanging items, finding housing and roommates, and passing on tickets.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ExOwn", statusBarStyle: "default" },
  icons: {
    icon: { url: "/exown-icon.png", type: "image/png", sizes: "64x64" },
    apple: { url: "/app-icons/180", sizes: "180x180", type: "image/png" },
  },
};

import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/theme-provider";
import ClientLayoutWrapper from "@/components/layout/ClientLayoutWrapper";
import { LocationProvider } from "@/context/LocationContext";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground exown-shell">
        <PwaRegistration />
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          forcedTheme="dark"
          enableSystem={false}
        >
          <AuthProvider>
            <LocationProvider>
              <NotificationProvider>
                <MomentsProvider>
                  <CompareProvider>
                    <Toaster position="top-center" reverseOrder={false} />
                    <ClientLayoutWrapper marketplaceShell={<><a href="#main-content" className="exown-skip-link">Skip to main content</a><Navbar /><main id="main-content" tabIndex={-1} className="flex-1 pb-16 lg:pb-0 page-transition">{children}<PublicRouteSponsor/></main><Footer /><MobileNav /><CompareBar /></>}>{children}</ClientLayoutWrapper>
                  </CompareProvider>
                </MomentsProvider>
              </NotificationProvider>
            </LocationProvider>
          </AuthProvider>
        </ThemeProvider>
        <script src="https://checkout.razorpay.com/v1/checkout.js" async></script>
      </body>
    </html>
  );
}
