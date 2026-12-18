import { QrCode } from 'lucide-react';

export function InvalidToken() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="rounded-full bg-muted p-4">
        <QrCode className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">
        We couldn&apos;t recognise this QR code
      </h1>
      <p className="text-muted-foreground">
        The code may be damaged, out of date, or no longer active. Please scan
        the code on your table again, or ask a member of staff for help.
      </p>
    </main>
  );
}