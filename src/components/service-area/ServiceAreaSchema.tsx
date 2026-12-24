import type { ServiceArea } from "@/lib/service-areas";

export default function ServiceAreaSchema({ area }: { area: ServiceArea }) {
  const baseUrl = "https://www.sunfm.fitness";
  const pageUrl = `${baseUrl}${area.urlPath}`;

  const localBusiness = {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    "@id": `${pageUrl}#business`,
    name: "Sun Functional Movement",
    alternateName: "SunFM",
    description: area.metaDescription,
    url: pageUrl,
    image: `${baseUrl}/images/jeffrey-sun-studio.jpg`,
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: "1401 Parkmoor Ave, Suite 100",
      addressLocality: "San Jose",
      addressRegion: "CA",
      postalCode: "95126",
      addressCountry: "US",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 37.31700,
      longitude: -121.91273,
    },
    telephone: "+1-408-539-1682",
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "06:00",
        closes: "22:00",
      },
    ],
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "5.0",
      reviewCount: "107",
    },
    areaServed: [
      { "@type": "City", name: "San Jose" },
      { "@type": "City", name: "Sunnyvale" },
      { "@type": "City", name: "Cupertino" },
      { "@type": "City", name: "Santa Clara" },
      { "@type": "City", name: "Mountain View" },
      { "@type": "City", name: "Los Gatos" },
      { "@type": "City", name: "Saratoga" },
      { "@type": "City", name: "Los Altos" },
      { "@type": "City", name: "Milpitas" },
      { "@type": "City", name: "Campbell" },
      {
        "@type": "Place",
        name: "Willow Glen, San Jose",
        containedInPlace: { "@type": "City", name: "San Jose" },
      },
    ],
    sameAs: [
      "https://www.instagram.com/sunfunctionalmovement/",
      "https://www.yelp.com/biz/sun-functional-movement-san-jose",
      "https://maps.app.goo.gl/LjyryqUBDdHvsxom6",
      "https://www.linkedin.com/company/sun-functional-movement",
    ],
  };

  const service = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${pageUrl}#service`,
    name: `Personal Training in ${area.city}`,
    serviceType: "Personal Training",
    description: `One-on-one personal training for ${area.city} residents. ACE-certified trainer focused on functional strength, mobility, and longevity.`,
    provider: {
      "@id": `${pageUrl}#business`,
    },
    areaServed: area.neighborhoodOf
      ? {
          "@type": "Place",
          name: `${area.city}, ${area.neighborhoodOf}`,
          containedInPlace: { "@type": "City", name: area.neighborhoodOf },
        }
      : {
          "@type": "City",
          name: area.city,
        },
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${baseUrl}/#apply`,
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Training formats",
      itemListElement: [
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "1:1 private training",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "Semi-private (2-person) training",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "Small group training",
          },
        },
      ],
    },
  };

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: `${area.city} Personal Trainer`,
        item: pageUrl,
      },
    ],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: area.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(service) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
    </>
  );
}
