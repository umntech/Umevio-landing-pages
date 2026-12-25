import type { Metadata } from "next";
import { Outfit, DM_Serif_Display } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { client } from "@/lib/client.config";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  // Italic is loaded deliberately: the editorial lede and pull-quotes on
  // /ai-video set body-size copy in italic serif, which is the cheapest
  // available upgrade in perceived quality. Without it the browser would
  // synthesise a slanted roman and look wrong.
  style: ["normal", "italic"],
  variable: "--font-dmserif",
  display: "swap",
});

export const metadata: Metadata = {
  /* Required for Next to turn the relative og:image paths on child routes into
     absolute URLs — without it the build warns and falls back to localhost:3000,
     which would make every shared link show a broken image. */
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://ads.umevio.com"),
  title: "Umevio",
  description: "Performance marketing studio — Meta & Google Ads, AI creative, and landing pages. Founder-led.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${dmSerif.variable}`}>
      <head>
        {/* The founder's own visits (2026-12-26). Opening any page once with
            ?internal=1 marks that browser; from then on it sends nothing to Meta
            or GA4. ?internal=0 undoes it. Runs before the tracking scripts. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var i=new URLSearchParams(location.search).get('internal');if(i==='1')localStorage.setItem('umevio_internal','1');if(i==='0')localStorage.removeItem('umevio_internal');if(localStorage.getItem('umevio_internal')==='1'){window.__umevioInternal=true;window['ga-disable-${client.tracking.ga4Id}']=true}}catch(e){}` }} />
        {/* Meta Domain Verification — TODO: add Umevio's own verification code from Meta Business */}
        {/* Preconnect — reduces critical-path latency for 3rd-party origins */}
        <link rel="preconnect" href="https://connect.facebook.net" crossOrigin="" />
        <link rel="dns-prefetch" href="https://connect.facebook.net" />
        <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="" />
        <link rel="preconnect" href="https://www.gstatic.com" crossOrigin="" />
      </head>
      <body className="font-outfit bg-proCream antialiased">
        {children}
        {/* Google Analytics 4 — deferred, does not block render */}
        <Script id="ga4-js" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${client.tracking.ga4Id}`} />
        <Script id="ga4-config" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${client.tracking.ga4Id}');`}</Script>
        {/* GTM intentionally omitted — Umevio has no GTM container yet (client.tracking.gtmId is blank).
            When a container is created, re-add the GTM <Script> + noscript <iframe> here. */}
        {/* Meta Pixel stub — afterInteractive ensures fbq() exists before any button click */}
        <Script id="meta-pixel-stub" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[]}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');if(!window.__umevioInternal){fbq('init','${client.tracking.pixelId}');fbq('track','PageView')}`}</Script>
        {/* fbevents.js — still lazy-loaded to keep TBT low; queued calls above drain on load */}
        <Script id="meta-pixel-sdk" strategy="lazyOnload" src="https://connect.facebook.net/en_US/fbevents.js" />
        <noscript>
          <img height="1" width="1" style={{display:"none"}}
            src={`https://www.facebook.com/tr?id=${client.tracking.pixelId}&ev=PageView&noscript=1`}
          />
        </noscript>
      </body>
    </html>
  );
}
