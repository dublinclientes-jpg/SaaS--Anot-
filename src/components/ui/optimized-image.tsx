import { useState, useEffect, useRef } from "react";
import { cn } from "@/shared/lib/utils";
import { isImageCached, preloadImage } from "@/shared/lib/imageCache";

interface OptimizedImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackIcon?: React.ReactNode;
  aspectRatio?: "square" | "video" | "auto";
  priority?: boolean;
}

export function OptimizedImage({
  src,
  alt,
  className,
  fallbackIcon,
  aspectRatio = "square",
  priority = false,
}: OptimizedImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isReady, setIsReady] = useState(() => !!src && isImageCached(src));
  const prevSrcRef = useRef(src);

  const aspectClass = {
    square: "aspect-square",
    video: "aspect-video",
    auto: "",
  }[aspectRatio];

  // Reset state when src changes (critical for instant sync)
  useEffect(() => {
    if (prevSrcRef.current !== src) {
      prevSrcRef.current = src;
      setHasError(false);

      if (!src) {
        setIsReady(false);
        return;
      }

      if (isImageCached(src)) {
        setIsReady(true);
        return;
      }

      // New URL — show loading briefly, then load
      setIsReady(false);
      preloadImage(src).then(() => setIsReady(true));
      return;
    }

    // Initial mount (src didn't change)
    if (!src || hasError) return;
    if (isImageCached(src)) {
      setIsReady(true);
      return;
    }
    preloadImage(src).then(() => setIsReady(true));
  }, [src, hasError]);

  if (!src || hasError) {
    return (
      <div
        className={cn(
          "bg-muted flex items-center justify-center",
          aspectClass,
          className
        )}
      >
        {fallbackIcon || (
          <span className="text-4xl opacity-30">🍕</span>
        )}
      </div>
    );
  }

  // Show placeholder while loading (very brief, usually instant from cache)
  if (!isReady) {
    return (
      <div
        className={cn(
          "bg-muted flex items-center justify-center",
          aspectClass,
          className
        )}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      onError={() => setHasError(true)}
      className={cn(
        "w-full h-full object-cover",
        aspectRatio === "auto" ? "h-full" : aspectClass,
        className
      )}
    />
  );
}
