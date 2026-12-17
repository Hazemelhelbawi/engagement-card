import type { Metadata, Viewport } from "next";
import { Italiana, Jost, Parisienne } from "next/font/google";
import "./globals.css";

const display = Italiana({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

const body = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

const script = Parisienne({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Ahmed & Manel · Engagement Celebration",
    template: "%s · Ahmed & Manel",
  },
  description:
    "You are invited to the engagement celebration of Ahmed and Manel on February 4, 2027 at Pipe & Vibe.",
  applicationName: "Ahmed & Manel",
  openGraph: {
    title: "Ahmed & Manel · Engagement Celebration",
    description: "February 4, 2027 · Pipe & Vibe",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#e4eff6",
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${script.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
