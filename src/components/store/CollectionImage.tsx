"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function CollectionImage({
  src,
  alt,
  sizes,
  priority = false,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const [aspectRatio, setAspectRatio] = useState("4 / 3");

  return (
    <div
      className={cn("relative w-full overflow-hidden bg-sand", className)}
      style={{ aspectRatio }}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-contain"
        onLoad={(event) => {
          const image = event.currentTarget;
          if (image.naturalWidth && image.naturalHeight)
            setAspectRatio(`${image.naturalWidth} / ${image.naturalHeight}`);
        }}
      />
    </div>
  );
}
