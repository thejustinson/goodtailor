import type { Metadata, Viewport } from "next";
import { Fjalla_One, Host_Grotesk } from "next/font/google";
import "./globals.css";

const hostGrotesk = Host_Grotesk({
  variable: "--font-host-grotesk",
  subsets: ["latin"],
});

const fjallaOne = Fjalla_One({
  variable: "--font-fjalla-one",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "goodtailors",
    template: "%s | goodtailors",
  },
  description: "Business management for tailoring shops and fashion houses",
  manifest: "/manifest.webmanifest",
  applicationName: "goodtailors",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "goodtailors",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
  ],
};

const themeScript = `
  try {
    const preference = localStorage.getItem("goodtailors-theme");
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const resolved = preference === "system" || !preference
      ? (systemDark ? "dark" : "light")
      : preference;
    document.documentElement.dataset.theme = resolved;
  } catch (_) {}

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${hostGrotesk.variable} ${fjallaOne.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
