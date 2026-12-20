'use client';

import { useState } from 'react';
import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DishImage } from '@/components/guest/menu/DishImage';
import { spiceLabel } from '@/components/guest/menu/menu-utils';
import { formatMoney } from '@/lib/money';
import { MAX_LINE_QUANTITY, MAX_NOTE_LENGTH, type CartItem } from '@/store/cart';

type Props = {
  item: CartItem;
  currency: string;
  onQuantityChange: (lineId: string, quantity: number) => void;
  onRemove: (lineId: string) => void;
  onNotesChange: (lineId: string, notes: string) => void;
};

export function CartLineItem({
  item,
  currency,
  onQuantityChange,
  onRemove,
  onNotesChange,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.notes ?? '');

  const options = [
    item.sizeLabel ? `Size: ${item.sizeLabel}` : null,
    item.spiceLevel ? `Spice: ${spiceLabel(item.spiceLevel)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  function saveNotes() {
    onNotesChange(item.lineId, draft);
    setEditing(false);
  }

  function cancelEdit() {
    setDraft(item.notes ?? '');
    setEditing(false);
  }

  return (
    <li className="rounded-xl border bg-card p-3 shadow-sm">
      <div className="flex gap-3">
        <DishImage
          url={item.imageUrl}
          dishId={item.dishId}
          alt={item.name}
          width={160}
          className="h-16 w-16 shrink-0 rounded-lg"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-base font-semibold leading-tight">
              {item.name}
            </h3>
            <span className="shrink-0 text-base font-semibold tabular-nums">
              {formatMoney(item.unitPrice * item.quantity, currency)}
            </span>
          </div>
          {options ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{options}</p>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {formatMoney(item.unitPrice, currency)} each
          </p>
        </div>
      </div>

      <div className="mt-3">
        {editing ? (
          <div className="space-y-2">
            <label htmlFor={`note-${item.lineId}`} className="sr-only">
              Special requests for {item.name}
            </label>
            <textarea
              id={`note-${item.lineId}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={MAX_NOTE_LENGTH}
              rows={2}
              autoFocus
              placeholder="e.g. no onions, sauce on the side"
              className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={saveNotes}>
                Save note
              </Button>
              <Button size="sm" variant="ghost" onClick={cancelEdit}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-2">
            {item.notes ? (
              <p className="min-w-0 break-words text-sm">
                <span className="text-muted-foreground">Note: </span>
                {item.notes}
              </p>
            ) : (
              <span className="text-sm text-muted-foreground">No note</span>
            )}
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-sm text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {item.notes ? 'Edit note' : 'Add note'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t pt-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9"
            aria-label={`Decrease quantity of ${item.name}`}
            disabled={item.quantity <= 1}
            onClick={() => onQuantityChange(item.lineId, item.quantity - 1)}
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span
            className="w-6 text-center font-semibold tabular-nums"
            aria-label={`Quantity: ${item.quantity}`}
          >
            {item.quantity}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9"
            aria-label={`Increase quantity of ${item.name}`}
            disabled={item.quantity >= MAX_LINE_QUANTITY}
            onClick={() => onQuantityChange(item.lineId, item.quantity + 1)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => onRemove(item.lineId)}
        >
          <Trash2 className="mr-1 h-4 w-4" aria-hidden="true" />
          Remove
        </Button>
      </div>
    </li>
  );
}