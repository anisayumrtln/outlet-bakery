import React, { useState } from "react";
import Image from "next/image";
import { getProductImageSrc, getProductVisual } from "@/lib/productVisual";
import type { Product } from "@/types/bakery";

interface ProductThumbnailProps {
  product: Pick<Product, "name" | "category" | "image_url">;
  className?: string;
  sizes?: string;
}

export function ProductThumbnail({
  product,
  className = "h-[84px] rounded-[12px]",
  sizes = "(max-width: 640px) 50vw, 220px",
}: ProductThumbnailProps) {
  const visual = getProductVisual(product);
  const requestedSrc = getProductImageSrc(product);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src =
    failedSrc === requestedSrc ? visual.localImage : requestedSrc;
  const isLocal = src.startsWith("/");
  const lowerName = product.name.toLowerCase();
  const altText =
    visual.altText ??
    (product.category === "Roti" && !lowerName.startsWith("roti")
      ? `Roti ${product.name}`
      : product.name);
  const objectPositionStyle = visual.objectPosition
    ? { objectPosition: visual.objectPosition }
    : undefined;

  return (
    <div
      className={`${className} relative overflow-hidden`}
      style={{ backgroundColor: visual.bgColor }}
    >
      {isLocal ? (
        <Image
          src={src}
          alt={altText}
          fill
          sizes={sizes}
          className="object-cover"
          style={objectPositionStyle}
          onError={() => setFailedSrc(requestedSrc)}
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={altText}
          className="w-full h-full object-cover"
          style={objectPositionStyle}
          onError={() => setFailedSrc(requestedSrc)}
        />
      )}
    </div>
  );
}
