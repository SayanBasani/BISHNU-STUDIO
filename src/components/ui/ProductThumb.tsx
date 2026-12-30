"use client";

import React, { useState } from "react";

interface ProductThumbProps {
  src?: string | null;
  alt: string;
  className?: string;
}

/**
 * Product thumbnail image with automatic local placeholder fallback on missing/broken URLs.
 */
export default function ProductThumb({ src, alt, className = "" }: ProductThumbProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = !failed && src && src.trim() !== "" ? src : "/placeholder-product.svg";

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={className}
    />
  );
}
