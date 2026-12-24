import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { resolveCustomerFromSession } from "@/lib/customerSession";
import { getSalonConfig } from "@/modules/config/service";
import { listStyleDesigns } from "@/modules/styles/service";
import { buildBreadcrumbSchema } from "@/lib/seoSchema";
import { StylesLookbookClient } from "@/components/StylesLookbookClient";
import StylesLoading from "@/app/styles/loading";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const config = await getSalonConfig();
  return {
    title: `Haircut & Beard Styles Lookbook — ${config.salonName}`,
    description:
      "Browse 20+ haircut and beard designs at Jai Unisex Salon with face-shape matches and barber styling notes. Book your favorite look online today.",
    alternates: {
      canonical: "/styles",
    },
  };
}

async function StylesDataLoader({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  await connection();
  const [sp, styles, salonConfig, sessionCtx] = await Promise.all([
    searchParams,
    listStyleDesigns(),
    getSalonConfig(),
    resolveCustomerFromSession(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Styles", path: "/styles" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <StylesLookbookClient
        initialStyles={styles}
        initialOpenId={sp.open ?? null}
        initialGroomingNotes={sessionCtx.customer.groomingNotes}
        salonName={salonConfig.salonName}
        salonAddress={salonConfig.address}
      />
    </>
  );
}

export default function StylesPage({
  searchParams,
}: {
  searchParams: Promise<{ open?: string }>;
}) {
  return (
    <Suspense fallback={<StylesLoading />}>
      <StylesDataLoader searchParams={searchParams} />
    </Suspense>
  );
}
