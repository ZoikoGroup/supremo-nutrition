import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono, Manrope } from "next/font/google";
import { Suspense } from "react";
import { Toaster } from "sonner";
import { RouteProgress } from "@/components/system/route-progress";
import { INTRO_SCRIPT, Splash } from "@/components/system/splash";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Supremo Nutrition | Clean, Research-Backed Supplements",
    template: "%s | Supremo Nutrition",
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "supplements UK",
    "creatine",
    "BCAA",
    "pre-workout",
    "testosterone support",
    "multivitamins",
    "vegan supplements",
    "Supremo Nutrition",
  ],
  openGraph: {
    type: "website",
    siteName: site.name,
    title: "Supremo Nutrition — Clean, research-backed supplements",
    description: site.description,
    images: ["/products/ultimate-creatine-powder-1.webp"],
    locale: "en_GB",
  },
  twitter: { card: "summary_large_image", site: "@SupremoNutri" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#07070a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${manrope.variable} ${mono.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        {/* hides the intro before first paint once it has played in this tab */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <Splash />
        <Suspense fallback={null}>
          <RouteProgress />
        </Suspense>
        {children}
        <Toaster
          position="bottom-center"
          theme="dark"
          toastOptions={{
            classNames: {
              toast: "!rounded-2xl !border !border-white/10 !bg-graphite !text-bone !font-sans",
              description: "!text-mist",
            },
          }}
        />
      </body>
    </html>
  );
}
