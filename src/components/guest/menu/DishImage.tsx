'use client';

import { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  FALLBACK_DISH_IMAGE,
  localDishImageSrc,
  sizedDishImageUrl,
} from './menu-utils';

type Props = {
  url?: string | null;
  alt: string;
  width: number;
  className?: string;
  slug?: string | null;
  dishId?: string | null;
};

export function DishImage({ url, alt, width, className, slug, dishId }: Props) {
  const localSrc = localDishImageSrc({ slug, dishId, name: alt });
  const primary = url?.trim() ? sizedDishImageUrl(url.trim(), width) : localSrc;
  const [src, setSrc] = useState(primary);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(primary);
    setFailed(false);
  }, [primary]);

  if (failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-muted text-muted-foreground',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="h-6 w-6" aria-hidden="true" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (src !== localSrc) {
          setSrc(localSrc);
          return;
        }
        if (src !== FALLBACK_DISH_IMAGE) {
          setSrc(FALLBACK_DISH_IMAGE);
          return;
        }
        setFailed(true);
      }}
      className={cn('object-cover', className)}
    />
  );
}
