'use client';

import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

import { cn } from '@/lib/utils';
import { sanityImageUrl } from '../menu/menu-utils';

type Props = {
  url?: string | null;
  alt: string;
  width: number;
  className?: string;
};

export function DishImage({ url, alt, width, className }: Props) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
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
      src={sanityImageUrl(url, width)}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}