import type { SalonConfigDTO } from "@/modules/config/service";

export const SITE_URL =
  (process.env.NEXT_PUBLIC_APP_URL || "https://jaiunisexsalon.in").replace(
    /\/$/,
    ""
  );

export interface SalonFaqItem {
  question: string;
  answer: string;
}

export const SALON_FAQS: SalonFaqItem[] = [
  {
    question: "What are Jai Unisex Salon opening hours?",
    answer:
      "We are open 7 days a week from 7:00 AM to 9:00 PM IST. Early morning haircuts and evening grooming slots can be booked online in 30-minute intervals.",
  },
  {
    question: "How much does a Boys Haircut and Beard Trim cost?",
    answer:
      "Boys Haircut is ₹60, Beard Trim & Styling is ₹40, Hair Wash is ₹30, Face Massage is ₹100, and D-Tan Pack starts at ₹300 with completely transparent menu pricing.",
  },
  {
    question: "How does the Live AI Crowd wait counter work?",
    answer:
      "Our privacy-safe floor sensor updates waiting guest counts and estimated chair wait minutes in real time on the home screen so you know the exact wait before stepping out.",
  },
  {
    question: "What are your online booking and cancellation rules?",
    answer:
      "Book any open 30-minute slot between 7:00 AM and 9:00 PM IST. Every booking includes a 1-tap cancel link to release your chair anytime without penalty. Unchecked-in bookings auto-release 15 minutes past slot time.",
  },
  {
    question: "Can I walk in without an online appointment?",
    answer:
      "Yes! Walk-in customers are welcome daily from 7:00 AM to 9:00 PM. Walk-in services are billed instantly at the front desk via Cash, UPI, or Card with a digital receipt.",
  },
  {
    question: "Do you offer facials, hair spa, and ladies beauty services?",
    answer:
      "Yes, Jai Unisex Salon provides Fruit, Gold & Diamond Facials, Deep Nourish Hair Spa (₹650), Keratin Treatment, Ladies Haircut, Threading, Waxing, and Manicure/Pedicure.",
  },
];

export function buildHairSalonSchema(
  config: SalonConfigDTO,
  services: Array<{ id: string; serviceName: string; price: number }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    "@id": `${SITE_URL}/#hairsalon`,
    name: config.salonName,
    description: config.tagline,
    url: SITE_URL,
    telephone: config.phone,
    image: config.welcomeHeroImage.startsWith("http")
      ? config.welcomeHeroImage
      : `${SITE_URL}${config.welcomeHeroImage}`,
    priceRange: "₹30–₹3500",
    address: {
      "@type": "PostalAddress",
      streetAddress: config.address,
      addressCountry: "IN",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: config.openingTime || "07:00",
        closes: config.closingTime || "21:00",
      },
    ],
    founder: {
      "@type": "Person",
      name: config.founderName,
      jobTitle: config.founderRole,
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${config.salonName} Services`,
      itemListElement: services.slice(0, 14).map((svc) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: svc.serviceName,
          url: `${SITE_URL}/book/${svc.id}`,
        },
        priceCurrency: "INR",
        price: svc.price,
      })),
    },
  };
}

export function buildFaqSchema(faqs: SalonFaqItem[] = SALON_FAQS) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildBreadcrumbSchema(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? SITE_URL : `${SITE_URL}${item.path}`,
    })),
  };
}

export function buildStylistPersonSchemas(
  config: SalonConfigDTO,
  stylists: Array<{
    id: string;
    name: string;
    serviceName: string;
    bio: string;
    experience: string;
  }>
) {
  const uniqueNames = new Set<string>();
  const people: Array<Record<string, unknown>> = [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      name: config.founderName,
      jobTitle: config.founderRole,
      description: config.founderBio,
      worksFor: {
        "@type": "HairSalon",
        name: config.salonName,
      },
    },
  ];
  uniqueNames.add(config.founderName.toLowerCase());

  for (const s of stylists) {
    if (uniqueNames.has(s.name.toLowerCase())) continue;
    uniqueNames.add(s.name.toLowerCase());
    people.push({
      "@context": "https://schema.org",
      "@type": "Person",
      name: s.name,
      jobTitle: `Master Specialist — ${s.serviceName} (${s.experience})`,
      description: s.bio,
      url: `${SITE_URL}/book/${s.id}`,
      worksFor: {
        "@type": "HairSalon",
        name: config.salonName,
      },
    });
  }
  return people;
}
