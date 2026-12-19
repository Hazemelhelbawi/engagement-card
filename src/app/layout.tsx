import type { Metadata, Viewport } from "next";
import { Italiana, Jost, Parisienne } from "next/font/google";
import { eventConfig } from "@/config/event";
import "./globals.css";

function metadataBaseUrl(): URL {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return new URL(explicit.endsWith("/") ? explicit : `${explicit}/`);
  }
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) {
    return new URL(`https://${vercel}/`);
  }
  return new URL("http://localhost:3000/");
}

const ogImageAlt = `${eventConfig.couple.first} & ${eventConfig.couple.second} — ${eventConfig.eventType}`;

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
  metadataBase: metadataBaseUrl(),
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
    images: [
      {
        url: eventConfig.invitationArtSrc,
        alt: ogImageAlt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ahmed & Manel · Engagement Celebration",
    description: "February 4, 2027 · Pipe & Vibe",
    images: [eventConfig.invitationArtSrc],
  },
};

export const viewport: Viewport = {
  themeColor: "#F3EBE2",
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
