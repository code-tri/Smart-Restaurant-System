import { CloudOff } from 'lucide-react';

import { RetryButton } from './RetryButton';

export function ServiceUnavailable() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="rounded-full bg-muted p-4">
        <CloudOff className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">
        We&apos;re having trouble right now
      </h1>
      <p className="text-muted-foreground">
        Your QR code is fine. The restaurant system is not responding. Please
        try again in a moment, or ask a member of staff for help.
      </p>
      <RetryButton />
    </main>
  );
}