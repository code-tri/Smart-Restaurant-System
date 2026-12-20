'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';

export type PublicQuizQuestion = {
  _key?: string;
  question: string;
  options: string[];
  points?: number;
};

export function QuizView({
  token,
  questions,
}: {
  token: string;
  questions: PublicQuizQuestion[];
}) {
  const [phone, setPhone] = useState('');
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1));
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const complete = answers.every((value) => value >= 0) && phone.trim().length >= 8;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'quiz', token, phone, answers }),
      });
      const body = (await response.json().catch(() => null)) as
        | { message?: string; added?: number; points?: number; error?: { message?: string } }
        | null;
      if (!response.ok) {
        throw new Error(body?.error?.message ?? 'Could not submit the quiz.');
      }
      setResult(
        `${body?.message ?? 'Quiz saved.'} ${
          body?.added ? `+${body.added} points.` : ''
        } Total: ${body?.points ?? 0} pts.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit the quiz.');
    } finally {
      setBusy(false);
    }
  }

  if (questions.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed px-5 py-10 text-center">
        <h1 className="font-serif text-2xl font-semibold">Spice quiz</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Questions will appear here once the restaurant adds them.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold">Spice quiz</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Answer while you wait. Points are added once per phone number.
        </p>
      </div>

      {questions.map((question, index) => (
        <fieldset key={question._key ?? question.question} className="space-y-2 rounded-2xl border bg-card p-4">
          <legend className="px-1 text-sm font-semibold">{question.question}</legend>
          <div className="space-y-2">
            {question.options.map((option, optionIndex) => (
              <label
                key={option}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
              >
                <input
                  type="radio"
                  name={`q-${index}`}
                  checked={answers[index] === optionIndex}
                  onChange={() =>
                    setAnswers((current) =>
                      current.map((value, i) => (i === index ? optionIndex : value))
                    )
                  }
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
      ))}

      <label className="block space-y-1 text-sm font-medium">
        Phone number for points
        <input
          value={phone}
          onChange={(event) => setPhone(event.currentTarget.value)}
          inputMode="tel"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm font-normal"
        />
      </label>

      <Button type="button" className="w-full" disabled={!complete || busy} onClick={() => void submit()}>
        {busy ? 'Submitting…' : 'Submit answers'}
      </Button>
      {result ? <p className="text-sm text-muted-foreground">{result}</p> : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
