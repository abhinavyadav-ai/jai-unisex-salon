import React from "react";
import type { Metadata } from "next";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Digital Invoice | Jai Unisex Salon",
  robots: { index: false, follow: false },
};
import { notFound } from "next/navigation";
import { getInvoiceByIdOrNumber } from "@/lib/invoice";
import { InvoiceClient } from "@/components/InvoiceClient";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const invoice = await getInvoiceByIdOrNumber(id);

  if (!invoice) {
    notFound();
  }

  return <InvoiceClient invoice={invoice} />;
}
