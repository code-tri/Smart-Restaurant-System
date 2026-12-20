'use client';

import { Clock, Flame } from 'lucide-react';

import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import { DishImage } from './DishImage';
import { MenuBadge } from './MenuBadge';
import { allergenLabel, spiceSummary, type MenuDish } from './menu-utils';

type Props = {
  dish: MenuDish;
  currency: string;
  onSelect: (dish: MenuDish) => void;
};

const MAX_ALLERGEN_BADGES = 3;

export function DishCard({ dish, currency, onSelect }: Props) {
  const spice = spiceSummary(dish.spiceLevels);
  const shownAllergens = dish.allergens.slice(0, MAX_ALLERGEN_BADGES);
  const extraAllergens = dish.allergens.length - shownAllergens.length;

  return (
    <button
      type="button"
      onClick={() => onSelect(dish)}
      className={cn(
        'flex w-full gap-3 rounded-xl border bg-card p-3 text-left shadow-sm transition',
        'active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        !dish.available && 'opacity-60'
      )}
    >
      <DishImage
        url={dish.imageUrl}
        slug={dish.slug}
        dishId={dish._id}
        alt={dish.imageAlt ?? dish.name}
        width={240}
        className="h-24 w-24 shrink-0 rounded-lg"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-base font-semibold leading-tight">
            {dish.name}
          </h3>
          {!dish.available && <MenuBadge tone="warning">Sold out</MenuBadge>}
        </div>

        {dish.description ? (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {dish.description}
          </p>
        ) : null}

        {(shownAllergens.length > 0 || spice) && (
          <div className="flex flex-wrap gap-1">
            {spice && (
              <MenuBadge tone="spice">
                <Flame className="h-3 w-3" aria-hidden="true" />
                {spice}
              </MenuBadge>
            )}
            {shownAllergens.map((a) => (
              <MenuBadge key={a}>{allergenLabel(a)}</MenuBadge>
            ))}
            {extraAllergens > 0 && <MenuBadge>+{extraAllergens}</MenuBadge>}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="text-base font-semibold">
            {formatMoney(dish.price, currency)}
          </span>
          {dish.prepTimeMinutes ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />~
              {dish.prepTimeMinutes} min
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}