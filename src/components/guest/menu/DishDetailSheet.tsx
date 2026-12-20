'use client';

import { useState, type ReactNode } from 'react';
import { Clock, Flame, Minus, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import { MAX_LINE_QUANTITY, MAX_NOTE_LENGTH } from '@/store/cart';
import { DishImage } from './DishImage';
import { MenuBadge } from './MenuBadge';
import {
  allergenLabel,
  spiceLabel,
  type DishSelection,
  type MenuDish,
} from './menu-utils';

type Props = {
  dish: MenuDish | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currency: string;
  /** Called with the guest's choices. While undefined, the button stays disabled. */
  onAddToCart?: (selection: DishSelection) => void;
};

export function DishDetailSheet({
  dish,
  open,
  onOpenChange,
  currency,
  onAddToCart,
}: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[92dvh] max-w-2xl overflow-y-auto rounded-t-2xl p-0 [&>button]:rounded-full [&>button]:bg-background/80 [&>button]:p-1.5"
      >
        {dish ? (
          <DishDetailBody
            key={dish._id}
            dish={dish}
            currency={currency}
            onAddToCart={onAddToCart}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function OptionButton({
  selected,
  onClick,
  className,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        'rounded-lg border px-3 py-2.5 text-sm transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        selected
          ? 'border-primary bg-primary/5 ring-1 ring-primary'
          : 'hover:bg-muted',
        className
      )}
    >
      {children}
    </button>
  );
}

function DishDetailBody({
  dish,
  currency,
  onAddToCart,
}: {
  dish: MenuDish;
  currency: string;
  onAddToCart?: (selection: DishSelection) => void;
}) {
  const [size, setSize] = useState<string | undefined>(dish.sizes[0]?.label);
  const [spice, setSpice] = useState<string | undefined>(dish.spiceLevels[0]);
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  const selectedSize = dish.sizes.find((s) => s.label === size);
  const unitPrice = selectedSize ? selectedSize.price : dish.price;
  const lineTotal = unitPrice * quantity;
  const canAdd = dish.available && Boolean(onAddToCart);

  return (
    <div className="pb-6">
      <DishImage
        url={dish.imageUrl}
        slug={dish.slug}
        dishId={dish._id}
        alt={dish.imageAlt ?? dish.name}
        width={900}
        className="aspect-[16/10] w-full"
      />

      <div className="space-y-5 px-4 pt-4">
        <SheetHeader className="space-y-1.5 text-left">
          <div className="flex items-start justify-between gap-3">
            <SheetTitle className="text-xl leading-tight">{dish.name}</SheetTitle>
            <span className="shrink-0 text-lg font-semibold">
              {formatMoney(unitPrice, currency)}
            </span>
          </div>
          <SheetDescription className={dish.description ? undefined : 'sr-only'}>
            {dish.description || `Details for ${dish.name}`}
          </SheetDescription>
          {dish.prepTimeMinutes ? (
            <p className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" aria-hidden="true" />
              About {dish.prepTimeMinutes} min preparation
            </p>
          ) : null}
          {!dish.available && (
            <div>
              <MenuBadge tone="warning">Sold out</MenuBadge>
            </div>
          )}
        </SheetHeader>

        {dish.sizes.length > 0 && (
          <section aria-labelledby="dish-sizes">
            <h4 id="dish-sizes" className="mb-2 text-sm font-medium">
              Size
            </h4>
            <div
              role="radiogroup"
              aria-labelledby="dish-sizes"
              className="grid gap-2"
            >
              {dish.sizes.map((s) => (
                <OptionButton
                  key={s.label}
                  selected={size === s.label}
                  onClick={() => setSize(s.label)}
                  className="flex items-center justify-between gap-3"
                >
                  <span>{s.label}</span>
                  <span className="font-medium">
                    {formatMoney(s.price, currency)}
                  </span>
                </OptionButton>
              ))}
            </div>
          </section>
        )}

        {dish.spiceLevels.length > 0 && (
          <section aria-labelledby="dish-spice">
            <h4
              id="dish-spice"
              className="mb-2 inline-flex items-center gap-1 text-sm font-medium"
            >
              <Flame className="h-4 w-4 text-orange-500" aria-hidden="true" />
              Spice level
            </h4>
            <div
              role="radiogroup"
              aria-labelledby="dish-spice"
              className="flex flex-wrap gap-2"
            >
              {dish.spiceLevels.map((level) => (
                <OptionButton
                  key={level}
                  selected={spice === level}
                  onClick={() => setSpice(level)}
                >
                  {spiceLabel(level)}
                </OptionButton>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="dish-allergens">
          <h4 id="dish-allergens" className="mb-2 text-sm font-medium">
            Allergens
          </h4>
          {dish.allergens.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {dish.allergens.map((a) => (
                <MenuBadge key={a}>{allergenLabel(a)}</MenuBadge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No allergens listed for this dish.
            </p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Have an allergy? Please tell our staff before ordering.
          </p>
        </section>

        <section>
          <label htmlFor="dish-notes" className="mb-2 block text-sm font-medium">
            Special requests <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <textarea
            id="dish-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={MAX_NOTE_LENGTH}
            rows={2}
            placeholder="e.g. no onions, sauce on the side"
            className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />
          <p className="mt-1 text-right text-xs text-muted-foreground">
            {notes.length}/{MAX_NOTE_LENGTH}
          </p>
        </section>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">Quantity</span>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span
              className="w-6 text-center text-base font-semibold tabular-nums"
              aria-live="polite"
            >
              {quantity}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10"
              aria-label="Increase quantity"
              disabled={quantity >= MAX_LINE_QUANTITY}
              onClick={() =>
                setQuantity((q) => Math.min(MAX_LINE_QUANTITY, q + 1))
              }
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <Button
            size="lg"
            className="w-full"
            disabled={!canAdd}
            onClick={() =>
              onAddToCart?.({
                dish,
                size,
                spice,
                notes: notes.trim() || undefined,
                quantity,
                unitPrice,
              })
            }
          >
            {dish.available
              ? `Add to cart · ${formatMoney(lineTotal, currency)}`
              : 'Currently unavailable'}
          </Button>
          {dish.available && !onAddToCart && (
            <p className="text-center text-xs text-muted-foreground">
              Ordering opens soon.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}