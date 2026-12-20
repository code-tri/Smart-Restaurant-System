'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CartBar } from '@/components/guest/cart/CartBar';
import { useCart } from '@/hooks/useCart';
import { cn } from '@/lib/utils';
import type { Category } from '@/types';
import { DishCard } from './DishCard';
import { DishDetailSheet } from './DishDetailSheet';
import {
  allergenLabel,
  localDishImageSrc,
  normalizeKey,
  type DishSelection,
  type MenuDish,
} from './menu-utils';

type Props = {
  token: string;
  categories: Category[];
  dishes: MenuDish[];
  currency: string;
};

function chipClass(active: boolean) {
  return cn(
    'shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    active
      ? 'border-primary bg-primary text-primary-foreground'
      : 'bg-background text-foreground hover:bg-muted'
  );
}

const SCROLL_ROW =
  '-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

export function MenuView({ token, categories, dishes, currency }: Props) {
  const { addItem } = useCart(token);

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [excluded, setExcluded] = useState<string[]>([]);
  const [selected, setSelected] = useState<MenuDish | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  function showToast(message: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }

  // Only offer allergen chips for allergens that actually appear on the menu.
  const allergenOptions = useMemo(() => {
    const keys = new Map<string, string>();
    for (const dish of dishes) {
      for (const a of dish.allergens) keys.set(normalizeKey(a), a);
    }
    return Array.from(keys.entries())
      .map(([key, raw]) => ({ key, label: allergenLabel(raw) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [dishes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dishes.filter((dish) => {
      if (
        q &&
        !dish.name.toLowerCase().includes(q) &&
        !(dish.description ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      if (
        excluded.length > 0 &&
        dish.allergens.some((a) => excluded.includes(normalizeKey(a)))
      ) {
        return false;
      }
      return true;
    });
  }, [dishes, query, excluded]);

  const sections = useMemo(
    () =>
      categories
        .filter((c) => activeCategory === 'all' || c._id === activeCategory)
        .map((category) => ({
          category,
          dishes: filtered.filter((d) => d.categoryId === category._id),
        }))
        .filter((s) => s.dishes.length > 0),
    [categories, filtered, activeCategory]
  );

  const hasFilters = query.trim() !== '' || excluded.length > 0;

  function toggleAllergen(key: string) {
    setExcluded((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function clearFilters() {
    setQuery('');
    setExcluded([]);
  }

  function openDish(dish: MenuDish) {
    setSelected(dish);
    setSheetOpen(true);
  }

  function handleAdd(selection: DishSelection) {
    addItem(
      {
        dishId: selection.dish._id,
        name: selection.dish.name,
        unitPrice: selection.unitPrice,
        sizeLabel: selection.size,
        spiceLevel: selection.spice,
        notes: selection.notes,
        imageUrl:
          selection.dish.imageUrl ??
          localDishImageSrc({
            slug: selection.dish.slug,
            dishId: selection.dish._id,
            name: selection.dish.name,
          }),
      },
      selection.quantity
    );
    setSheetOpen(false);
    showToast(`Added ${selection.quantity} × ${selection.dish.name}`);
  }

  return (
    <>
      <div className="sticky top-0 z-20 space-y-3 border-b bg-background/95 px-4 pb-3 pt-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes"
            aria-label="Search dishes"
            className="h-10 w-full rounded-md border border-input bg-background pl-9 pr-9 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div role="group" aria-label="Menu categories" className={SCROLL_ROW}>
          <button
            type="button"
            aria-pressed={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={chipClass(activeCategory === 'all')}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c._id}
              type="button"
              aria-pressed={activeCategory === c._id}
              onClick={() => setActiveCategory(c._id)}
              className={chipClass(activeCategory === c._id)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6 px-4 py-4">
        {allergenOptions.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Hide dishes containing
            </p>
            <div role="group" aria-label="Allergen filters" className={SCROLL_ROW}>
              {allergenOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={excluded.includes(opt.key)}
                  onClick={() => toggleAllergen(opt.key)}
                  className={chipClass(excluded.includes(opt.key))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {sections.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
            <p className="font-medium">
              {dishes.length === 0
                ? 'The menu is being updated'
                : hasFilters
                  ? 'No dishes match your filters'
                  : 'Nothing in this category yet'}
            </p>
            <p className="text-sm text-muted-foreground">
              {dishes.length === 0
                ? 'Please ask a member of staff for help.'
                : 'Try another category or adjust your search.'}
            </p>
            {hasFilters && (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear search and filters
              </Button>
            )}
          </div>
        ) : (
          sections.map(({ category, dishes: list }) => (
            <section key={category._id} aria-label={category.name}>
              <h2 className="text-lg font-semibold">{category.name}</h2>
              {category.description ? (
                <p className="mb-3 text-sm text-muted-foreground">
                  {category.description}
                </p>
              ) : (
                <div className="mb-3" />
              )}
              <ul className="grid gap-3 ">
                {list.map((dish) => (
                  <li key={dish._id}>
                    <DishCard dish={dish} currency={currency} onSelect={openDish} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <DishDetailSheet
        dish={selected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        currency={currency}
        onAddToCart={handleAdd}
      />

      {/* Always mounted so screen readers announce the message when it appears. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-40 z-40 flex justify-center px-4"
      >
        {toast ? (
          <div className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background shadow-lg">
            {toast}
          </div>
        ) : null}
      </div>

      <CartBar token={token} currency={currency} />
    </>
  );
}