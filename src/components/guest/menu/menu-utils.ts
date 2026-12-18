import type { Dish, DishSize } from '@/types';

/** Dish as returned by MENU_DISHES_QUERY (frozen Dish type + image and joined names). */
export type MenuDish = Dish & {
  sizes: DishSize[];
  allergens: string[];
  spiceLevels: string[];
  categoryName?: string;
  stationName?: string;
  imageUrl?: string | null;
  imageAlt?: string;
};

/** What the detail sheet hands back when the guest taps "Add to cart". */
export type DishSelection = {
  dish: MenuDish;
  size?: string;
  spice?: string;
  notes?: string;
  quantity: number;
  unitPrice: number;
};

export function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

function prettify(value: string): string {
  const s = value.trim().replace(/[-_]+/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const ALLERGEN_LABELS: Record<string, string> = {
  gluten: 'Gluten',
  dairy: 'Dairy',
  eggs: 'Eggs',
  peanuts: 'Peanuts',
  'tree-nuts': 'Tree nuts',
  soy: 'Soy',
  fish: 'Fish',
  shellfish: 'Shellfish',
  sesame: 'Sesame',
};

const SPICE_LABELS: Record<string, string> = {
  mild: 'Mild',
  medium: 'Medium',
  hot: 'Hot',
  'extra-hot': 'Extra hot',
};

export function allergenLabel(value: string): string {
  return ALLERGEN_LABELS[normalizeKey(value)] ?? prettify(value);
}

export function spiceLabel(value: string): string {
  return SPICE_LABELS[normalizeKey(value)] ?? prettify(value);
}

/** Short text for the card badge: one level shows its name, several show a count. */
export function spiceSummary(levels: string[]): string | null {
  if (levels.length === 0) return null;
  if (levels.length === 1) return spiceLabel(levels[0]);
  return `${levels.length} spice levels`;
}

/** Sanity CDN resize. Works on cdn.sanity.io URLs without any extra package. */
export function sanityImageUrl(url: string, width: number): string {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}w=${width}&auto=format&q=75`;
}