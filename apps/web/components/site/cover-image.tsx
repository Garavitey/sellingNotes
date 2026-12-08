"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * The seller's own cover image, drawn over the generated cover. If it fails to load it hides
 * itself and the generated cover shows through, so a bad URL never shows a broken image.
 */
export function CoverImage({ src, sizes }: { src: string; sizes: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      unoptimized
      className="object-cover"
      onError={() => setFailed(true)}
    />
  );
}
