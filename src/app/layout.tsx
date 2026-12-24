import type { Metadata, Viewport } from "next";
import { Geist_Mono, Nunito } from "next/font/google";
import RegisterServiceWorker from "@/components/RegisterServiceWorker";
import UpdateNotice from "@/components/UpdateNotice";
import "./globals.css";

// Ronde letters, zoals in het logo.
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://onsstekkie.vercel.app";
const DESCRIPTION = "Grip op je huis en huishouden: budget, kosten, sparen, onderhoud en documenten op één plek.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Stekkie", template: "%s — Stekkie" },
  description: DESCRIPTION,
  openGraph: { title: "Stekkie", description: DESCRIPTION, siteName: "Stekkie", locale: "nl_NL", type: "website" },
  twitter: { card: "summary_large_image", title: "Stekkie", description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#1e7d5b",
};

const THEME_INIT_SCRIPT = `
try {
  var theme = localStorage.getItem("theme");
  document.documentElement.dataset.theme = theme === "dark" ? "dark" : "light";
} catch (e) {
  document.documentElement.dataset.theme = "light";
}
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="nl"
      className={`${nunito.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        <RegisterServiceWorker />
        <UpdateNotice />
      </body>
    </html>
  );
}
