import type { Metadata, Viewport } from "next";
import "./crm.css";

export const metadata: Metadata = {
  title: { default: "Admin | Sésame", template: "%s | Admin Sésame" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#191919" },
  ],
};

/**
 * The admin space (admin.allosesame.com). Everything inside `.crm` follows
 * its own design system (`crm.css`), apart from the public site's.
 */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="crm">{children}</div>;
}
