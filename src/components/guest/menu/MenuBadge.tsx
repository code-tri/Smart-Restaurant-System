import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type Tone = 'default' | 'spice' | 'warning';

const TONES: Record<Tone, string> = {
  default: 'border-border text-muted-foreground',
  spice:
    'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400',
  warning: 'border-destructive/40 bg-destructive/10 text-destructive',
};

export function MenuBadge({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4',
        TONES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}