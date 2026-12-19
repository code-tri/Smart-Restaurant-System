'use client';

import { useEffect, useState } from 'react';

/** Formats in the guest's own timezone after mount, so SSR and client never mismatch. */
export function LocalTime({ iso }: { iso: string }) {
  const [text, setText] = useState('');

  useEffect(() => {
    const date = new Date(iso);
    setText(
      Number.isNaN(date.getTime())
        ? ''
        : new Intl.DateTimeFormat(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
          }).format(date)
    );
  }, [iso]);

  return <time dateTime={iso}>{text || '\u00A0'}</time>;
}