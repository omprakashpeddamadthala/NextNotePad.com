import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

import { APP_BRAND, APP_LOGO } from "@/lib/constants/branding";
import { HOME_PAGE, SITE_NAME, SITE_URL } from "@/lib/seo/site";
import "./globals.css";
import "@/styles/themes.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_PAGE.title,
    template: `%s — ${SITE_NAME}`,
  },
  description: HOME_PAGE.description,
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: APP_LOGO.svg, type: "image/svg+xml" },
      { url: APP_LOGO.favicon, sizes: "32x32" },
      { url: APP_LOGO.favicon16, sizes: "16x16", type: "image/png" },
      { url: APP_LOGO.favicon32, sizes: "32x32", type: "image/png" },
      { url: APP_LOGO.icon192, sizes: "192x192", type: "image/png" },
      { url: APP_LOGO.icon512, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: APP_LOGO.appleTouch, sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: APP_BRAND.name,
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: APP_LOGO.backgroundColor },
    { media: "(prefers-color-scheme: light)", color: "#f5f6f8" },
  ],
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased font-sans`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var observer = new MutationObserver(function(mutations) {
                  for (var i = 0; i < mutations.length; i++) {
                    var m = mutations[i];
                    if (m.type === 'attributes' && m.attributeName === 'bis_skin_checked' && m.target && m.target.removeAttribute) {
                      m.target.removeAttribute('bis_skin_checked');
                    }
                  }
                });
                observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['bis_skin_checked'] });
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        className="flex h-full min-h-full flex-col overflow-hidden"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
