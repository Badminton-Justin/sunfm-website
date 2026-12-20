import type { Metadata } from "next";
import { headers } from "next/headers";
import StartLanding from "./StartLanding";

// PostHog experiments on /start, evaluated here so the page arrives with each
// variant in place (no swap after load); middleware supplies the visitor's
// PostHog distinct_id. Any failure or slowness falls back to the current copy,
// and an inactive flag returns no variant.
//   start-price-faq: the answer to "How much does training cost?"
//   start-form-first: on phones, the form right after the headline (phones
//     only, since desktop already shows the form beside the copy; visits with
//     ?t= keep their ad-group page and stay out)
const PRICE_FAQ_FLAG = "start-price-faq";
const FORM_FIRST_FLAG = "start-form-first";

async function getFlagVariants(
  distinctId: string | null,
  keys: string[]
): Promise<Record<string, string>> {
  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!apiKey || !distinctId || keys.length === 0) return {};
  const configured = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "";
  const host = configured.startsWith("http") ? configured.replace(/\/$/, "") : "https://us.i.posthog.com";
  try {
    const res = await fetch(`${host}/flags/?v=2`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        distinct_id: distinctId,
        flag_keys_to_evaluate: keys,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(800),
    });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      flags?: Record<string, { enabled?: boolean; variant?: string | null }>;
    };
    const variants: Record<string, string> = {};
    for (const key of keys) {
      const flag = data.flags?.[key];
      if (flag?.enabled && flag.variant) variants[key] = flag.variant;
    }
    return variants;
  } catch {
    return {};
  }
}

export const metadata: Metadata = {
  title: "Free Personal Training Consultation in San Jose | Sun FM",
  description:
    "ACE-certified personal trainer in San Jose for busy professionals over 30. 13,000+ sessions, 127+ clients. Book your free consultation today.",
  // Paid-traffic landing page — exclude from organic index so it doesn't
  // cannibalize the homepage for the same intent queries.
  robots: { index: false, follow: false },
  alternates: { canonical: "/start" },
};

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "PersonalTrainer",
  name: "Sun Functional Movement",
  alternateName: "SunFM",
  url: "https://www.sunfm.fitness/start",
  telephone: "+1-408-539-1682",
  address: {
    "@type": "PostalAddress",
    streetAddress: "1401 Parkmoor Ave, Suite 100",
    addressLocality: "San Jose",
    addressRegion: "CA",
    postalCode: "95126",
    addressCountry: "US",
  },
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "5.0",
    reviewCount: "107",
    bestRating: "5",
  },
};

export default async function StartPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const { t } = await searchParams;
  // Facebook/Instagram in-app browser. Its autofill scrolls ad visitors
  // straight to the form, so they get the stand-in form until they touch it
  // (see FormPreview). Decided here so the first HTML already has no fields.
  const requestHeaders = await headers();
  const userAgent = requestHeaders.get("user-agent") ?? "";
  const metaInAppBrowser = /Instagram|FBAN|FBAV|FB_IAB|FBIOS/i.test(userAgent);
  const phone = /iPhone|iPod|Android.*Mobile|Mobi/i.test(userAgent);
  const flagKeys = phone && !t ? [PRICE_FAQ_FLAG, FORM_FIRST_FLAG] : [PRICE_FAQ_FLAG];
  const variants = await getFlagVariants(requestHeaders.get("x-ph-distinct-id"), flagKeys);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
      />
      <StartLanding
        themeKey={t}
        deferFields={metaInAppBrowser}
        priceFaqVariant={variants[PRICE_FAQ_FLAG]}
        formFirstVariant={variants[FORM_FIRST_FLAG]}
      />
    </>
  );
}
