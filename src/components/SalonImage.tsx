"use client";

import React from "react";
import Image from "next/image";

/**
 * Optimized Next.js Image wrapper supporting local WebP/AVIF assets,
 * remote URLs, and uploaded base64 data URLs cleanly.
 */
export function SalonImage({
  src,
  alt,
  fill,
  width,
  height,
  sizes,
  priority = false,
  fetchPriority,
  className = "",
}: {
  src: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
}) {
  const safeSrc = src || "/images/icon-512.jpg";
  const isDataUrl = safeSrc.startsWith("data:");
  const resolvedFetchPriority = fetchPriority ?? (priority ? "high" : undefined);

  if (fill) {
    return (
      <Image
        src={safeSrc}
        alt={alt}
        fill
        sizes={sizes || "(max-width: 430px) 100vw, 430px"}
        priority={priority}
        fetchPriority={resolvedFetchPriority}
        unoptimized={isDataUrl}
        className={className}
      />
    );
  }

  return (
    <Image
      src={safeSrc}
      alt={alt}
      width={width ?? 96}
      height={height ?? 96}
      sizes={sizes}
      priority={priority}
      fetchPriority={resolvedFetchPriority}
      unoptimized={isDataUrl}
      className={className}
    />
  );
}
