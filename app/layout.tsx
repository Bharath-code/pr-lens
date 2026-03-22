import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Schibsted_Grotesk } from "next/font/google";
import { isClerkEnabled } from "@/lib/auth-config";
import "./globals.css";

const sans = Schibsted_Grotesk({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const display = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "PR Analyzer",
  description:
    "Know if a pull request is reviewable before you ask for review. PR Analyzer scores risk, estimates review time, flags critical paths, and suggests cleaner splits in seconds.",
  openGraph: {
    title: "PR Analyzer",
    description:
      "Instant PR risk scoring, review-time estimates, critical-path detection, and split guidance for developers and teams.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PR Analyzer",
    description:
      "Instant PR risk scoring, review-time estimates, critical-path detection, and split guidance.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkEnabled();

  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {clerkEnabled ? <ClerkShell>{children}</ClerkShell> : children}
      </body>
    </html>
  );
}

async function ClerkShell({ children }: { children: React.ReactNode }) {
  const { ClerkProvider } = await import("@clerk/nextjs");

  return <ClerkProvider>{children}</ClerkProvider>;
}
