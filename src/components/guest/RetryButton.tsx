'use client';

import { RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function RetryButton() {
  return (
    <Button onClick={() => window.location.reload()}>
      <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
      Try again
    </Button>
  );
}