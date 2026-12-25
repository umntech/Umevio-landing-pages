import type { Metadata } from 'next';
import Script from 'next/script';
import AiVideoLanding from '@/components/AiVideoLanding';
import { client } from '@/lib/client.config';

/**
 * /ai-video — the AI talking-head video service page.
 *
 * Built from scratch on the REAL umevio.com design system (warm-dark ground,
 * rouge accent, DM Serif Display + Outfit), NOT on the inherited Proalign
 * LandingPage template — which is light-themed, dental-shaped, and still has
 * Proalign's teal hardcoded through it.
 *
 * Content and prices come from the founder-approved India prices of 2026-11-22
 * (Learn DM/Meta Campaign Workflow/clients/umevio/client-facts.md). Change that
 * record first, then this file — never improvise a price here.
 *
 * GUARDRAIL: no invented numbers anywhere. Every figure on this page is a price,
 * a duration or a capacity, and all of them are true.
 */

export const metadata: Metadata = {
  title: 'AI Video Content Engine — Umevio',
  description:
    'Your own AI avatar, a reel every week, without filming. Scripted, edited, honestly labelled AI video for owners and experts who are the face of their business. Built by the person who also runs the ads.',
  robots: { index: true, follow: true },
  /* The share card is built by scripts/build-og-image.cjs and committed to
     public/images/ai-video/og.png. It is NOT generated at request time: Next 14
     bundles a copy of @vercel/og that calls path.join() on a file:// URL, which
     Windows mangles, so the opengraph-image.tsx convention crashes `next build`
     on any Windows machine. Re-run the script if the headline or brand changes. */
  openGraph: {
    title: 'Your own AI avatar. A reel every week. — Umevio',
    description:
      'AI video for owners and experts who are the face of their business. Fifteen minutes of recording, once. Scripts written, videos edited, every one labelled.',
    type: 'website',
    siteName: 'Umevio',
    images: [{ url: '/images/ai-video/og.png', width: 1200, height: 630, alt: 'Umevio — Your own AI avatar. A reel every week.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Your own AI avatar. A reel every week. — Umevio',
    description:
      'AI video for owners and experts who are the face of their business. Fifteen minutes of recording, once.',
    images: ['/images/ai-video/og.png'],
  },
};

export default function AiVideoPage() {
  return (
    <>
      <AiVideoLanding />
      {/* Microsoft Clarity (2026-12-26): heatmaps and session replays. Lives here,
          not in the root layout, because the privacy policy covers this page only.
          Skipped in the founder's own browser (?internal=1, see app/layout.tsx).
          The form carries data-clarity-mask, so typed answers are never sent. */}
      <Script id="ms-clarity" strategy="afterInteractive">{`if(!window.__umevioInternal){(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${client.tracking.clarityId}")}`}</Script>
    </>
  );
}
