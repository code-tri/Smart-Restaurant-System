import { z } from 'zod';

const SplitInputSchema = z.object({
  totalMinorUnits: z.number().int().nonnegative().safe(),
  people: z.number().int().min(1).safe(),
  tipPercent: z.number().int().nonnegative().safe(),
});

export type SplitResult = {
  tip: number;
  totalWithTip: number;
  shares: number[];
};

export function calculateSplit(
  totalMinorUnits: number,
  people: number,
  tipPercent: number
): SplitResult {
  const input = SplitInputSchema.parse({ totalMinorUnits, people, tipPercent });
  const tip = Math.round((input.totalMinorUnits * input.tipPercent) / 100);
  const totalWithTip = input.totalMinorUnits + tip;

  if (!Number.isSafeInteger(tip) || !Number.isSafeInteger(totalWithTip)) {
    throw new RangeError('Split total must be a safe integer in minor units.');
  }

  const evenShare = Math.floor(totalWithTip / input.people);
  const remainder = totalWithTip % input.people;

  return {
    tip,
    totalWithTip,
    shares: Array.from(
      { length: input.people },
      (_, index) => evenShare + (index < remainder ? 1 : 0)
    ),
  };
}
