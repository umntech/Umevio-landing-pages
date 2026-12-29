'use client';

import { useState, useEffect, useRef, useCallback, memo, type CSSProperties, type ReactNode } from 'react';
import { client } from '@/lib/client.config';

/**
 * AiVideoLanding — the /ai-video page, built on the REAL umevio.com design
 * system (warm ink ground, cream paper, rouge accent, DM Serif + Outfit), NOT
 * on the inherited Proalign template.
 *
 * GUARDRAIL: not one invented number on this page. Every figure is a price, a
 * duration or a capacity — all true, all verifiable.
 *
 * ── Design system (added in the premium pass) ───────────────────────────────
 * Everything visual now comes from the four scales below: T (colour), SP
 * (space), RA (radius), FS (type). Before this, ~40 hand-written rgba literals
 * and half-pixel font sizes were copy-pasted between sections, which is why
 * every section looked identical — there was no system to vary, only defaults
 * to repeat. Add a variation by composing these, never by inventing a literal.
 */

/* ── Where the video lives ────────────────────────────────────────────────
   The site is on Vercel; the video is on Cloudflare R2. Set
   NEXT_PUBLIC_VIDEO_BASE to the R2 public base URL (no trailing slash) and every
   path below follows it. Unset, it falls back to /videos so local development
   works from public/videos — which is gitignored, so 346 MB of video never
   enters the repo. */
const V = process.env.NEXT_PUBLIC_VIDEO_BASE || '/videos';

/* ── Colour (from umevio.com :root) ───────────────────────────────────────── */
const T = {
  warmDark: '#1C1208',
  ink: '#141010',
  surface: '#2A1F12',
  surface2: '#332618',
  rouge: '#D94F3D',
  rougeLit: '#E2654F',
  turmeric: '#E8A838',
  sage: '#5C7A5F',
  dust: '#F0E9DF',
  paper: '#FAF6F0',
  muted: '#A89880',
  /* Lifted from #6B5A47. That measured 2.86:1 on ink and 2.44:1 on surface —
     failing AA even for large text — and was carrying the pricing sub-line, the
     hero caption, the whole strip and the footer. Muddy small type is one of
     the most reliable "cheap" tells. This clears 4.5:1 and still recedes. */
  dim: '#8A7660',
  /* Ink-side equivalent, for the inverted (paper-ground) section. */
  inkMuted: '#6B5A47',
};

/* ── Space — one scale, no arbitrary gaps ─────────────────────────────────── */
const SP = { xs: 6, sm: 10, md: 16, lg: 24, xl: 34, xxl: 52, huge: 76 } as const;

/* ── Radius — three steps, not eleven ─────────────────────────────────────── */
const RA = { sm: 14, md: 22, lg: 30, pill: 999 } as const;

/* ── Type — a real ratio scale. The old sizes (12.5 / 13.5 / 15.5 / 16.5 / 19 /
   44 / 46) were fussed half-pixels: nothing wrong individually, collectively
   improvised. ───────────────────────────────────────────────────────────── */
const FS = { xs: 13, sm: 15, base: 17, md: 21, lg: 28, xl: 38, xxl: 52, huge: 76 } as const;

const SERIF = 'var(--font-dmserif), Georgia, serif';

/* ── Section padding — the page rhythm now alternates instead of repeating a
   single clamp() five times. ────────────────────────────────────────────── */
const PAD = {
  tight: 'clamp(48px, 6vw, 68px)',
  normal: 'clamp(58px, 8vw, 88px)',
  wide: 'clamp(76px, 10vw, 124px)',
} as const;

/**
 * The card recipe.
 *
 * The old cards all wore `1px solid rgba(240,233,223,.10)` — a full-perimeter
 * 10%-white hairline on a dark gradient. That is the 2022 Linear/Vercel look; it
 * reads generic-tech and fights the warm-editorial direction in CLAUDE.md.
 * Cards are now separated by *value and space*, with a single top-edge inset
 * highlight that reads as light falling on an edge rather than a drawn box.
 */
function card(opts: { lit?: boolean; radius?: number } = {}): CSSProperties {
  const { lit = false, radius = RA.md } = opts;
  return {
    height: '100%',
    borderRadius: radius,
    background: lit
      ? `linear-gradient(180deg, rgba(217,79,61,.17) 0%, ${T.ink} 58%)`
      : `linear-gradient(180deg, ${T.surface2} 0%, ${T.ink} 100%)`,
    boxShadow: lit
      ? `inset 0 1px 0 rgba(226,101,79,.42), 0 1px 0 rgba(217,79,61,.20), 0 26px 60px rgba(0,0,0,.34)`
      : `inset 0 1px 0 rgba(255,255,255,.07), 0 18px 44px rgba(0,0,0,.26)`,
  };
}

/* ── Reveal on scroll ─────────────────────────────────────────────────────── */
/**
 * Two paths, by capability.
 *
 * Where the browser supports CSS scroll-driven animation, the reveal is tied to
 * scroll *progress* via `animation-timeline: view()` — continuous, scrubbable,
 * and the thing that separates a page that feels expensive from one that fires
 * a binary fade. No JS, no observer.
 *
 * Everywhere else, the old IntersectionObserver still runs.
 */
function supportsViewTimeline() {
  /* window.CSS, not the bare CSS global: in a .tsx the unqualified name
     resolves to a type, not the CSSOM object. */
  return typeof window !== 'undefined'
    && typeof window.CSS?.supports === 'function'
    && window.CSS.supports('animation-timeline: view()');
}

function useReveal<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      supportsViewTimeline() ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setShown(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setShown(true); obs.disconnect(); } },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, shown };
}

function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const { ref, shown } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className="reveal"
      data-shown={shown ? 'true' : 'false'}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/**
 * The work rail.
 *
 * A native horizontal scroller that drifts on its own until someone interacts,
 * then gets out of the way. Two things have to be true at once: the visitor can
 * reach any video immediately (scroll, swipe, drag, arrows), and the strip still
 * advertises itself when nobody is touching it.
 *
 * The track renders its items twice, so the drift can wrap by subtracting half
 * the scroll width — the seam is invisible because the content either side of it
 * is identical.
 */
const RAIL_SPEED = 42; // px per second

function useRail() {
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const drag = useRef({ active: false, startX: 0, startLeft: 0, moved: false });
  /* Hover pausing covers the mouse. Touch has no hover, and the drag handlers
     deliberately leave touch to the browser — so without this the drift would
     keep adding scrollLeft while a finger is mid-swipe and all through the
     momentum afterwards, i.e. the strip would fight the user on every phone. */
  const idleUntil = useRef(0);
  /* The grab cursor is toggled straight on the node rather than through React
     state. Re-rendering the page on pointerdown is both wasteful and, before
     Tile was hoisted, actively broke clicking — there is no reason for a cursor
     change to go through the render tree at all. */
  const setDragAttr = (v: boolean) => { ref.current?.setAttribute('data-drag', v ? 'true' : 'false'); };

  /* Consulted by the tile's click handler: a drag that ends over a tile must not
     also open that tile's video. */
  const movedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    /* The wrap distance is the width of ONE copy of the list, measured as the
       gap between the first tile and its duplicate. Deriving it from
       scrollWidth / 2 would be wrong: the track carries 16px of padding on both
       ends, so half the scroll width overshoots a copy by 8px and the seam
       visibly jumps every lap. */
    let copyW = 0;
    const measure = () => {
      const tiles = el.querySelectorAll<HTMLElement>('.mq-tile');
      const n = tiles.length / 2;
      copyW = n >= 1 && tiles[n] ? tiles[n].offsetLeft - tiles[0].offsetLeft : 0;
    };
    measure();

    /* Start just off zero. The backward wrap below triggers at the left edge,
       and a rail that loads with the pointer already over it (so the drift is
       paused, so scrollLeft never leaves 0) would otherwise jump a whole copy
       on its first frame. */
    if (el.scrollLeft === 0) el.scrollLeft = 2;

    const ro = new ResizeObserver(measure);
    ro.observe(el);

    /* Any hands-on input parks the drift for a moment. touchmove refreshes the
       window continuously, so a long swipe plus its momentum is fully covered. */
    const HOLD = 2500;
    const hold = () => { idleUntil.current = performance.now() + HOLD; };
    const holdEvents: (keyof HTMLElementEventMap)[] = ['touchstart', 'touchmove', 'touchend', 'wheel'];
    holdEvents.forEach((n) => el.addEventListener(n, hold, { passive: true }));

    const wrap = () => {
      if (copyW <= 0) return;
      if (el.scrollLeft >= copyW) el.scrollLeft -= copyW;
      else if (el.scrollLeft <= 1) el.scrollLeft += copyW;
    };

    /* Manual scrolling has to wrap too, otherwise dragging simply hits the end
       of the strip. This runs even under reduced motion, where the rail does not
       drift but is still fully scrollable. */
    el.addEventListener('scroll', wrap, { passive: true });

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    if (!still) {
      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(now - last, 64) / 1000; // clamped, so a backgrounded tab does not lurch
        last = now;
        if (!paused.current && !drag.current.active && now >= idleUntil.current) {
          el.scrollLeft += RAIL_SPEED * dt;
          wrap();
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('scroll', wrap);
      holdEvents.forEach((n) => el.removeEventListener(n, hold));
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    /* Touch is left to the browser: native momentum scrolling beats anything
       reimplemented here. This is only for mouse and pen. */
    if (e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;
    drag.current = { active: true, startX: e.clientX, startLeft: el.scrollLeft, moved: false };
    movedRef.current = false;
    setDragAttr(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    if (Math.abs(dx) > 6) { drag.current.moved = true; movedRef.current = true; }
    el.scrollLeft = drag.current.startLeft - dx;
  };

  const endDrag = () => {
    if (!drag.current.active) return;
    drag.current.active = false;
    setDragAttr(false);
    /* Cleared on the next frame so the click that follows this pointerup can
       still see that a drag happened. */
    requestAnimationFrame(() => { movedRef.current = false; });
  };

  const nudge = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const tile = el.querySelector('.mq-tile') as HTMLElement | null;
    const step = (tile?.offsetWidth ?? 220) + 16;
    idleUntil.current = performance.now() + 1200; // let the smooth scroll land
    el.scrollBy({ left: dir * step * 2, behavior: 'smooth' });
  };

  return {
    ref, movedRef, nudge, endDrag,
    onPointerDown, onPointerMove,
    pause: () => { paused.current = true; },
    resume: () => { paused.current = false; },
  };
}

/* ── Section eyebrow ──────────────────────────────────────────────────────── */
/**
 * Eyebrow colour used to be arbitrary — rouge, turmeric and sage appeared
 * across sections with no rule, which reads as improvisation. It is now
 * systematic: rouge = process (how the thing works), turmeric = proof (evidence
 * you can check), sage = ethics (what I won't do).
 */
const EYEBROW = { process: T.rouge, proof: T.turmeric, ethics: T.sage } as const;

function Eyebrow({ tone, children, onPaper = false }: { tone: keyof typeof EYEBROW; children: ReactNode; onPaper?: boolean }) {
  return (
    <p style={{
      fontSize: FS.xs,
      letterSpacing: '.18em',
      textTransform: 'uppercase',
      fontWeight: 600,
      /* Sage at its brand value is too light to sit on paper; this is the same
         hue darkened until it clears AA against #FAF6F0. */
      color: onPaper && tone === 'ethics' ? '#43593F' : EYEBROW[tone],
      margin: `0 0 ${SP.md}px`,
    }}>{children}</p>
  );
}

/* ── Inline SVG icons (never emoji) ───────────────────────────────────────── */
const Icon = {
  camera: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 7l-7 5 7 5V7z" /><rect x="1" y="5" width="15" height="14" rx="2" />
    </svg>
  ),
  clock: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
    </svg>
  ),
  spark: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3z" />
    </svg>
  ),
  user: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  ),
  check: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  ),
  arrow: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 5l7 7-7 7" />
    </svg>
  ),
  whatsapp: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.2-.7.1-.2.3-.7 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5 0-.2 0-.4 0-.5 0-.2-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1.1 2.8 1.2 3c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3z" />
      <path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1112 20.2z" />
    </svg>
  ),
};

/* ── Content ──────────────────────────────────────────────────────────────── */

/* 2026-12-09: rewritten around the two ads. K1 = the paid shoot that lands
   late; K2 = the retakes that keep experts off video. The generic "week three"
   and "editing tax" cards spoke to neither. */
/* `stamp` (2026-12-09 design pass) is lifted from each card's own copy, so no
   new figure is introduced: three takes, a week's wait, the AI look. */
const PROBLEMS = [
  { stamp: 'Take 3', title: 'One more take', body: 'Phone up, light on, mic in. Three takes, a stumble, delete. The last video on your profile is months old.' },
  { stamp: '+1 week', title: 'The shoot day', body: 'You book the camera guy, block half a day, then wait a week for the edit. By then the topic has moved on.' },
  { stamp: 'AI?', title: 'The AI look', body: "You've tried the tools. The output looks like AI, and you won't put that under your name." },
];

const STEPS = [
  { n: '1', chip: '15 min, once', t: 'Record once', d: 'Fifteen minutes, on your phone, sitting down. I tell you exactly what to say. That is the whole ask, for the entire engagement, not just the first month.' },
  { n: '2', chip: 'One sentence', t: 'Send a topic', d: 'A sentence is enough. I research it, write the script, and send it to you. Nothing renders until you reply "ok".' },
  { n: '3', chip: 'Ready to post', t: 'Get finished videos', d: 'Script written, video made, captions and music on it, ready to post. You will never get raw AI output with your face on it.' },
];

/* `was` (optional) carries a genuine introductory price, shown against the struck
   standard price. The 2026-09-26 repricing dropped every introductory discount
   (the trial is credited to month 1 instead), so no tier sets it today; the
   render path stays for when one returns.
   Every figure here comes from the founder-approved India prices of 2026-11-22
   (Learn DM/Meta Campaign Workflow/clients/umevio/client-facts.md). Change that
   record first, then this file — never improvise a price here. */
type Tier = { name: string; price: string; note: string; bullets: string[]; hot: boolean; risk: boolean; was?: string; wasLabel?: string };
const TIERS: Tier[] = [
  { name: 'Try one', price: '₹3,999', note: 'a single finished video', bullets: ['One reel, start to finish', 'Script written for you', 'Fully credited to your first month if you continue'], hot: false, risk: true },
  { name: 'Content engine', price: '₹12,999', note: 'per month · 4 finished reels', bullets: ['One reel every week', 'Avatar + voice setup free', 'You approve every script', '2 rounds of changes on every reel', 'No lock-in, cancel any month'], hot: true, risk: false },
  { name: 'Double volume', price: '₹22,999', note: 'per month · 8 finished reels', bullets: ['Two reels every week', 'Everything in the engine', 'Only 2 clients at this volume'], hot: false, risk: false },
  { name: 'Three a week', price: '₹29,999', note: 'per month · 12 finished reels', bullets: ['Three reels every week', 'Everything in the engine', 'Lowest price per reel', 'Only 2 clients at this volume'], hot: false, risk: false },
];

/* Message match for the Meta ads (fresh Meta workflow, Stage 3, 2026-11-22).
   One page serves both concepts; the hero echoes the ad that was tapped,
   picked from utm_content (K1 / K2 in the ad's URL tag). Everything below the
   hero is shared. Copy follows the concept cards: speed is stated as how the
   service works (no shoot day), never as a turnaround number, and nothing
   implies viewers can't tell it is AI. */
type Hero = { h1a: string; h1b: string; hot: string; lede: string };
const HEROES: Record<'base' | 'k1' | 'k2', Hero> = {
  base: { h1a: 'Your own AI avatar.', h1b: 'A reel ', hot: 'every week', lede: 'For owners and experts who are the face of their business, without the shoots or the camera.' },
  k1: { h1a: 'No shoot day.', h1b: 'Your reel, out while the ', hot: 'topic is live', lede: 'For owners who already pay for shoots, and still post after the moment has passed.' },
  /* K2 became "Then and Now" on 2026-12-09: the ad opens on "Same face. Same
     voice. Only one of us had to film." */
  k2: { h1a: 'Same face. Same voice.', h1b: 'You film ', hot: 'once', lede: 'For the face of the business who hates retakes. One 15-minute recording, then your AI twin makes the reels. Every one is labelled as AI.' },
};

/* Which headline to show, decided before the first paint (2026-12-30). It used
   to be React state set after load, so every ad visitor saw the general headline
   for a moment, then the ad's own, and the page jumped. All three headlines are
   now in the HTML and this script picks one through <html data-hero>. Same rule
   as the lead tags: this visit's utm_content, else the one saved for 30 days. */
const HERO_PICK = `try{var q=new URLSearchParams(location.search),c=q.get('utm_content')||'';if(!['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid'].some(function(k){return q.get(k)})){var v=JSON.parse(localStorage.getItem('umevio_ai_video_utm')||'null');if(v&&Date.now()-v.at<2592e6&&v.tags)c=v.tags.utm_content||''}c=c.toUpperCase();var h=/(^|[^A-Z0-9])K1([^0-9]|$)/.test(c)?'k1':/(^|[^A-Z0-9])K2([^0-9]|$)/.test(c)?'k2':'';if(h)document.documentElement.setAttribute('data-hero',h)}catch(e){}`;

/* Trimmed to five on 2026-12-09 (mobile: the form now sits above this list).
   Dropped: "do it myself" (the DIY persona is not targeted), "are you an agency"
   and "is this allowed" (both covered by the label answer and the footer). */
const FAQS = [
  { q: 'Will it really look like me?', a: 'It is built from your own 15-minute recording: your face, your voice, the way you talk. The video at the top of this page is me, made the same way. If you want to see your own before any monthly plan, start with a single trial reel.' },
  { q: 'Will my audience feel tricked?', a: 'They should not, because nothing is hidden. The video is labelled as AI, the words are yours, and you approve every script before it exists. Where a platform asks for an AI label, it gets one. The people who get into trouble here are the ones pretending, and that is a choice they made, not something the format did to them.' },
  { q: 'How much of my time does this actually take?', a: 'One fifteen-minute recording at the start. After that: send a topic, reply "ok" to a script. That is the whole ongoing commitment.' },
  { q: 'What if I hate the result?', a: 'Buy one video for ₹3,999 and find out before committing to anything monthly. If you continue, that ₹3,999 comes off your first month. Every reel includes two rounds of changes. There is no setup fee and no lock-in on the monthly plan either. If it stops working, stop, and I hand your recording back.' },
  { q: 'Whose account does my avatar live in?', a: 'Mine, operated under a written agreement. It is used only for scripts you approved, never shown or transferred to anyone, deleted within seven days if you ask. Your original recording stays yours and I will send you a copy whenever you want it, so you can rebuild elsewhere if you ever leave.' },
];

/* The work wall. Every item is a real delivered piece — nothing here is a mockup.
   Client names appear with the founder's authorisation (2026-08-12); he owns those
   relationships and confirmed he would speak to them directly. */
type Clip = { s: string; v: string; p: string; c: string; t: string; wide?: boolean };

const LIBRARY: Clip[] = [
  { s: 'd1', v: `${V}/d1-hero.mp4`, p: '/images/ai-video/d1-poster.webp', c: 'Umevio', t: 'One recording, every reel' },
  { s: 'pro-refine', v: `${V}/pro-refine.mp4`, p: '/images/ai-video/library/pro-refine.webp', c: 'Proalign', t: "When teeth don't follow the plan" },
  { s: 'mpi-secret', v: `${V}/mpi-secret.mp4`, p: '/images/ai-video/library/mpi-secret.webp', c: 'MPI Invest', t: 'A secret in investing' },
  { s: 'mpi-skills', v: `${V}/mpi-skills.mp4`, p: '/images/ai-video/library/mpi-skills.webp', c: 'MPI Invest', t: 'Skills over salary' },
  { s: 'pro-tooth', v: `${V}/pro-tooth.mp4`, p: '/images/ai-video/library/pro-tooth.webp', c: 'Proalign', t: 'One tooth moved after braces' },
  { s: 'mpi-suit', v: `${V}/mpi-suit.mp4`, p: '/images/ai-video/library/mpi-suit.webp', c: 'MPI Invest', t: 'If someone in a suit says that' },
  { s: 'd2', v: `${V}/d2-beforeafter.mp4`, p: '/images/ai-video/d2-poster.webp', c: 'Umevio', t: 'Raw vs finished' },
  { s: 'mpi-emi', v: `${V}/mpi-emi.mp4`, p: '/images/ai-video/library/mpi-emi.webp', c: 'MPI Invest', t: 'EMI or balance?' },
  { s: 'pro-aligners', v: `${V}/pro-aligners.mp4`, p: '/images/ai-video/library/pro-aligners.webp', c: 'Proalign', t: 'Clear aligners, honestly' },
  { s: 'mpi-everest', v: `${V}/mpi-everest.mp4`, p: '/images/ai-video/library/mpi-everest.webp', c: 'MPI Invest', t: 'Your own Everest' },
  { s: 'pro-rules', v: `${V}/pro-rules.mp4`, p: '/images/ai-video/library/pro-rules.webp', c: 'Proalign', t: 'The aligner rules' },
  { s: 'mpi-number', v: `${V}/mpi-number.mp4`, p: '/images/ai-video/library/mpi-number.webp', c: 'MPI Invest', t: 'Your real term cover number' },
  { s: 'mpi-nro', v: `${V}/mpi-nro.mp4`, p: '/images/ai-video/library/mpi-nro.webp', c: 'MPI Invest', t: 'NRO accounts and TDS' },
  { s: 'mpi-retire', v: `${V}/mpi-retire.mp4`, p: '/images/ai-video/library/mpi-retire.webp', c: 'MPI Invest', t: 'Will AI plan your retirement?' },
];

/* One rail, carrying the whole library. Earlier passes split it (two
   counter-scrolling rows, then a rail plus a static grid) — both restated the
   same work twice. The rail alone shows every piece at full size and keeps the
   section to a single gesture. */
const WALL_MARQUEE = LIBRARY;

/* /samples only (2026-12-18): the same work sorted by kind of business, so a
   lead finds videos that look like theirs; our own two live ads (K1, K2, the
   no-price cuts); and fully AI-made film ads at the end. */
const L = (s: string) => LIBRARY.find((x) => x.s === s)!;
const OUR_ADS: Clip[] = [
  { s: 'ad-k1', v: `${V}/ad-k1.mp4`, p: '/images/ai-video/library/ad-k1.webp', c: 'Ad 1 · Live now', t: 'By the time it is edited, the news is old' },
  { s: 'ad-k2', v: `${V}/ad-k2.mp4`, p: '/images/ai-video/library/ad-k2.webp', c: 'Ad 2 · Live now', t: 'Real 2021 vs AI twin 2026' },
];
const SAMPLE_CATS: { id: string; label: string; line: string; title: string; items: Clip[] }[] = [
  { id: 'finance', label: 'Founders & Finance', line: 'A founder explains, every week, without a single shoot.', title: 'Your MD on camera, every week. Without a shoot.', items: LIBRARY.filter((x) => x.c === 'MPI Invest') },
  { id: 'doctors', label: 'Doctors & Clinics', line: 'Patient questions, answered by the doctor, in their own voice.', title: 'Patient questions, answered in the doctor’s own voice.', items: LIBRARY.filter((x) => x.c === 'Proalign') },
  { id: 'marketing', label: 'Marketing', line: 'I run my own agency on my own AI twin. Every one of these is me.', title: 'My own agency runs on my own AI twin.', items: [
    L('d1'),
    { s: 'umv-pitch', v: `${V}/umv-pitch.mp4`, p: '/images/ai-video/library/umv-pitch.webp', c: 'Umevio', t: 'Rendered, not filmed' },
    L('d2'),
  ] },
];
const VIDEO_ADS: Clip[] = [
  { s: 'va-proalign', v: `${V}/va-proalign-v8.mp4`, p: '/images/ai-video/library/va-proalign.webp', c: 'Proalign', t: 'The mirror', wide: true },
  { s: 'va-ember', v: `${V}/va-ember.mp4`, p: '/images/ai-video/library/va-ember.webp', c: 'Ember', t: 'Made to be taken slowly' },
  { s: 'va-irul', v: `${V}/va-irul.mp4`, p: '/images/ai-video/library/va-irul.webp', c: 'Irul', t: 'Say it in the dark' },
  { s: 'va-bloom', v: `${V}/va-bloom.mp4`, p: '/images/ai-video/library/va-bloom.webp', c: 'Bloom', t: 'Every day' },
];
const JUMPS = [
  { id: 'our-ads', label: 'Our ads' },
  ...SAMPLE_CATS.map((c) => ({ id: `cat-${c.id}`, label: c.label })),
  { id: 'video-ads', label: 'AI video ads' },
].map((j, i) => ({ ...j, n: String(i).padStart(2, '0') }));

const MANIFESTO = [
  'Umevio uses AI replicas — with the written consent of the person cloned, script approval before anything renders, and platform AI labels wherever a viewer could mistake a replica for a live recording.',
  'We never build synthetic customers, fake testimonials, or anyone’s likeness without their personal consent. If that is what a project needs, we are the wrong studio.',
  'The system I build these in will not render a made-up number. It is a check that runs before anything ships, and a video that breaks it does not go out.',
];

/* ── Page CSS ─────────────────────────────────────────────────────────────── */

const CSS = `
        /* ── Reveal ──
           Fallback path: a transition flipped by IntersectionObserver.
           Enhanced path: tied to scroll progress, so the motion scrubs with the
           page instead of firing once. */
        .reveal { opacity: 0; transform: translateY(22px); transition: opacity .7s cubic-bezier(.22,.61,.36,1), transform .7s cubic-bezier(.22,.61,.36,1); }
        .reveal[data-shown="true"] { opacity: 1; transform: none; }
        @supports (animation-timeline: view()) {
          .reveal { opacity: 1; transform: none; transition: none;
            animation: rv-rise linear both;
            animation-timeline: view();
            animation-range: entry 4% cover 24%; }
          @keyframes rv-rise { from { opacity: 0; transform: translateY(26px); } to { opacity: 1; transform: none; } }
        }
        @media (prefers-reduced-motion: reduce) { .reveal { opacity: 1 !important; transform: none !important; transition: none !important; animation: none !important; } }

        /* ── Grain ──
           Replaces the old 64px line grid, which was a startup-dashboard motif
           fighting a warm-editorial brand. This is paper tooth: it reads as
           print stock rather than a dev tool. */
        .av-grain { position: relative; isolation: isolate; }
        .av-grain::after { content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 1; opacity: .55;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E");
          background-size: 200px 200px; mix-blend-mode: overlay; }
        .av-grain > * { position: relative; z-index: 2; }
        .av-grain--paper::after { mix-blend-mode: multiply; opacity: .42; }

        .av-btn { transition: background-color .2s ease, color .2s ease, box-shadow .2s ease, transform .2s ease; }
        .av-btn:hover { transform: translateY(-1px); }
        .av-card { transition: box-shadow .28s ease, transform .28s ease; }
        a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, summary:focus-visible {
          outline: 2px solid ${T.turmeric}; outline-offset: 3px; border-radius: 6px;
        }
        .av-in::placeholder { color: ${T.dim}; }

        /* Custom select chevron. The native control was rendering the OS arrow
           and OS option list — a grey Windows dropdown in the middle of a dark
           form, and the most visible break in the design. */
        .av-select { -webkit-appearance: none; -moz-appearance: none; appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='9' viewBox='0 0 14 9' fill='none'%3E%3Cpath d='M1 1l6 6 6-6' stroke='%23A89880' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
          background-repeat: no-repeat; background-position: right 18px center; padding-right: 46px !important; }
        .av-select option { background: ${T.ink}; color: ${T.dust}; }

        /* ── Wordmark ── no nav links, no escape routes; just proof of who this
           is. Previously the brand did not appear until the footer, so a cold ad
           click scrolled the entire page without ever seeing it. */
        .av-mark { position: absolute; top: clamp(20px, 3vw, 30px); left: 20px; z-index: 3; text-decoration: none;
          font-family: ${SERIF}; font-size: ${FS.md}px; color: ${T.paper}; letter-spacing: -.01em; line-height: 1; }
        @media (min-width: 1160px) { .av-mark { left: calc((100vw - 1120px) / 2); } }

        /* ── The work wall ──
           A real horizontal scroller that also drifts on its own, rather than a
           CSS-animated track. The animation-only version made you wait for a
           given video to come round; now every input gets through — trackpad
           swipe, touch, click-drag, and the arrow buttons — and the drift stops
           the moment anyone touches it. The auto-scroll lives in JS because a
           transform animation and native scrolling cannot share one element. */
        .mq-wrap { position: relative; }
        .mq { overflow-x: auto; overflow-y: hidden; overscroll-behavior-x: contain;
          scrollbar-width: none; -ms-overflow-style: none; cursor: grab;
          -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%); mask-image: linear-gradient(90deg, transparent 0%, #000 6%, #000 94%, transparent 100%); }
        .mq::-webkit-scrollbar { display: none; }
        .mq[data-drag="true"] { cursor: grabbing; }
        .mq-track { display: flex; gap: 16px; width: max-content; padding: 2px 16px; }

        /* Arrows — the one affordance a mouse-wheel user has, since a vertical
           wheel does not move a horizontal scroller. Pointer devices only. */
        .mq-nav { position: absolute; top: 50%; transform: translateY(-50%); z-index: 4;
          width: 46px; height: 46px; border-radius: ${RA.pill}px; border: none; display: none;
          place-items: center; cursor: pointer; color: ${T.dust};
          background: rgba(20,16,16,.82); backdrop-filter: blur(8px);
          box-shadow: inset 0 0 0 1px rgba(240,233,223,.20), 0 8px 26px rgba(0,0,0,.44);
          transition: background-color .2s ease, color .2s ease, transform .2s ease; }
        @media (min-width: 768px) and (hover: hover) { .mq-nav { display: grid; } }
        .mq-nav:hover { background: ${T.rouge}; color: ${T.paper}; }
        .mq-nav--prev { left: 14px; }
        .mq-nav--next { right: 14px; }

        .mq-tile { position: relative; flex: 0 0 auto; width: 208px; border-radius: ${RA.sm}px; overflow: hidden;
          border: none; background: ${T.ink}; padding: 0; display: block; cursor: pointer; aspect-ratio: 9 / 16;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,.06), 0 16px 40px rgba(0,0,0,.34);
          transition: box-shadow .25s ease, transform .25s ease; }
        .mq-tile:hover { transform: translateY(-4px);
          box-shadow: inset 0 0 0 1px rgba(217,79,61,.62), 0 22px 52px rgba(0,0,0,.46); }
        .mq-tile img, .mq-tile video { width: 100%; height: 100%; object-fit: cover; display: block; }
        .mq-tile video { position: absolute; inset: 0; z-index: 2; }
        .mq-play { position: absolute; top: 10px; right: 10px; width: 30px; height: 30px; border-radius: ${RA.pill}px;
          display: grid; place-items: center; background: rgba(217,79,61,.92); color: ${T.paper}; z-index: 3;
          transition: opacity .2s ease; }
        .mq-tile[data-preview="true"] .mq-play { opacity: 0; }
        .mq-meta { position: absolute; left: 0; right: 0; bottom: 0; padding: 46px 13px 12px; text-align: left; z-index: 3;
          background: linear-gradient(180deg, rgba(20,16,16,0) 0%, rgba(20,16,16,.78) 38%, rgba(20,16,16,.97) 72%); }
        @media (min-width: 768px) { .mq-tile { width: 268px; } }
        /* /samples category rows: plain swipe rows, no drift. */
        .cat-row { display: flex; align-items: center; gap: 16px; overflow-x: auto; overscroll-behavior-x: contain;
          scroll-snap-type: x mandatory; scrollbar-width: none; padding: 4px 20px 10px; }
        .cat-row::-webkit-scrollbar { display: none; }
        .cat-row .mq-tile { scroll-snap-align: start; }
        .cat-row { scroll-padding-inline: 20px; }
        @media (min-width: 1160px) { .cat-row { padding-left: calc((100% - 1080px) / 2); padding-right: calc((100% - 1080px) / 2); scroll-padding-inline: calc((100% - 1080px) / 2); } }
        /* Same height as the 9:16 tiles beside it (208 or 268 px wide), so the row stays even. */
        .mq-tile.mq-tile--wide { aspect-ratio: auto; width: calc(208px * 256 / 81); height: calc(208px * 16 / 9); }
        @media (min-width: 768px) { .mq-tile.mq-tile--wide { width: calc(268px * 256 / 81); height: calc(268px * 16 / 9); } }
        .ads-pair { display: flex; gap: 14px; justify-content: center; }
        .ads-pair .mq-tile { width: min(300px, calc(50vw - 27px)); }
        .jump { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; padding: 18px 20px; justify-content: flex-start; }
        .jump::-webkit-scrollbar { display: none; }
        @media (min-width: 768px) { .jump { justify-content: center; flex-wrap: wrap; } }
        .jump a { flex: 0 0 auto; padding: 10px 16px; border-radius: ${RA.pill}px; font-size: 14px; color: ${T.paper}; text-decoration: none;
          box-shadow: inset 0 0 0 1px rgba(240,233,223,.22); transition: background-color .2s ease; }
        .jump a:hover { background: ${T.rouge}; }
        /* ── /samples segments (2026-12-18 design pass) ──
           Each kind of work is its own room: its own ground, accent and texture,
           so the page reads as chapters rather than one long wall. */
        .seg { position: relative; padding: clamp(64px, 9vw, 112px) 0; overflow: hidden; --acc: ${T.turmeric}; }
        .seg-in { max-width: 1120px; margin: 0 auto; padding: 0 20px; position: relative; z-index: 2; }
        .seg-head { display: grid; grid-template-columns: auto 1fr; gap: 6px 22px; align-items: end; margin-bottom: ${SP.xl}px; }
        .seg-no { font-family: ${SERIF}; font-size: clamp(64px, 10vw, 124px); line-height: .82; color: transparent;
          -webkit-text-stroke: 1px var(--acc); opacity: .85; letter-spacing: -0.03em; }
        .seg-kicker { display: inline-flex; align-items: center; gap: 10px; margin: 0 0 10px; font-size: 12px; letter-spacing: .2em;
          text-transform: uppercase; color: var(--acc); }
        .seg-kicker i { font-style: normal; padding: 3px 9px; border-radius: ${RA.pill}px; box-shadow: inset 0 0 0 1px var(--acc); letter-spacing: .08em; }
        .seg-title { font-family: ${SERIF}; font-size: clamp(28px, 4.4vw, 46px); line-height: 1.08; letter-spacing: -0.015em; margin: 0; color: ${T.paper}; max-width: 720px; }
        .seg-rule { height: 1px; margin-top: ${SP.lg}px; background: linear-gradient(90deg, var(--acc), transparent 70%); opacity: .55; }
        .seg .mq-meta > span:first-child { color: var(--acc) !important; }
        .seg .mq-tile:hover { box-shadow: inset 0 0 0 1px var(--acc), 0 24px 56px rgba(0,0,0,.5); }
        .seg .mq-play { background: var(--acc); color: ${T.ink}; }
        @media (max-width: 560px) { .seg-head { grid-template-columns: 1fr; } .seg-no { font-size: 64px; } }

        .seg--ads { --acc: ${T.turmeric}; text-align: center;
          background: radial-gradient(60% 55% at 50% 0%, rgba(217,79,61,.38) 0%, rgba(217,79,61,0) 70%),
            radial-gradient(40% 40% at 50% 100%, rgba(232,168,56,.10) 0%, rgba(232,168,56,0) 70%), linear-gradient(180deg, #2A0F0B 0%, #160A07 100%); }
        .seg--ads .seg-title { margin: 0 auto; }
        .live { display: inline-flex; align-items: center; gap: 10px; padding: 8px 16px; border-radius: ${RA.pill}px; font-size: 13px; color: ${T.dust};
          background: rgba(20,16,16,.55); box-shadow: inset 0 0 0 1px rgba(232,168,56,.35); margin-bottom: ${SP.lg}px; }
        .live b { width: 8px; height: 8px; border-radius: 50%; background: #4ADE80; box-shadow: 0 0 0 0 rgba(74,222,128,.6); animation: livepulse 1.8s ease-out infinite; }
        @keyframes livepulse { to { box-shadow: 0 0 0 10px rgba(74,222,128,0); } }
        @media (prefers-reduced-motion: reduce) { .live b { animation: none; } }
        .frame { padding: 1.5px; border-radius: ${RA.sm + 2}px; background: linear-gradient(160deg, rgba(232,168,56,.95), rgba(217,79,61,.55) 45%, rgba(255,255,255,.10));
          box-shadow: 0 30px 80px rgba(0,0,0,.55), 0 0 60px rgba(217,79,61,.18); }
        .frame .mq-tile { display: block; }

        .seg--finance { --acc: #E8B65A;
          background: repeating-linear-gradient(135deg, rgba(232,182,90,.045) 0 1px, transparent 1px 16px),
            radial-gradient(70% 60% at 90% 0%, rgba(232,168,56,.16) 0%, rgba(232,168,56,0) 70%), linear-gradient(180deg, #17130D 0%, #0D0B08 100%); }
        .seg--doctors { --acc: #9CC4A2;
          background: radial-gradient(rgba(156,196,162,.12) 1px, transparent 1.3px) 0 0 / 20px 20px,
            radial-gradient(70% 60% at 10% 0%, rgba(92,122,95,.32) 0%, rgba(92,122,95,0) 70%), linear-gradient(180deg, #0E1713 0%, #0B0F0D 100%); }
        .seg--marketing { --acc: ${T.rougeLit};
          background: radial-gradient(60% 70% at 100% 50%, rgba(217,79,61,.22) 0%, rgba(217,79,61,0) 70%), linear-gradient(180deg, #1E0F0B 0%, #140B08 100%); }

        .seg--film { --acc: ${T.rouge}; background: ${T.paper}; color: ${T.ink}; }
        .seg--film .seg-title { color: ${T.ink}; }
        .seg--film .seg-no { -webkit-text-stroke: 1px ${T.ink}; opacity: .55; }
        .seg--film .mq-tile { box-shadow: 0 22px 50px rgba(28,18,8,.28); }
        .seg--film .mq-meta > span:first-child { color: ${T.turmeric} !important; }
        .seg--film .mq-play { background: ${T.rouge}; color: ${T.paper}; }
        .perf { position: absolute; left: 0; right: 0; height: 26px; z-index: 2; background: ${T.ink};
          -webkit-mask: repeating-linear-gradient(90deg, #000 0 10px, transparent 10px 24px) center / 100% 10px no-repeat, linear-gradient(#000, #000);
          -webkit-mask-composite: xor; mask-composite: exclude; }
        .perf--top { top: 0; } .perf--bot { bottom: 0; }

        .jump-wrap { background: linear-gradient(180deg, rgba(20,16,16,.0), rgba(20,16,16,.6)); box-shadow: inset 0 -1px 0 rgba(232,168,56,.18); }
        .jump a { display: inline-flex; align-items: baseline; gap: 8px; background: rgba(255,255,255,.03); }
        .jump a span { font-family: ${SERIF}; color: ${T.turmeric}; font-size: 13px; }
        .ornament { display: flex; align-items: center; justify-content: center; gap: 14px; color: ${T.turmeric}; margin: 0 auto ${SP.lg}px; max-width: 320px; }
        .ornament::before, .ornament::after { content: ''; height: 1px; flex: 1; background: linear-gradient(90deg, transparent, rgba(232,168,56,.6)); }
        .ornament::after { background: linear-gradient(90deg, rgba(232,168,56,.6), transparent); }
        .player-box.player-box--wide { max-width: min(960px, calc((100vh - 150px) * 1.7778)); }

        /* ── Two-column on desktop ──
           A 9:16 video in a full-width column leaves a huge void beside it on a
           laptop. These sections put the copy next to the video instead. */
        .split { display: grid; gap: ${SP.xl}px; }
        .split-media { justify-self: start; width: 100%; max-width: 356px; }
        @media (min-width: 920px) {
          .split { grid-template-columns: 1.05fr 0.95fr; gap: 60px; align-items: center; }
          .split-media { justify-self: end; margin-top: 0 !important; max-width: 400px; }
          .split-copy { max-width: 560px; }
        }

        /* One headline per ad, chosen by HERO_PICK before the first paint. */
        .hv { display: none; }
        .hv-base { display: inline; }
        html[data-hero="k1"] .split--hero .hv-base, html[data-hero="k2"] .split--hero .hv-base { display: none; }
        html[data-hero="k1"] .split--hero .hv-k1, html[data-hero="k2"] .split--hero .hv-k2 { display: inline; }

        /* Phones, /ai-video: headline, then the reel, inside the first screen
           (2026-12-30). 14 of 25 phone visitors never scrolled, and the reel
           started ~870px down. The copy wrapper dissolves so the reel can sit
           between the headline and the text; its height is what the screen has
           left above the sticky bar. */
        @media (max-width: 767px) {
          .split--hero { display: flex; flex-direction: column; gap: 0; margin-top: -8px !important; }
          .split--hero > .split-copy { display: contents; }
          .split--hero .reveal { opacity: 1; transform: none; animation: none; transition: none; order: 3; }
          .split--hero > .split-copy > .reveal:nth-child(1) { display: none; }
          .split--hero > .split-copy > .reveal:nth-child(2) { order: 1; }
          .split--hero > .reveal { order: 2; }
          .split--hero h1 { font-size: clamp(33px, 10.4vw, 44px) !important; line-height: 1.04 !important; margin-top: 0 !important; }
          .split--hero .split-media { max-width: none; margin-top: 16px !important; }
          /* Never taller than 1.1x its width: below that the still has burned-in captions. */
          .split--hero .hero-cover { height: clamp(240px, calc(100svh - 290px), calc((100vw - 56px) * 1.1)); }
          /* Pinned from below, so a short phone loses ceiling, never the face. */
          .split--hero .hero-cover img { position: absolute; left: 0; bottom: calc((100vw - 56px) * -0.675); }
          @media (max-width: 400px) { .split--hero .hc-dur { display: none; } }
          .split--hero .hc-play, .split--hero .hero-cover:hover .hc-play { width: 54px; height: 54px; top: auto; bottom: 14px; left: 14px; transform: none; padding-left: 4px;
            box-shadow: 0 0 0 6px rgba(217,79,61,.22), 0 10px 28px rgba(0,0,0,.5); }
          .split--hero .hc-foot { left: 82px; right: 14px; bottom: 14px; min-height: 54px; align-items: center; }
        }

        /* ── Hero cover ── a still of the 1080 master + a play affordance ── */
        .hero-cover { position: relative; display: block; width: 100%; padding: 0; border: none;
          background: ${T.ink}; border-radius: 19px; overflow: hidden; cursor: pointer; }
        .hero-cover img { width: 100%; height: auto; display: block; }
        .hc-scrim { position: absolute; inset: 0; background:
          linear-gradient(180deg, rgba(20,16,16,.55) 0%, rgba(20,16,16,0) 30%, rgba(20,16,16,0) 52%, rgba(20,16,16,.86) 100%); }
        .hc-tag { position: absolute; top: 14px; left: 14px; display: inline-flex; align-items: center; gap: 8px;
          padding: 8px 13px; border-radius: ${RA.pill}px; background: rgba(20,16,16,.72);
          box-shadow: inset 0 0 0 1px rgba(217,79,61,.5);
          color: ${T.dust}; font-size: ${FS.xs}px; letter-spacing: .16em; font-weight: 600; backdrop-filter: blur(6px); }
        .hc-play { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
          width: 76px; height: 76px; border-radius: ${RA.pill}px; display: grid; place-items: center;
          background: ${T.rouge}; color: ${T.paper}; padding-left: 5px;
          box-shadow: 0 0 0 10px rgba(217,79,61,.16), 0 0 0 22px rgba(217,79,61,.07), 0 16px 44px rgba(0,0,0,.5);
          transition: transform .2s ease, box-shadow .2s ease; }
        .hero-cover:hover .hc-play { transform: translate(-50%,-50%) scale(1.06);
          box-shadow: 0 0 0 12px rgba(217,79,61,.22), 0 0 0 26px rgba(217,79,61,.09), 0 16px 44px rgba(0,0,0,.5); }
        .hc-foot { position: absolute; left: 16px; right: 16px; bottom: 15px; display: flex; align-items: flex-end;
          justify-content: space-between; gap: 12px; text-align: left; }
        .hc-line { color: ${T.paper}; font-size: ${FS.sm}px; line-height: 1.35; font-weight: 500; max-width: 230px;
          text-shadow: 0 2px 14px rgba(0,0,0,.8); }
        .hc-dur { color: ${T.dust}; font-size: ${FS.xs}px; letter-spacing: .08em; padding: 5px 10px; border-radius: ${RA.pill}px;
          background: rgba(20,16,16,.7); box-shadow: inset 0 0 0 1px rgba(240,233,223,.18); flex-shrink: 0; }
        .player-box { max-width: min(400px, calc((100vh - 150px) * 0.5625)); }
        @media (min-width: 768px) { .player-box { max-width: min(480px, calc((100vh - 160px) * 0.5625)); } }

        /* ── Steps rail ──
           The rule above each step draws itself as you scroll through the
           section, so the three steps read as a sequence being traversed rather
           than three cards that happen to be numbered. */
        .rail { height: 1px; transform-origin: left center; background: linear-gradient(90deg, ${T.rouge}, rgba(217,79,61,0)); }
        @supports (animation-timeline: view()) {
          .rail { transform: scaleX(0); animation: rail-draw linear both; animation-timeline: view(); animation-range: entry 12% cover 42%; }
          @keyframes rail-draw { to { transform: scaleX(1); } }
        }
        @media (prefers-reduced-motion: reduce) { .rail { animation: none !important; transform: none !important; } }

        /* ── Floating WhatsApp ──
           Always on, bottom-right, above everything except the video player.
           Hidden below 768px because the sticky bar already carries a WhatsApp
           button there, and two of the same control stacked in the thumb zone
           is worse than one. It widens to show its label on hover; the label is
           always in the accessible name regardless. */
        .av-fab { position: fixed; right: clamp(18px, 2.4vw, 30px); bottom: clamp(18px, 2.4vw, 30px); z-index: 55;
          display: none; align-items: center; gap: 0;
          height: 58px; padding: 0 17px; border-radius: ${RA.pill}px; text-decoration: none;
          background: ${T.rouge}; color: ${T.paper};
          box-shadow: inset 0 1px 0 rgba(255,255,255,.22), 0 10px 30px rgba(217,79,61,.36), 0 2px 10px rgba(0,0,0,.34);
          transition: gap .28s cubic-bezier(.22,.61,.36,1), padding .28s cubic-bezier(.22,.61,.36,1),
                      background-color .2s ease, box-shadow .25s ease, transform .2s ease; }
        @media (min-width: 768px) { .av-fab { display: inline-flex; } }
        .av-fab svg { width: 25px; height: 25px; flex-shrink: 0; }
        .av-fab-label { max-width: 0; opacity: 0; overflow: hidden; white-space: nowrap; font-size: ${FS.sm}px; font-weight: 600;
          transition: max-width .28s cubic-bezier(.22,.61,.36,1), opacity .2s ease; }
        .av-fab:hover, .av-fab:focus-visible { background: ${T.rougeLit}; transform: translateY(-2px);
          gap: 11px; padding: 0 23px 0 19px;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.26), 0 16px 40px rgba(217,79,61,.46), 0 2px 10px rgba(0,0,0,.34); }
        .av-fab:hover .av-fab-label, .av-fab:focus-visible .av-fab-label { max-width: 170px; opacity: 1; }
        /* A pulse that runs three times and stops, so it draws the eye once
           without becoming a thing flashing on the page forever. */
        .av-fab::before { content: ''; position: absolute; inset: 0; border-radius: inherit;
          box-shadow: 0 0 0 0 rgba(217,79,61,.55); animation: fab-pulse 2.4s ease-out 3; }
        @keyframes fab-pulse { to { box-shadow: 0 0 0 18px rgba(217,79,61,0); } }
        @media (prefers-reduced-motion: reduce) {
          .av-fab, .av-fab-label { transition: none; }
          .av-fab::before { animation: none; }
        }

        /* ── Sticky bar ──
           Was position:fixed unconditionally, so a 1440px desktop got a
           full-width mobile call/WhatsApp bar pinned across the bottom. It is a
           thumb-reach affordance; it belongs on phones only. */
        .av-sticky { position: fixed; left: 0; right: 0; bottom: 0; z-index: 50; display: flex; gap: 10px;
          padding: 12px 14px calc(12px + env(safe-area-inset-bottom));
          background: rgba(20,16,16,.92); backdrop-filter: blur(12px);
          box-shadow: inset 0 1px 0 rgba(240,233,223,.12);
          transition: transform .25s ease, opacity .25s ease; }
        .av-sticky--away { transform: translateY(110%); opacity: 0; pointer-events: none; }
        @media (prefers-reduced-motion: reduce) { .av-sticky { transition: none; } }
        @media (min-width: 768px) { .av-sticky { display: none; } }
        .av-tailpad { height: 108px; }
        @media (min-width: 768px) { .av-tailpad { height: 0; } }
        /* The sticky bar waits until the hero's own booking button has scrolled
           away: on a phone's first screen the two used to sit on top of each
           other, the same button twice (2026-11-22 mobile pass). */
        .av-sticky--pre { transform: translateY(110%); opacity: 0; pointer-events: none; }

        /* ── Floating booking button (desktop) ──
           Replaces the floating WhatsApp button on /ai-video, where the form is
           the only path. Same shape and colour, label always visible, appears
           once the hero button is gone and steps aside when the form is on
           screen. Phones use the sticky bar instead. */
        .av-fab--book { gap: 10px; padding: 0 24px 0 22px; transition: opacity .25s ease, transform .25s ease, background-color .2s ease, box-shadow .25s ease; }
        .av-fab--book .av-fab-label { max-width: 240px; opacity: 1; font-size: ${FS.sm}px; }
        .av-fab--book:hover, .av-fab--book:focus-visible { padding: 0 24px 0 22px; }
        .av-fab--away { opacity: 0; transform: translateY(16px); pointer-events: none; }
        .av-fab--book::before { animation: none; }

        /* ── Design pass 2026-12-09 ──
           The page read as one long brown block. Sections now sit on bands of
           different value (ink, warm dark, cream, deep rouge) so the scroll has a
           rhythm. All CSS, no images, no new fonts. */
        .band { padding-top: ${PAD.normal}; padding-bottom: ${PAD.normal}; }
        .band--ink { background: ${T.ink}; }
        .band--rouge { background: radial-gradient(90% 55% at 50% 0%, rgba(217,79,61,.30) 0%, rgba(217,79,61,0) 70%), linear-gradient(180deg, #2B130D 0%, ${T.warmDark} 100%); }
        .band--paper { background: ${T.paper}; color: ${T.ink}; }

        /* One accent word per heading, the same move as the hero's "once". */
        .hl { font-style: italic; color: ${T.rouge}; }

        /* Problem cards: a rubber-stamp mark instead of a small icon. */
        .stamp { display: inline-block; font-family: ${SERIF}; font-size: clamp(30px, 3.4vw, 40px); line-height: 1;
          color: ${T.rougeLit}; padding: 10px 16px 8px; border-radius: 10px;
          box-shadow: inset 0 0 0 2px rgba(226,101,79,.75); transform: rotate(-4deg); transform-origin: left center;
          letter-spacing: .02em; text-transform: uppercase; }
        .av-card:hover .stamp { transform: rotate(-2deg) scale(1.03); }
        .stamp { transition: transform .28s ease; }

        /* How it works: a timeline. Horizontal with dots on desktop, vertical
           line on phones. */
        .tl { list-style: none; margin: 0; padding: 0; display: grid; gap: 34px; position: relative; }
        .tl::before { content: ''; position: absolute; left: 21px; top: 22px; bottom: 22px; width: 2px;
          background: linear-gradient(180deg, ${T.rouge}, rgba(217,79,61,.15)); }
        .tl-item { position: relative; padding-left: 66px; }
        .tl-dot { position: absolute; left: 0; top: 0; width: 44px; height: 44px; border-radius: ${RA.pill}px;
          display: grid; place-items: center; background: ${T.rouge}; color: ${T.paper};
          font-family: ${SERIF}; font-size: 18px; box-shadow: 0 0 0 6px ${T.paper}, 0 10px 24px rgba(217,79,61,.30); }
        .tl-chip { display: inline-block; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; font-weight: 700;
          color: ${T.rouge}; background: rgba(217,79,61,.10); border-radius: ${RA.pill}px; padding: 6px 12px; margin-bottom: 12px; }
        @media (min-width: 860px) {
          .tl { grid-template-columns: repeat(3, 1fr); gap: 40px; }
          .tl::before { left: 22px; right: 22px; top: 21px; bottom: auto; width: auto; height: 2px;
            background: linear-gradient(90deg, ${T.rouge}, rgba(217,79,61,.15)); }
          .tl-item { padding-left: 0; padding-top: 68px; }
        }

        /* Hero proof line: two real client faces and who they are. */
        .faces { display: inline-flex; }
        .face { width: 38px; height: 38px; border-radius: ${RA.pill}px; overflow: hidden; flex-shrink: 0;
          box-shadow: 0 0 0 2px ${T.warmDark}; background: ${T.ink}; position: relative; }
        .face + .face { margin-left: -7px; }
        /* The posters are 9:16 with the face off-centre, so each image is drawn
           ~2x and offset onto its face (left/top set per face). */
        .face img { position: absolute; width: 76px; height: 135px; max-width: none; display: block; }

        .num { font-variant-numeric: lining-nums tabular-nums; }

        /* Phones (2026-12-09 mobile pass): headlines break into even lines
           ("Same face. / Same voice." rather than "Same face. Same / voice."),
           and the small footer links get a full-size tap area. */
        main h1, main h2 { text-wrap: balance; }
        .tap { display: inline-block; padding: 12px 6px; margin: -12px -6px; }

        /* ── Pricing ──
           Four plans stacked was four phone screens of scrolling before the
           form. On phones it is a swipe row: one card and a peek of the next.
           Desktop keeps the grid. */
        .tiers { display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); align-items: stretch; }
        .tiers > * { display: flex; }
        .tiers > * > * { flex: 1; }
        .tiers-hint { display: none; }
        @media (max-width: 767px) {
          .tiers { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 14px;
            margin: 0 -20px; padding: 4px 20px 18px; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
          .tiers::-webkit-scrollbar { display: none; }
          .tiers > * { flex: 0 0 84%; scroll-snap-align: center; }
          .tiers-hint { display: block; }
        }
      `;

/**
 * One tile, shared by every position in the rail.
 *
 * Defined at module scope on purpose. It previously lived inside
 * AiVideoLanding, which gave it a fresh component identity on every parent
 * render — so React tore down and rebuilt every tile's DOM node whenever any
 * state changed. Pressing the mouse fired setDragging, which re-rendered the
 * parent, which replaced the node mid-click: mousedown landed on one element
 * and mouseup on its replacement, and a click event only fires when both hit
 * the same element. The result was that tiles could never be opened with a
 * mouse, while touch was fine because the drag handlers ignore touch entirely.
 */
const Tile = memo(function Tile({
  item, k, active, canHover, onOpen, onHover, onLeave,
}: {
  item: Clip;
  k: string;
  active: boolean;
  canHover: boolean;
  onOpen: (item: Clip) => void;
  onHover: (k: string) => void;
  onLeave: (k: string) => void;
}) {
  return (
    <button
      onClick={() => onOpen(item)}
      onMouseEnter={() => { if (canHover) onHover(k); }}
      onMouseLeave={() => onLeave(k)}
      onFocus={() => { if (canHover) onHover(k); }}
      onBlur={() => onLeave(k)}
      aria-label={`Play: ${item.c} — ${item.t}`}
      className={item.wide ? 'mq-tile mq-tile--wide' : 'mq-tile'}
      data-preview={active ? 'true' : 'false'}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.p} alt="" width={360} height={640} loading="lazy" decoding="async" />
      {/* Muted, looping, preload="none": nothing is fetched until a pointer
          actually lands on the tile, and only one tile is ever mounted at a
          time, so the wall costs no bandwidth until someone is interested.
          Muted is not a choice — browsers refuse to autoplay audio without a
          gesture, so a hover preview can only ever be silent. Sound arrives
          when the tile is opened, which is a real click. */}
      {active && (
        <video src={item.v} muted loop autoPlay playsInline preload="none" aria-hidden tabIndex={-1} />
      )}
      <span className="mq-play" aria-hidden>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
      </span>
      <span className="mq-meta">
        <span style={{ color: T.turmeric, fontSize: 12, letterSpacing: '.14em', textTransform: 'uppercase', display: 'block' }}>{item.c}</span>
        <span style={{ color: T.paper, fontSize: FS.sm - 1, lineHeight: 1.3, display: 'block', marginTop: 2 }}>{item.t}</span>
      </span>
    </button>
  );
});

/* ── Page ─────────────────────────────────────────────────────────────────── */

/* `samples` renders the /samples page: the same page with no prices, sent to
   leads who already hold a private quote (UAE and partners). It drops the
   pricing section, the one FAQ that quotes a price, and the India-only lead form
   (₹ budget, Indian mobile check), and fires no Meta/GA4 events so these
   visitors never feed the India ad campaign's data. */
export default function AiVideoLanding({ samples = false }: { samples?: boolean } = {}) {
  const faqs = samples ? FAQS.filter((f) => !/₹|setup fee/i.test(f.a)) : FAQS;
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [playing, setPlaying] = useState<Clip | null>(null);
  const [heroOn, setHeroOn] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [canHover, setCanHover] = useState(false);
  const rail = useRail();

  /* Stable identities, so the memoised tiles are not invalidated on every
     parent render. openTile still honours the drag guard: a drag that happens
     to finish over a tile must not also open that tile. */
  const openTile = useCallback((item: Clip) => {
    if (!rail.movedRef.current) setPlaying(item);
  }, [rail.movedRef]);
  const hoverTile = useCallback((k: string) => setPreview(k), []);
  const leaveTile = useCallback((k: string) => setPreview((p) => (p === k ? null : p)), []);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [work, setWork] = useState('');
  const [blocker, setBlocker] = useState('');
  const [budget, setBudget] = useState('');
  const [callTime, setCallTime] = useState('');
  const [wantErr, setWantErr] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  /* Which price card sent them to the form, and which ad sent them to the page.
     Both ride along in the lead email so a booked call can be traced back. */
  const [plan, setPlan] = useState('');
  /* What the visitor came for (2026-12-09). Both ads end on "Try 1 reel ·
     ₹3,999" and "Book a free 30-min call", so the page offers both. A trial
     request skips the budget question: the ₹3,999 price already filters. */
  const [want, setWant] = useState<'' | 'trial' | 'monthly' | 'unsure'>('');
  const [utm, setUtm] = useState<Record<string, string>>({});
  const heroKeys = samples ? (['base'] as const) : (['base', 'k1', 'k2'] as const);
  /* The sticky bar steps aside once the form is on screen: it would otherwise
     sit on top of the fields and the submit button, worst with the keyboard up. */
  const [formInView, setFormInView] = useState(false);
  /* Starts true so the sticky bar and the desktop booking button stay hidden on
     the first screen, where the hero's own button is already visible. */
  const [heroCtaInView, setHeroCtaInView] = useState(true);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const keep: Record<string, string> = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'].forEach((k) => { const v = q.get(k); if (v) keep[k] = v; });
    /* Remember the ad tags on this phone for 30 days (2026-11-22), so a visitor
       who taps the ad, leaves, and comes back later by typing the address still
       reports which ad (K1/K2) brought them. Fresh tags in the URL always win.
       Storage can be blocked (private mode); then this is simply skipped. */
    const UTM_KEY = 'umevio_ai_video_utm';
    try {
      if (Object.keys(keep).length) {
        localStorage.setItem(UTM_KEY, JSON.stringify({ at: Date.now(), tags: keep }));
      } else {
        const saved = JSON.parse(localStorage.getItem(UTM_KEY) || 'null');
        if (saved && Date.now() - saved.at < 30 * 86400 * 1000 && saved.tags) {
          Object.assign(keep, saved.tags, { utm_returning: 'yes' });
        }
      }
    } catch { /* storage unavailable: use this visit's tags only */ }
    setUtm(keep);
    /* fbc = Meta's click ID, which ties a lead to the exact ad click. The pixel
       writes the _fbc cookie itself, but it loads lazily and some browsers block
       it, so CAPI events often went without one (Events Manager flagged low fbc
       coverage, 2026-09-28). Build it from ?fbclid= in Meta's documented format,
       fb.1.<ms>.<fbclid>, only when the pixel has not already. */
    const fbclid = q.get('fbclid');
    if (fbclid && !/(?:^|; )_fbc=/.test(document.cookie)) {
      document.cookie = `_fbc=fb.1.${Date.now()}.${fbclid}; max-age=${90 * 86400}; path=/; SameSite=Lax; Secure`;
    }
    const form = document.getElementById('start');
    if (!form || !('IntersectionObserver' in window)) { setHeroCtaInView(false); return; }
    const io = new IntersectionObserver(([e]) => setFormInView(e.isIntersecting), { threshold: 0.05 });
    io.observe(form);
    const heroCta = document.getElementById('hero-cta');
    let io2: IntersectionObserver | undefined;
    if (heroCta) {
      io2 = new IntersectionObserver(([e]) => setHeroCtaInView(e.isIntersecting), { threshold: 0 });
      io2.observe(heroCta);
    } else {
      setHeroCtaInView(false);
    }
    return () => { io.disconnect(); io2?.disconnect(); };
  }, []);

  const wa = `https://wa.me/${client.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(samples ? "Hi Sreevin — I've watched the sample videos and I'd like to talk." : "Hi Sreevin — I saw the AI video page and I'd like to know more.")}`;

  /* After the form is sent the message carries their name, so the chat that
     lands on the founder's phone can be matched to the lead (2026-12-30). */
  const waSent = `https://wa.me/${client.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hi ${client.founder.name}, I'm ${name.trim()}. I just sent the form on your AI video page.${callTime ? ` ${callTime} is a good time to call me.` : ''}`)}`;

  /* The pixel and the server send the same event under one event_id, so Meta
     counts it once but still gets it when an ad blocker or iOS eats the pixel.
     Phone and name go to our own /api/capi and are hashed there; only the hash
     reaches Meta. Fire-and-forget: tracking must never block a lead or a tap. */
  function track(event: 'Lead' | 'Contact', match: { phone?: string; name?: string }, gtm: Record<string, string>) {
    if (typeof window === 'undefined' || samples) return;
    if ((window as unknown as { __umevioInternal?: boolean }).__umevioInternal) return;
    const w = window as unknown as { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void; dataLayer?: unknown[] };
    const eventId = crypto.randomUUID();
    /* GA4 runs on plain gtag.js with no GTM container, and gtag ignores
       dataLayer objects like { event: 'generate_lead' } (only GTM reads those),
       so leads never reached GA4. Send them as real gtag events. No personal
       data goes to GA4. */
    w.gtag?.('event', event === 'Lead' ? 'generate_lead' : 'contact',
      event === 'Lead' ? { form: 'ai-video', plan: plan || 'not chosen' } : { method: gtm.channel });
    const cookie = (k: string) => document.cookie.match(new RegExp(`(?:^|; )${k}=([^;]*)`))?.[1];
    w.fbq?.('track', event, {}, { eventID: eventId });
    fetch('/api/capi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        event_name: event, event_id: eventId, page_url: window.location.href,
        ...match, fbp: cookie('_fbp'), fbc: cookie('_fbc'),
      }),
    }).catch(() => {});
    w.dataLayer?.push({ ...gtm, event_id: eventId });
  }
  /* Steps between "page opened" and "form sent" (2026-12-26), so a drop-off can
     be located. Browser only, to GA4 and to Meta as custom events; the ads still
     optimise for Lead. Each step counts once per page load. Never put anything
     the visitor typed in here. */
  const stepsSent = useRef(new Set<string>());
  function step(ga: string, meta: string, detail: Record<string, string> = {}) {
    if (typeof window === 'undefined' || samples) return;
    const w = window as unknown as { __umevioInternal?: boolean; fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };
    const key = ga + JSON.stringify(detail);
    if (w.__umevioInternal || stepsSent.current.has(key)) return;
    stepsSent.current.add(key);
    w.gtag?.('event', ga, detail);
    w.fbq?.('trackCustom', meta, detail);
  }
  useEffect(() => { if (heroOn) step('demo_play', 'DemoPlay', { video: 'hero' }); }, [heroOn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (playing) step('demo_play', 'DemoPlay', { video: playing.s }); }, [playing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (samples) return;
    /* One listener for every button that leads to the form. */
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href="#start"]');
      if (!a) return;
      const place = a.closest('.tiers') ? 'price_card'
        : a.classList.contains('av-mark') ? 'logo'
        : a.closest('.split-copy') ? 'hero'
        : a.closest('section') ? 'mid_page' : 'sticky';
      step('cta_click', 'CtaClick', { button: /try|trial/i.test(a.textContent || '') ? 'trial' : 'call', place });
    };
    document.addEventListener('click', onClick);
    const tiers = document.querySelector('.tiers');
    let io: IntersectionObserver | undefined;
    /* A full second on screen: the Book buttons scroll straight past the prices. */
    let seen: ReturnType<typeof setTimeout> | undefined;
    if (tiers && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(([e]) => { clearTimeout(seen); if (e.isIntersecting) seen = setTimeout(() => { step('price_view', 'PriceView'); io?.disconnect(); }, 1000); }, { threshold: 0.3 });
      io.observe(tiers);
    }
    return () => { document.removeEventListener('click', onClick); clearTimeout(seen); io?.disconnect(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const formError = (field: string) => step('form_error', 'FormError', { field });

  /* WhatsApp and Call are enquiries too; without these the ads would look
     like they produced nothing whenever someone chose to message instead. */
  const onWa = () => track('Contact', {}, { event: 'contact', channel: 'whatsapp' });
  const onCall = () => track('Contact', {}, { event: 'contact', channel: 'call' });

  /* Hover-to-preview is a pointer affordance. On touch it would fire on tap and
     fight the tap-to-open-player behaviour, so it is gated on a real hover
     device and on the visitor not having asked for reduced motion. */
  useEffect(() => {
    const ok = window.matchMedia('(hover: hover) and (pointer: fine)').matches
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCanHover(ok);
  }, []);

  /* Esc closes the player, and the page behind it must not scroll while it's open. */
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPlaying(null); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [playing]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setWantErr(false);
    if (!name.trim()) {
      setErr('Please add your name.'); formError('name');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) {
      setErr('That does not look like a valid 10-digit Indian mobile number.'); formError('phone');
      return;
    }
    if (!work.trim()) {
      setErr('Tell me what you do, so I can come to the call prepared.'); formError('work');
      return;
    }
    if (!want) {
      /* The question sits at the top of the form, a screen above the button, so
         the message shows there and the visitor is taken to it. */
      setWantErr(true); formError('want');
      {
        const first = document.querySelector<HTMLInputElement>('input[name="want"]');
        first?.focus({ preventScroll: true });
        first?.closest('fieldset')?.scrollIntoView({ block: 'center' });
      }
      return;
    }
    /* Only a monthly plan needs a budget answer (2026-12-30). "Not sure yet"
       visitors may skip it: two people got stuck on this question. */
    if (want === 'monthly' && !budget) {
      setErr('Please choose what fits your budget, so we can tell quickly if this works.'); formError('budget');
      return;
    }
    setSending(true);
    try {
      if (!client.formEndpoint) throw new Error('no endpoint configured');
      /* Formspree accepts JSON and answers with CORS, so unlike a no-cors post we
         can actually tell whether it worked. If it did not, the visitor is told
         and pointed at WhatsApp rather than shown a success screen for a lead
         that never arrived. */
      const res = await fetch(client.formEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          /* call_time is never blank and never follows blocker: the lead tracker
             reads this email line by line, and a blank answer would swallow it. */
          name, phone, call_time: callTime || 'not chosen', work, blocker,
          budget: want === 'trial' ? 'trial (not asked)' : budget || 'not chosen',
          want: want === 'trial' ? 'Try 1 reel (₹3,999)' : want === 'monthly' ? 'Monthly plan' : 'Not sure yet',
          plan: plan || 'not chosen',
          ...utm,
          source: '/ai-video',
          _subject: `AI video enquiry — ${name || 'no name'}`,
        }),
      });
      if (!res.ok) throw new Error(`formspree ${res.status}`);
      track('Lead', { phone, name }, { event: 'generate_lead', form: 'ai-video' });
      setSent(true);
    } catch {
      setErr('That did not send. WhatsApp me instead, that always works.'); formError('send_failed');
    } finally {
      setSending(false);
    }
  }

  /* Raw vs finished: after the wall on /ai-video, right after our ads on /samples. */
  const proofSection = (
      <section style={{ padding: `0 20px ${PAD.normal}` }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div className="split av-grain" style={{ background: `linear-gradient(150deg, rgba(217,79,61,.14), rgba(28,18,8,0) 55%), ${T.ink}`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.07), 0 30px 70px rgba(0,0,0,.28)`, borderRadius: RA.lg, padding: 'clamp(28px, 5vw, 56px)' }}>
            <div className="split-copy">
            <Reveal>
              <Eyebrow tone="proof">Don&rsquo;t take my word for it</Eyebrow>
              <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(30px, 5vw, 48px)', lineHeight: 1.12, color: T.paper, margin: `0 0 ${SP.md}px`, maxWidth: 620 }}>
                &ldquo;But AI videos look fake.&rdquo;
              </h2>
              <p style={{ fontSize: FS.base, lineHeight: 1.65, color: T.muted, maxWidth: 560, margin: 0 }}>
                Mostly true, of raw output. So here is the raw render on the left and what I deliver on the right. Same recording, same script, nothing re-shot. Turn the sound on, because half the difference is audio.
              </p>
            </Reveal>
            </div>
            <Reveal delay={80}>
              <video
                className="split-media"
                src={`${V}/d2-beforeafter.mp4`}
                poster="/images/ai-video/d2-poster.webp"
                controls playsInline preload="none"
                aria-label="Split screen comparing the raw AI render with the finished, edited video"
                style={{ display: 'block', borderRadius: 20, background: T.ink, boxShadow: `inset 0 0 0 1px rgba(240,233,223,.12)` }}
              />
            </Reveal>
          </div>
        </div>
      </section>
  );

  return (
    <main style={{ background: T.warmDark, color: T.dust, minHeight: '100vh', overflowX: 'hidden' }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {!samples && <script dangerouslySetInnerHTML={{ __html: HERO_PICK }} />}

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="av-grain" style={{ position: 'relative', padding: `clamp(74px, 9vw, 104px) 20px ${PAD.tight}` }}>
        <div aria-hidden style={{ position: 'absolute', inset: 0, background: `radial-gradient(72% 46% at 50% 0%, rgba(217,79,61,.20) 0%, rgba(28,18,8,0) 68%)`, pointerEvents: 'none' }} />

        <a href="#start" className="av-mark" aria-label="Umevio — go to the enquiry form">
          ume<span style={{ color: T.rouge }}>vio</span>
        </a>

        <div className={samples ? 'split' : 'split split--hero'} style={{ position: 'relative', maxWidth: 1120, margin: '0 auto' }}>

          <div className="split-copy">
          <Reveal>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 9, boxShadow: `inset 0 0 0 1px rgba(217,79,61,.35)`, background: 'rgba(217,79,61,.09)', color: T.rougeLit, borderRadius: RA.pill, padding: '8px 16px', fontSize: FS.xs, letterSpacing: '.16em', textTransform: 'uppercase', fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: RA.pill, background: T.rouge, display: 'inline-block' }} />
              AI Video Content Engine
            </div>
          </Reveal>

          <Reveal delay={60}>
            {/* Was "Record once. Post every day." — a promise the 4-reels-a-month
                plan does not keep. Now matches the ads' "your own AI avatar". */}
            <h1 style={{ fontFamily: SERIF, fontSize: 'clamp(46px, 9.4vw, 88px)', lineHeight: 1.0, letterSpacing: '-0.025em', margin: `${SP.lg}px 0 0`, color: T.paper, maxWidth: 900 }}>
              {heroKeys.map((k) => <span key={k} className={`hv hv-${k}`}>{HEROES[k].h1a}<br />{HEROES[k].h1b}<span style={{ color: T.rouge }}>{HEROES[k].hot}</span>.</span>)}
            </h1>
          </Reveal>

          {/* The editorial lede. Italic serif at reading size is the single
              cheapest upgrade in perceived quality available on this page —
              before this, every word of body copy was Outfit. */}
          <Reveal delay={120}>
            <p style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 'clamp(19px, 2.4vw, 25px)', lineHeight: 1.5, color: T.dust, margin: `${SP.lg}px 0 0`, maxWidth: 580 }}>
              {heroKeys.map((k) => <span key={k} className={`hv hv-${k}`}>{HEROES[k].lede}</span>)}
            </p>
          </Reveal>

          <Reveal delay={160}>
            <p style={{ fontSize: FS.base, lineHeight: 1.66, color: T.muted, margin: `${SP.md}px 0 0`, maxWidth: 560 }}>
              You sit down once for fifteen minutes. After that I write the scripts and make the videos for the rest of the month, you okay every one before it goes out, and they all say they&rsquo;re AI.
            </p>
          </Reveal>

          <Reveal delay={200}>
            {/* The form is the conversion. Since 2026-11-22 it is the ONLY path on
                /ai-video (founder decision: quality over volume, so every lead
                answers the qualifying questions first). WhatsApp and Call stay
                only on /samples, which has no form; on /ai-video WhatsApp is
                offered after the form is sent, plus one footer link. */}
            <div style={{ display: 'grid', gap: 12, margin: `${SP.xl}px 0 0`, maxWidth: 420 }}>
              <a id="hero-cta" href="#start" onClick={() => { if (!samples) { setWant(''); setPlan(''); } }} className="av-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: T.rouge, color: T.paper, textDecoration: 'none', padding: '17px 30px', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.base, minHeight: 44, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 18px 46px rgba(217,79,61,.30)', cursor: 'pointer' }}>
                {client.primaryCTA} {Icon.arrow}
              </a>
              {/* The ads' end card offers the trial; before 2026-12-09 the page
                  only did so on a price card halfway down. */}
              {!samples && (
                <a href="#start" onClick={() => { setWant('trial'); setPlan('Try one'); }} className="av-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, background: 'transparent', color: T.paper, textDecoration: 'none', padding: '15px 26px', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.base, minHeight: 44, boxShadow: `inset 0 0 0 1px rgba(92,122,95,.75)`, cursor: 'pointer' }}>
                  Try 1 reel · ₹3,999
                </a>
              )}
              {samples && (
              <div style={{ display: 'flex', gap: 12 }}>
                <a href={wa} onClick={onWa} target="_blank" rel="noopener noreferrer" className="av-btn" style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9, background: 'transparent', color: T.dust, textDecoration: 'none', padding: '13px 18px', borderRadius: RA.pill, fontWeight: 500, fontSize: FS.sm, minHeight: 44, boxShadow: `inset 0 0 0 1px rgba(240,233,223,.22)`, cursor: 'pointer' }}>
                  {Icon.whatsapp} WhatsApp
                </a>
                <a href={`tel:${client.phone}`} onClick={onCall} className="av-btn" style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', color: T.dust, textDecoration: 'none', padding: '13px 18px', borderRadius: RA.pill, fontWeight: 500, fontSize: FS.sm, minHeight: 44, boxShadow: `inset 0 0 0 1px rgba(240,233,223,.22)`, cursor: 'pointer' }}>
                  Call
                </a>
              </div>
              )}
            </div>
          </Reveal>

          {/* Proof before the first scroll (2026-12-09): two real clients from
              the wall below, named with the founder's authorisation. The images
              are the rail's own posters (~15 KB each), so they cost nothing
              extra once the rail loads. */}
          <Reveal delay={240}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: SP.lg }}>
              <span className="faces" aria-hidden>
                <span className="face">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/ai-video/library/pro-tooth.webp" alt="" width={76} height={135} style={{ left: -30, top: -38 }} /></span>
                <span className="face">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/ai-video/library/mpi-secret.webp" alt="" width={76} height={135} style={{ left: -20, top: -15 }} /></span>
              </span>
              <p style={{ margin: 0, fontSize: FS.sm, lineHeight: 1.4, color: T.muted }}>
                Reels made for <span style={{ color: T.dust }}>a dental clinic</span> and <span style={{ color: T.dust }}>a wealth advisor</span>
              </p>
            </div>
          </Reveal>

          </div>

          {/* Hero video */}
          <Reveal delay={240}>
            <figure className="split-media" style={{ margin: `${SP.xl}px 0 0` }}>
              <div style={{ position: 'relative', borderRadius: 26, padding: 8, background: `linear-gradient(160deg, rgba(217,79,61,.42), rgba(240,233,223,.06) 42%, rgba(232,168,56,.22))` }}>
                {heroOn ? (
                  <video
                    src={`${V}/d1-hero.mp4`}
                    poster="/images/ai-video/d1-poster.webp"
                    controls autoPlay playsInline
                    aria-label="Sreevin, generated from a single recording, explaining how the service works"
                    style={{ width: '100%', display: 'block', borderRadius: 19, background: T.ink }}
                  />
                ) : (
                  /* Deliberately NOT autoplaying. At full quality this file is ~14 MB, and
                     making every visitor download it before they have decided they care is
                     rude on mobile data. The poster is a still of the same 1080 master — it
                     costs 40 KB and looks perfect — so the FIRST thing anyone sees is
                     maximum quality, which is the whole argument of this page. */
                  <button onClick={() => {
                    /* Phones show a cropped cover, so the reel opens in the full
                       player there instead of growing the page under the thumb. */
                    if (!samples && window.matchMedia('(max-width: 767px)').matches) setPlaying({ ...LIBRARY[0], s: 'hero' });
                    else setHeroOn(true);
                  }} className="hero-cover" aria-label="Play the demo video with sound">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/ai-video/d1-poster.webp" alt="Sreevin speaking to camera in the finished, edited video" width={1080} height={1920} />
                    <span className="hc-scrim" aria-hidden />
                    <span className="hc-tag" aria-hidden>
                      <span style={{ width: 6, height: 6, borderRadius: RA.pill, background: T.rouge, display: 'inline-block' }} />
                      100% AI · ONE RECORDING
                    </span>
                    <span className="hc-play" aria-hidden>
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                    </span>
                    <span className="hc-foot" aria-hidden>
                      <span className="hc-line">Press play. The face and the voice are both AI.</span>
                      <span className="hc-dur">0:41</span>
                    </span>
                  </button>
                )}
              </div>
              <figcaption style={{ marginTop: 14, fontSize: FS.xs, letterSpacing: '.14em', textTransform: 'uppercase', color: T.dim }}>
                This video is AI, made from one 15-minute recording
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* ── STRIP ──────────────────────────────────────────────────────────── */}
      <div style={{ boxShadow: `inset 0 1px 0 rgba(240,233,223,.09), inset 0 -1px 0 rgba(240,233,223,.09)`, background: 'rgba(20,16,16,.45)' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '20px', display: 'flex', flexWrap: 'wrap', gap: '10px 26px', justifyContent: 'center', fontSize: FS.xs, letterSpacing: '.1em', textTransform: 'uppercase', color: T.dust }}>
          {['One recording', 'Multiple looks', 'Scripts written for you', 'Fully edited', 'You approve everything'].map((s, i) => (
            <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <span aria-hidden style={{ width: 5, height: 5, borderRadius: RA.pill, background: T.rouge }} />{s}
            </span>
          ))}
        </div>
      </div>

      {samples && (
        <>
          <div className="jump-wrap">
            <nav className="jump" aria-label="Jump to a kind of video">
              {JUMPS.map((j) => <a key={j.id} href={`#${j.id}`}><span>{j.n}</span>{j.label}</a>)}
            </nav>
          </div>

          {/* ── 00 OUR ADS ── */}
          <section id="our-ads" className="seg seg--ads av-grain" style={{ scrollMarginTop: 0 }}>
            <div className="seg-in">
              <Reveal>
                <p className="seg-kicker" style={{ justifyContent: 'center' }}>Our own ads</p>
                <h2 className="seg-title" style={{ fontSize: 'clamp(34px, 5.8vw, 60px)' }}>
                  We sell this with it. <span className="hl">Live on Meta now.</span>
                </h2>
                <p style={{ fontSize: FS.base, lineHeight: 1.6, color: T.muted, margin: `${SP.md}px auto ${SP.lg}px`, maxWidth: 540 }}>
                  Both ads are my AI twin, made the same way your videos would be. Tap one to watch it with sound.
                </p>
                <span className="live"><b aria-hidden />Running on Instagram &amp; Facebook</span>
              </Reveal>
              <div className="ads-pair">
                {OUR_ADS.map((item) => {
                  const k = `ad-${item.s}`;
                  return <div key={k} className="frame"><Tile item={item} k={k} active={canHover && preview === k} canHover={canHover} onOpen={openTile} onHover={hoverTile} onLeave={leaveTile} /></div>;
                })}
              </div>
            </div>
          </section>

          <div style={{ height: PAD.normal }} aria-hidden />
          {proofSection}

          {/* ── WORK BY KIND OF BUSINESS ── */}
          <div style={{ maxWidth: 1120, margin: '0 auto', padding: `${PAD.tight} 20px ${SP.xxl}px`, textAlign: 'center' }}>
            <Reveal>
              <div className="ornament" aria-hidden>✦</div>
              <h2 id="cats-h" style={{ fontFamily: SERIF, fontSize: 'clamp(40px, 7.4vw, 80px)', lineHeight: 1.02, letterSpacing: '-0.022em', color: T.paper, margin: `0 0 ${SP.md}px` }}>
                Find videos <span className="hl">like yours</span>.
              </h2>
              <p style={{ fontSize: FS.base, lineHeight: 1.6, color: T.muted, margin: '0 auto', maxWidth: 560 }}>
                Real client work, sorted by kind of business. Every video came from one recording session with that person. Swipe a row, tap to watch.
              </p>
            </Reveal>
          </div>

          {SAMPLE_CATS.map((cat, i) => (
            <section key={cat.id} id={`cat-${cat.id}`} className={`seg seg--${cat.id} av-grain`} aria-label={cat.label}>
              <div className="seg-in">
                <Reveal>
                  <div className="seg-head">
                    <span className="seg-no" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <p className="seg-kicker">{cat.label} <i>{cat.items.length} videos</i></p>
                      <h3 className="seg-title">{cat.title}</h3>
                    </div>
                  </div>
                  <div className="seg-rule" aria-hidden />
                </Reveal>
              </div>
              <div className="cat-row" role="group" aria-label={`${cat.label} videos`} style={{ position: 'relative', zIndex: 2, marginTop: SP.xl }}>
                {cat.items.map((item) => {
                const k = `c-${item.s}`;
                return <Tile key={k} item={item} k={k} active={canHover && preview === k} canHover={canHover} onOpen={openTile} onHover={hoverTile} onLeave={leaveTile} />;
              })}
              </div>
            </section>
          ))}

          {/* ── AI VIDEO ADS: the cream "film" room ── */}
          <section id="video-ads" className="seg seg--film" aria-label="AI video ads">
            <div className="perf perf--top" aria-hidden />
            <div className="seg-in">
              <Reveal>
                <div className="seg-head">
                  <span className="seg-no" aria-hidden>{String(SAMPLE_CATS.length + 1).padStart(2, '0')}</span>
                  <div>
                    <p className="seg-kicker">AI video ads <i>{VIDEO_ADS.length} films</i></p>
                    <h3 className="seg-title">Brand films. No set, no crew, <span className="hl">no actors.</span></h3>
                  </div>
                </div>
                <p style={{ fontSize: FS.base, lineHeight: 1.6, color: T.inkMuted, margin: 0, maxWidth: 560 }}>
                  Made fully with AI: every person and place on screen is generated. Turn the sound on.
                </p>
                <div className="seg-rule" aria-hidden />
              </Reveal>
            </div>
            <div className="cat-row" role="group" aria-label="AI video ads" style={{ position: 'relative', zIndex: 2, marginTop: SP.xl }}>
              {VIDEO_ADS.map((item) => {
                const k = `va-${item.s}`;
                return <Tile key={k} item={item} k={k} active={canHover && preview === k} canHover={canHover} onOpen={openTile} onHover={hoverTile} onLeave={leaveTile} />;
              })}
            </div>
            <div className="perf perf--bot" aria-hidden />
          </section>

          <div style={{ textAlign: 'center', padding: `${PAD.normal} 20px ${PAD.normal}` }}>
            <a href="#start" className="av-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: T.rouge, color: T.paper, textDecoration: 'none', padding: '16px 28px', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.base, minHeight: 44, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 16px 40px rgba(217,79,61,.26)', cursor: 'pointer' }}>
              Want this for your business? Book a call {Icon.arrow}
            </a>
          </div>
        </>
      )}

      {/* ── PROBLEM ────────────────────────────────────────────────────────── */}
      <section className="band band--ink av-grain" style={{ paddingLeft: 20, paddingRight: 20, marginBottom: PAD.normal }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <Reveal>
            <Eyebrow tone="process">Why it never happens</Eyebrow>
            <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(32px, 5.4vw, 52px)', lineHeight: 1.1, letterSpacing: '-0.015em', color: T.paper, maxWidth: 720, margin: 0 }}>
              You already know video works. That was never the <span className="hl">problem</span>.
            </h2>
          </Reveal>

          <div style={{ display: 'grid', gap: 18, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', marginTop: SP.xl }}>
            {PROBLEMS.map((p, i) => (
              <Reveal key={i} delay={i * 70}>
                <div className="av-card" style={{ ...card(), padding: '30px 26px 28px' }}>
                  <div style={{ marginBottom: SP.lg }}><span className="stamp" aria-hidden>{p.stamp}</span></div>
                  <h3 style={{ fontSize: FS.md, fontWeight: 600, color: T.paper, margin: `0 0 ${SP.sm}px` }}>{p.title}</h3>
                  <p style={{ fontSize: FS.sm, lineHeight: 1.65, color: T.muted, margin: 0 }}>{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {/* The "Already bought an AI avatar tool?" box was removed 2026-12-09:
              it answered the September A02 ad, which never ran, and neither
              current ad (K1, K2) targets DIY tool buyers. */}
        </div>
      </section>

      {/* ── THE WALL — the strongest asset on the page, now sized like it ──── */}
      {!samples && (
      <section style={{ padding: `0 0 ${PAD.normal}` }} aria-labelledby="wall-h">
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 20px' }}>
          <Reveal>
            <Eyebrow tone="proof">The output</Eyebrow>
            {/* The one deliberately oversized statement on the page. Previously
                every h2 was clamp(30–52) and nothing was the anchor moment. */}
            <h2 id="wall-h" style={{ fontFamily: SERIF, fontSize: 'clamp(38px, 7.4vw, 76px)', lineHeight: 1.04, letterSpacing: '-0.022em', color: T.paper, margin: `0 0 ${SP.md}px`, maxWidth: 860 }}>
              This is what a <span className="hl">month</span> looks like.
            </h2>
            <p style={{ fontSize: FS.base, lineHeight: 1.6, color: T.muted, margin: `0 0 ${SP.xl}px`, maxWidth: 540 }}>
              All of this is real client work. Drag or scroll the strip, then tap any one to watch it. Every video here came out of a single recording session with that person.
            </p>
          </Reveal>
        </div>

        <div className="mq-wrap" onMouseEnter={rail.pause} onMouseLeave={rail.resume} onFocus={rail.pause} onBlur={rail.resume}>
          <div
            ref={rail.ref}
            className="mq"
            data-drag="false"
            role="group"
            aria-label="Delivered videos — scroll or drag to browse"
            onPointerDown={rail.onPointerDown}
            onPointerMove={rail.onPointerMove}
            onPointerUp={rail.endDrag}
            onPointerCancel={rail.endDrag}
            onPointerLeave={rail.endDrag}
          >
            <div className="mq-track">
              {[...WALL_MARQUEE, ...WALL_MARQUEE].map((item, i) => {
                const k = `mq-${item.s}-${i}`;
                return (
                  <Tile
                    key={k} item={item} k={k}
                    active={canHover && preview === k}
                    canHover={canHover}
                    onOpen={openTile} onHover={hoverTile} onLeave={leaveTile}
                  />
                );
              })}
            </div>
          </div>

          <button type="button" className="mq-nav mq-nav--prev" onClick={() => rail.nudge(-1)} aria-label="Scroll the videos left">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button type="button" className="mq-nav mq-nav--next" onClick={() => rail.nudge(1)} aria-label="Scroll the videos right">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>

        {/* Mid-page ask, at the moment the proof has just landed. The form is
            otherwise about seven phone screens below the hero. */}
        <div style={{ textAlign: 'center', padding: `${SP.xl}px 20px 0` }}>
          <a href="#start" className="av-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: T.rouge, color: T.paper, textDecoration: 'none', padding: '16px 28px', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.base, minHeight: 44, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 16px 40px rgba(217,79,61,.26)', cursor: 'pointer' }}>
            Want this with your face? Book a call {Icon.arrow}
          </a>
        </div>
      </section>
      )}

      {!samples && proofSection}

      {/* ── HOW ────────────────────────────────────────────────────────────── */}
      {/* Cream band since the 2026-12-09 design pass: the process is the one
          calm, light moment between the proof and the prices. */}
      <section className="band band--paper av-grain av-grain--paper" style={{ paddingLeft: 20, paddingRight: 20 }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <Reveal>
            <Eyebrow tone="process">How it works</Eyebrow>
            <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(32px, 5.4vw, 52px)', lineHeight: 1.1, letterSpacing: '-0.015em', color: T.ink, margin: `0 0 ${SP.xxl}px`, maxWidth: 640 }}>
              Fifteen minutes of your time. <span className="hl">Once.</span>
            </h2>
          </Reveal>
          <ol className="tl">
            {STEPS.map((s, i) => (
              <li key={i} className="tl-item">
                {/* Outside Reveal: its transform would otherwise become the dot's
                    containing block and pull it off the line. */}
                <span className="tl-dot" aria-hidden>{s.n}</span>
                <Reveal delay={i * 90}>
                  <span className="tl-chip">{s.chip}</span>
                  <h3 style={{ fontSize: FS.md, fontWeight: 600, color: T.ink, margin: `0 0 ${SP.sm}px` }}>{s.t}</h3>
                  <p style={{ fontSize: FS.sm, lineHeight: 1.68, color: T.inkMuted, margin: 0, maxWidth: 340 }}>{s.d}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── PRICING ────────────────────────────────────────────────────────── */}
      {!samples && (
      <section className="band band--rouge av-grain" style={{ paddingLeft: 20, paddingRight: 20, marginBottom: PAD.normal }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <Reveal>
            <Eyebrow tone="proof">What it costs</Eyebrow>
            <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(32px, 5.4vw, 52px)', lineHeight: 1.1, letterSpacing: '-0.015em', color: T.paper, margin: `0 0 ${SP.sm}px` }}>
              No setup fee. No <span className="hl" style={{ color: T.turmeric }}>lock-in</span>.
            </h2>
            <p style={{ fontSize: FS.base, color: T.muted, margin: `0 0 ${SP.xl}px`, maxWidth: 560 }}>Billed monthly in advance. Cancel any month and I hand your recording back. <span style={{ color: T.dust, fontWeight: 600 }}>I take six video clients at most.</span></p>
          </Reveal>
          <p className="tiers-hint" style={{ fontSize: FS.sm, color: T.muted, margin: `-${SP.md}px 0 ${SP.md}px` }}>Swipe to compare plans &rarr;</p>
          <div className="tiers">
            {TIERS.map((t, i) => (
              <Reveal key={i} delay={i * 80}>
                <div className="av-card" style={{
                  ...card({ lit: t.hot, radius: RA.lg }),
                  display: 'flex', flexDirection: 'column', padding: '32px 26px',
                  /* The Try-one tier is the strongest risk-reversal on the page and
                     used to sit leftmost with the least emphasis, out-designed by
                     the tier beside it. A sage edge gives it its own claim on the
                     eye without competing with the rouge of the headline tier. */
                  ...(t.risk ? { boxShadow: `inset 0 1px 0 rgba(92,122,95,.55), inset 0 0 0 1px rgba(92,122,95,.26), 0 18px 44px rgba(0,0,0,.26)` } : null),
                }}>
                  {t.hot && (
                    <span style={{ alignSelf: 'flex-start', fontSize: FS.xs - 1, letterSpacing: '.16em', textTransform: 'uppercase', color: T.ink, background: T.turmeric, borderRadius: RA.pill, padding: '6px 13px', fontWeight: 700, marginBottom: 18 }}>Most take this</span>
                  )}
                  {t.risk && (
                    <span style={{ alignSelf: 'flex-start', fontSize: FS.xs - 1, letterSpacing: '.16em', textTransform: 'uppercase', color: T.sage, boxShadow: `inset 0 0 0 1px rgba(92,122,95,.5)`, borderRadius: RA.pill, padding: '6px 13px', fontWeight: 700, marginBottom: 18 }}>Start here, risk-free</span>
                  )}
                  <p style={{ fontSize: FS.xs, letterSpacing: '.16em', textTransform: 'uppercase', color: T.muted, margin: `0 0 ${SP.sm}px` }}>{t.name}</p>
                  <p className="num" style={{ fontFamily: SERIF, fontSize: FS.xl + 8, lineHeight: 1, color: T.paper, margin: 0 }}>{t.price}</p>
                  <p style={{ fontSize: FS.sm, color: T.dim, margin: `8px 0 ${t.was ? SP.sm : SP.lg}px` }}>{t.note}</p>
                  {/* "First month ₹14,875" was a raw number in a bullet, doing no
                      work. Shown against the struck standard price it reads as
                      the concession it actually is. Both figures are true. */}
                  {t.was && (
                    <p style={{ fontSize: FS.sm, margin: `0 0 ${SP.lg}px`, display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ color: T.dim, textDecoration: 'line-through' }}>{t.price}</span>
                      <span style={{ color: T.turmeric, fontWeight: 600 }}>{t.was}</span>
                      <span style={{ color: T.muted }}>{t.wasLabel}</span>
                    </p>
                  )}
                  <ul style={{ listStyle: 'none', padding: 0, margin: `0 0 ${SP.lg}px`, display: 'grid', gap: 11, alignContent: 'start', flex: 1 }}>
                    {t.bullets.map((b, j) => (
                      <li key={j} style={{ display: 'flex', gap: 11, alignItems: 'flex-start', fontSize: FS.sm, lineHeight: 1.5, color: T.dust }}>
                        <span style={{ color: t.hot ? T.turmeric : T.sage, flexShrink: 0, marginTop: 3 }}>{Icon.check}</span>{b}
                      </li>
                    ))}
                  </ul>
                  <a href="#start" onClick={() => { setPlan(t.name); setWant(t.risk ? 'trial' : 'monthly'); }} className="av-btn" style={{
                    /* Full card width, one line (2026-12-09): "Book a call about this
                       plan" wrapped to two lines and left the pills uneven. */
                    display: 'flex', width: '100%', boxSizing: 'border-box', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 50,
                    background: t.hot ? T.rouge : 'transparent', color: t.hot ? T.paper : T.dust,
                    boxShadow: t.hot ? 'inset 0 1px 0 rgba(255,255,255,.18), 0 12px 30px rgba(217,79,61,.22)' : t.risk ? `inset 0 0 0 1px rgba(92,122,95,.7)` : `inset 0 0 0 1px rgba(240,233,223,.24)`,
                    textDecoration: 'none', padding: '14px 20px', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.sm, whiteSpace: 'nowrap', cursor: 'pointer',
                  }}>{t.risk ? 'Get my trial reel' : 'Book a call'} {Icon.arrow}</a>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ── FORM ───────────────────────────────────────────────────────────── */}
      <section id="start" style={{ padding: `0 20px ${PAD.wide}`, scrollMarginTop: 20 }}>
        <div style={{ maxWidth: 620, margin: '0 auto' }}>
          <div className="av-grain" style={{ background: `linear-gradient(170deg, rgba(217,79,61,.16), rgba(28,18,8,0) 46%), ${T.surface}`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.09), 0 34px 80px rgba(0,0,0,.34)`, borderRadius: RA.lg, padding: 'clamp(28px, 5vw, 46px)' }}>
            {samples ? (
              /* Leads on /samples already have a quote, so no form: just the two
                 ways to reach the founder directly. */
              <div style={{ textAlign: 'center' }}>
                <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(28px, 4.4vw, 40px)', lineHeight: 1.14, color: T.paper, margin: `0 0 ${SP.sm}px` }}>Want this with your face?</h2>
                <p style={{ fontSize: FS.base, lineHeight: 1.62, color: T.muted, margin: `0 0 ${SP.lg}px` }}>Message me and we&rsquo;ll set up a 30-minute call. You&rsquo;ll talk to {client.founder.name}, the person who makes the videos.</p>
                <div style={{ display: 'grid', gap: 12, maxWidth: 360, margin: '0 auto' }}>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="av-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 52, background: T.rouge, color: T.paper, textDecoration: 'none', padding: '16px 28px', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.base, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 16px 40px rgba(217,79,61,.26)', cursor: 'pointer' }}>{Icon.whatsapp} WhatsApp me</a>
                  <a href={`mailto:${client.email}`} className="av-btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 48, background: 'transparent', boxShadow: `inset 0 0 0 1px rgba(240,233,223,.24)`, color: T.dust, textDecoration: 'none', padding: '14px 24px', borderRadius: RA.pill, fontWeight: 500, cursor: 'pointer' }}>{client.email}</a>
                </div>
              </div>
            ) : sent ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ color: T.sage, marginBottom: SP.md, display: 'flex', justifyContent: 'center' }}>{Icon.check}</div>
                <h2 style={{ fontFamily: SERIF, fontSize: FS.lg + 4, color: T.paper, margin: `0 0 ${SP.sm}px` }}>Got it.</h2>
                <p style={{ fontSize: FS.base, lineHeight: 1.65, color: T.muted, margin: `0 auto ${SP.lg}px`, maxWidth: 420 }}>Want a faster reply? Send me a WhatsApp now. The message is already written, just press send.</p>
                <a href={waSent} onClick={onWa} target="_blank" rel="noopener noreferrer" className="av-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 52, maxWidth: 360, margin: '0 auto', background: T.rouge, color: T.paper, textDecoration: 'none', padding: '16px 10px', whiteSpace: 'nowrap', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.sm, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 16px 40px rgba(217,79,61,.26)', cursor: 'pointer' }}>{Icon.whatsapp} Message me on WhatsApp</a>
                <p style={{ fontSize: FS.sm, lineHeight: 1.6, color: T.muted, margin: `${SP.lg}px auto 0`, maxWidth: 420 }}>Or wait for me: I&rsquo;ll message you personally, usually within a few hours, during working hours ({client.hours}).</p>
              </div>
            ) : (
              <>
                <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(28px, 4.4vw, 40px)', lineHeight: 1.14, color: T.paper, margin: `0 0 ${SP.sm}px` }}>Tell me what you do.</h2>
                <p style={{ fontSize: FS.base, lineHeight: 1.62, color: T.muted, margin: `0 0 ${SP.lg}px` }}>
                  {want === 'trial'
                    ? <>I&rsquo;ll WhatsApp you to set up your one trial reel. If it isn&rsquo;t a fit, I&rsquo;ll say so.</>
                    : <>Thirty minutes, free, no pitch deck. If it isn&rsquo;t a fit I&rsquo;ll say so on the call.</>}
                </p>
                <p style={{ fontSize: FS.sm, lineHeight: 1.6, color: T.dust, margin: `0 0 ${SP.lg}px` }}>You&rsquo;ll talk to {client.founder.name}, the person who makes the videos. Not a salesperson.</p>
                {plan && want === 'monthly' && (
                  <p style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: FS.sm, color: T.dust, background: 'rgba(232,168,56,.10)', boxShadow: 'inset 0 0 0 1px rgba(232,168,56,.32)', borderRadius: RA.pill, padding: '7px 8px 7px 15px', margin: `0 0 ${SP.lg}px` }}>
                    About: <strong style={{ color: T.paper, fontWeight: 600 }}>{plan}</strong>
                    <button type="button" onClick={() => setPlan('')} aria-label="Clear the chosen plan" style={{ background: 'transparent', border: 'none', color: T.muted, fontSize: 18, lineHeight: 1, cursor: 'pointer', padding: '0 6px', minHeight: 28 }}>×</button>
                  </p>
                )}
                {/* 2026-11-22: "What do you do?" and budget are REQUIRED again. The
                    campaign now optimises for serious buyers who can pay, not
                    lead volume, and these two answers are the cheapest filter
                    there is (founder decision, fresh Meta workflow 1f). Only the
                    "what stopped you" question stays optional. */}
                <form data-clarity-mask="true" onSubmit={submit} onChange={() => step('form_start', 'FormStart')} style={{ display: 'grid', gap: SP.md }} noValidate>
                  <fieldset style={{ border: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
                    <legend style={{ fontSize: FS.sm, fontWeight: 600, color: T.dust, marginBottom: 8, padding: 0 }}>What do you want?</legend>
                    {wantErr && !want && <p role="alert" style={{ color: T.rougeLit, fontSize: FS.sm, margin: 0 }}>Please pick one of these three.</p>}
                    {([
                      ['trial', 'Try 1 reel · ₹3,999'],
                      ['monthly', 'A monthly plan'],
                      ['unsure', 'Not sure yet, let’s talk'],
                    ] as const).map(([v, label]) => (
                      <label key={v} className="av-choice" style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 48, padding: '12px 16px', borderRadius: RA.sm, cursor: 'pointer', background: want === v ? 'rgba(217,79,61,.12)' : 'rgba(20,16,16,.6)', boxShadow: want === v ? 'inset 0 0 0 1px rgba(217,79,61,.6)' : 'inset 0 0 0 1px rgba(240,233,223,.16)', color: T.dust, fontSize: FS.base }}>
                        <input type="radio" name="want" value={v} checked={want === v} onChange={() => setWant(v)} style={{ accentColor: T.rouge, width: 18, height: 18, margin: 0 }} />
                        {label}
                      </label>
                    ))}
                  </fieldset>
                  <Field label="Your name" htmlFor="f-name">
                    <input id="f-name" className="av-in" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya Nair" style={inputStyle} />
                  </Field>
                  <Field label="WhatsApp number" htmlFor="f-phone">
                    <input id="f-phone" className="av-in" required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" style={inputStyle} />
                  </Field>
                  <Choices legend="Best time to call?" name="call_time" optional columns={3} value={callTime} onPick={setCallTime}
                    options={[['Morning', 'Morning'], ['Afternoon', 'Afternoon'], ['Evening', 'Evening']]} />
                  <Field label="What do you do?" htmlFor="f-work">
                    <input id="f-work" className="av-in" required value={work} onChange={(e) => setWork(e.target.value)} placeholder="e.g. career coach for mid-career switchers" style={inputStyle} />
                  </Field>
                  <Field label="What's stopped you posting video so far?" htmlFor="f-blocker" optional>
                    <textarea id="f-blocker" className="av-in" rows={3} value={blocker} onChange={(e) => setBlocker(e.target.value)} placeholder="Be honest, this is the useful bit" style={{ ...inputStyle, resize: 'vertical' }} />
                  </Field>
                  {want !== 'trial' && (
                    /* Real plan prices since 2026-12-26: "Under ₹12,000" hid everything
                       from ₹500 up. Each value keeps its lt12 / 12-25 / 25plus code
                       first because the lead tracker reads that. Tap buttons since
                       2026-12-30: the dropdown stopped two visitors. */
                    <Choices legend="What fits your budget?" name="budget" optional={want === 'unsure'} value={budget} onPick={setBudget}
                      options={[
                        ['12-25 (4 reels, ₹12,999)', '4 reels · ₹12,999 a month'],
                        ['12-25 (8 reels, ₹22,999)', '8 reels · ₹22,999 a month'],
                        ['25plus (12 reels, ₹29,999)', '12 reels · ₹29,999 a month'],
                        ['lt12 (less than ₹12,999)', 'Less than ₹12,999 a month'],
                      ]} />
                  )}

                  {err && <p role="alert" style={{ color: T.rougeLit, fontSize: FS.sm, margin: 0 }}>{err}</p>}

                  <button type="submit" disabled={sending} className="av-btn" style={{ minHeight: 52, background: sending ? T.dim : T.rouge, color: T.paper, border: 'none', borderRadius: RA.pill, padding: '16px 28px', fontSize: FS.base, fontWeight: 600, fontFamily: 'inherit', cursor: sending ? 'wait' : 'pointer', marginTop: 4, boxShadow: sending ? 'none' : 'inset 0 1px 0 rgba(255,255,255,.18), 0 16px 40px rgba(217,79,61,.26)' }}>
                    {sending ? 'Sending…' : want === 'trial' ? 'Request my trial reel' : client.primaryCTA}
                  </button>
                  <p style={{ fontSize: FS.sm, lineHeight: 1.55, color: T.muted, margin: 0, textAlign: 'center' }}>I reply on WhatsApp within a few hours, {client.hours}.</p>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      {/* ── MANIFESTO — the cream inversion ────────────────────────────────────
          The page ran #1C1208 → #141010 → #2A1F12 top to bottom: three values
          inside one dark, never touching the cream half of the brand. Editorial
          design punctuates with value, and this is the section that earns it —
          the moral centre, set on paper so it reads as a printed statement
          rather than another card in a stack of five. Full-bleed on purpose: the
          inversion only works if the ground genuinely changes. */}
      <section className="av-grain av-grain--paper" style={{ background: T.paper, color: T.ink, padding: `${PAD.wide} 20px`, marginBottom: PAD.normal }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <Reveal>
            <Eyebrow tone="ethics" onPaper>The part most people leave out</Eyebrow>
            <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(32px, 5.6vw, 60px)', lineHeight: 1.08, letterSpacing: '-0.02em', color: T.ink, margin: `0 0 ${SP.xl}px`, maxWidth: 720 }}>
              Here is what I will <span className="hl">not</span> do.
            </h2>
            <div style={{ display: 'grid', gap: SP.lg, maxWidth: 760 }}>
              {MANIFESTO.map((p, i) => (
                <p key={i} style={{
                  /* One pull-quote, set in italic serif at reading size. The
                     third line is the load-bearing claim of the whole page. */
                  fontFamily: i === 2 ? SERIF : undefined,
                  fontStyle: i === 2 ? 'italic' : undefined,
                  fontSize: i === 2 ? 'clamp(20px, 2.6vw, 26px)' : FS.base,
                  lineHeight: i === 2 ? 1.5 : 1.72,
                  color: i === 2 ? T.ink : T.inkMuted,
                  margin: 0,
                  paddingLeft: SP.lg,
                  borderLeft: `2px solid ${i === 2 ? T.rouge : 'rgba(20,16,16,.14)'}`,
                }}>{p}</p>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────────────── */}
      <section style={{ padding: `0 20px ${PAD.normal}` }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <Reveal>
            <h2 style={{ fontFamily: SERIF, fontSize: 'clamp(32px, 5.4vw, 48px)', lineHeight: 1.1, color: T.paper, margin: `0 0 ${SP.xl}px` }}>Questions people <span className="hl">actually</span> ask</h2>
          </Reveal>
          <div style={{ display: 'grid', gap: 12 }}>
            {faqs.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={i} style={{
                  background: open ? T.surface : 'rgba(42,31,18,.5)',
                  boxShadow: open
                    ? `inset 0 0 0 1px rgba(217,79,61,.36), 0 16px 40px rgba(0,0,0,.24)`
                    : `inset 0 1px 0 rgba(255,255,255,.06)`,
                  borderRadius: RA.sm + 4, overflow: 'hidden', transition: 'box-shadow .2s ease, background-color .2s ease',
                }}>
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    style={{ width: '100%', minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, textAlign: 'left', background: 'transparent', border: 'none', color: T.paper, padding: '20px 22px', fontSize: FS.base, fontWeight: 500, fontFamily: 'inherit', cursor: 'pointer' }}
                  >
                    {f.q}
                    <span aria-hidden style={{ color: T.rouge, flexShrink: 0, transform: open ? 'rotate(45deg)' : 'none', transition: 'transform .2s ease', fontSize: 24, lineHeight: 1 }}>+</span>
                  </button>
                  {open && (
                    <p style={{ margin: 0, padding: '0 22px 22px', fontSize: FS.sm, lineHeight: 1.7, color: T.muted }}>{f.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer style={{ boxShadow: `inset 0 1px 0 rgba(240,233,223,.09)`, padding: '34px 20px 40px', textAlign: 'center' }}>
        <p style={{ fontFamily: SERIF, fontSize: FS.lg - 4, color: T.paper, margin: `0 0 ${SP.xs}px` }}>
          ume<span style={{ color: T.rouge }}>vio</span>
        </p>
        <p style={{ fontSize: FS.sm, color: T.dim, margin: '0 0 6px' }}>{client.founder.name} · {client.address}</p>
        <p style={{ fontSize: FS.sm, color: T.dim, margin: 0 }}>{client.instagram} · {client.website}</p>
        {!samples && (
          <p style={{ fontSize: FS.sm, color: T.dim, margin: `${SP.sm}px 0 0` }}>
            Questions before booking?{' '}
            <a href={wa} onClick={onWa} target="_blank" rel="noopener noreferrer" className="tap" style={{ color: T.muted, textDecoration: 'underline', textUnderlineOffset: 3 }}>WhatsApp me</a>
          </p>
        )}
        <p style={{ fontSize: FS.sm, margin: `${SP.sm}px 0 0` }}>
          <a href="/ai-video/privacy" className="tap" style={{ color: T.muted, textDecoration: 'underline', textUnderlineOffset: 3 }}>Privacy policy</a>
        </p>
      </footer>

      {/* Clears the fixed mobile bar. This used to be baked into the footer's
          108px bottom padding, which left a dead band on desktop where the bar
          is not shown at all. */}
      <div className="av-tailpad" aria-hidden />

      {/* ── PLAYER ─────────────────────────────────────────────────────────── */}
      {playing && (
        <div
          role="dialog" aria-modal="true" aria-label={`${playing.c} — ${playing.t}`}
          onClick={() => setPlaying(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,7,4,.92)', backdropFilter: 'blur(10px)', display: 'grid', placeItems: 'center', padding: 20 }}
        >
          <div onClick={(e) => e.stopPropagation()} className={playing.wide ? 'player-box player-box--wide' : 'player-box'} style={{ width: '100%' }}>
            <video
              src={playing.v} controls autoPlay playsInline
              style={{ width: '100%', display: 'block', borderRadius: RA.sm + 4, background: T.ink, boxShadow: `inset 0 0 0 1px rgba(240,233,223,.14)` }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, marginTop: 14 }}>
              <p style={{ margin: 0, fontSize: FS.sm, color: T.muted }}>
                <span style={{ color: T.turmeric }}>{playing.c}</span> · {playing.t}
              </p>
              <button onClick={() => setPlaying(null)} className="av-btn" style={{ minHeight: 44, minWidth: 44, padding: '10px 18px', borderRadius: RA.pill, background: 'transparent', boxShadow: `inset 0 0 0 1px rgba(240,233,223,.24)`, border: 'none', color: T.dust, fontSize: FS.sm, fontFamily: 'inherit', cursor: 'pointer' }}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ── FLOATING WHATSAPP (desktop, /samples only since 2026-11-22) ──────── */}
      {samples && (
      <a
        href={wa}
        onClick={onWa}
        target="_blank"
        rel="noopener noreferrer"
        className="av-fab"
        aria-label={`${client.secondaryCTA} — opens WhatsApp in a new tab`}
      >
        {Icon.whatsapp}
        <span className="av-fab-label">{client.secondaryCTA}</span>
      </a>
      )}

      {/* ── FLOATING BOOKING BUTTON (desktop, /ai-video) ───────────────────── */}
      {!samples && (
        <a
          href="#start"
          className={`av-fab av-fab--book${heroCtaInView || formInView ? ' av-fab--away' : ''}`}
          aria-hidden={heroCtaInView || formInView || undefined}
          tabIndex={heroCtaInView || formInView ? -1 : undefined}
        >
          <span className="av-fab-label">{client.primaryCTA}</span>
          {Icon.arrow}
        </a>
      )}

      {/* ── STICKY BAR (mobile only) ───────────────────────────────────────── */}
      {/* The bar used to be Call + a big WhatsApp, which steered people away
          from the form, the one thing the ads optimise for. Now the booking
          button is the big one and WhatsApp is an icon. Call lives in the hero. */}
      <div className={`av-sticky${formInView ? ' av-sticky--away' : ''}${heroCtaInView && !formInView ? ' av-sticky--pre' : ''}`} aria-hidden={formInView || heroCtaInView || undefined}>
        {samples && (
        <a href={wa} onClick={onWa} target="_blank" rel="noopener noreferrer" aria-label={`${client.secondaryCTA} — opens WhatsApp`} tabIndex={formInView ? -1 : undefined} className="av-btn" style={{ flex: '0 0 52px', minHeight: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', boxShadow: `inset 0 0 0 1px rgba(240,233,223,.24)`, color: T.dust, textDecoration: 'none', borderRadius: RA.pill, cursor: 'pointer' }}>{Icon.whatsapp}</a>
        )}
        {/* Both ad offers in the thumb zone (2026-12-09): the trial next to the
            call, each pre-selecting its answer in the form. */}
        {!samples && (
          <a href="#start" onClick={() => { setWant('trial'); setPlan('Try one'); }} tabIndex={formInView ? -1 : undefined} className="av-btn" style={{ flex: '0 0 auto', minHeight: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 16px', background: 'transparent', color: T.paper, textDecoration: 'none', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.sm, whiteSpace: 'nowrap', boxShadow: `inset 0 0 0 1px rgba(92,122,95,.8)`, cursor: 'pointer' }}>Try 1 · <span className="num">&nbsp;₹3,999</span></a>
        )}
        <a href="#start" onClick={() => { if (!samples) { setWant(''); setPlan(''); } }} tabIndex={formInView ? -1 : undefined} className="av-btn" style={{ flex: 1, minHeight: 48, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: T.rouge, color: T.paper, textDecoration: 'none', borderRadius: RA.pill, fontWeight: 600, fontSize: FS.sm, whiteSpace: 'nowrap', cursor: 'pointer' }}>{samples ? client.primaryCTA : 'Book a free call'} {Icon.arrow}</a>
      </div>
    </main>
  );
}

const inputStyle: CSSProperties = {
  width: '100%', minHeight: 48, background: 'rgba(20,16,16,.6)',
  border: 'none', boxShadow: 'inset 0 0 0 1px rgba(240,233,223,.16)',
  borderRadius: RA.sm, padding: '14px 16px', color: T.dust, fontSize: 16, fontFamily: 'inherit', outline: 'none',
};

/* A question answered with one tap. Real radio inputs underneath, so keyboards
   and screen readers work and the form's onChange still fires. Tapping the
   chosen answer again clears it when the question is optional. */
function Choices({ legend, name, options, value, onPick, optional = false, columns = 1 }: {
  legend: string; name: string; options: [string, string][]; value: string; onPick: (v: string) => void; optional?: boolean; columns?: number;
}) {
  return (
    <fieldset style={{ border: 'none', padding: 0, margin: 0, minWidth: 0 }}>
      <legend style={{ display: 'flex', alignItems: 'baseline', gap: 8, fontSize: FS.xs, letterSpacing: '.08em', textTransform: 'uppercase', color: T.muted, marginBottom: 8, padding: 0 }}>
        {legend}
        {optional && <span style={{ letterSpacing: '.06em', color: T.dim, textTransform: 'none' }}>optional</span>}
      </legend>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 8 }}>
        {options.map(([v, label]) => {
          const on = value === v;
          return (
            <label key={v} className="av-choice" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: columns > 1 ? 'center' : 'flex-start', gap: 12, minHeight: 48, padding: columns > 1 ? '12px 4px' : '12px 16px', borderRadius: RA.sm, cursor: 'pointer', background: on ? 'rgba(217,79,61,.12)' : 'rgba(20,16,16,.6)', boxShadow: on ? 'inset 0 0 0 1px rgba(217,79,61,.6)' : 'inset 0 0 0 1px rgba(240,233,223,.16)', color: on ? T.paper : T.dust, fontSize: columns > 1 ? FS.sm : FS.base }}>
              <input type="radio" name={name} value={v} checked={on} onChange={() => onPick(v)} onClick={() => { if (on && optional) onPick(''); }}
                style={columns > 1 ? { position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: 0, cursor: 'pointer' } : { accentColor: T.rouge, width: 18, height: 18, margin: 0, flexShrink: 0 }} />
              {label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Field({ label, htmlFor, optional = false, children }: { label: string; htmlFor: string; optional?: boolean; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} style={{ display: 'flex', alignItems: 'baseline', gap: 8, fontSize: FS.xs, letterSpacing: '.08em', textTransform: 'uppercase', color: T.muted, marginBottom: 8 }}>
        {label}
        {optional && <span style={{ letterSpacing: '.06em', color: T.dim, textTransform: 'none' }}>optional</span>}
      </label>
      {children}
    </div>
  );
}
