import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { area } from "@/content/troyes";
import { defaultOgImage } from "@/lib/seo";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const viewport: Viewport = { themeColor: "#14233b" };

// The searched words come first, the brand last.
const title = `${site.tagline} ${area.at} : aide à domicile et compagnie | ${site.name}`;
const description = `Services à la personne ${area.at} : ménage, courses, repas, jardin, transport accompagné et compagnie. Pour tous, à tout âge. 50 % de crédit d'impôt, devis gratuit.`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s | ${site.name}` },
  description,
  applicationName: site.name,
  formatDetection: { telephone: false },
  openGraph: {
    title,
    description,
    siteName: site.name,
    locale: "fr_FR",
    type: "website",
    images: [defaultOgImage],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" data-scroll-behavior="smooth" className={`${archivo.variable} ${jetbrains.variable}`}>
      <body className="min-h-dvh text-[17px] leading-relaxed">{children}</body>
    </html>
  );
}
