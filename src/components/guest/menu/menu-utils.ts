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

export const FALLBACK_DISH_IMAGE = '/images/dishes/fallback.jpg';

const LOCAL_DISH_IMAGES: Record<string, string> = {
  'charred-paneer-skewers': '/images/dishes/charred-paneer-skewers.jpg',
  'crispy-chili-wings': '/images/dishes/crispy-chili-wings.jpg',
  'smoked-aubergine-dip': '/images/dishes/smoked-aubergine-dip.jpg',
  'herb-halloumi-salad': '/images/dishes/herb-halloumi-salad.jpg',
  'flame-grilled-ribeye': '/images/dishes/flame-grilled-ribeye.jpg',
  'peri-peri-half-chicken': '/images/dishes/peri-peri-half-chicken.jpg',
  'wok-seared-beef-noodles': '/images/dishes/wok-seared-beef-noodles.jpg',
  'szechuan-tofu-bowl': '/images/dishes/szechuan-tofu-bowl.jpg',
  'butter-chicken-masala': '/images/dishes/butter-chicken-masala.jpg',
  'cedar-plank-salmon': '/images/dishes/cedar-plank-salmon.jpg',
  'garlic-butter-naan': '/images/dishes/garlic-butter-naan.jpg',
  'wok-fried-garlic-rice': '/images/dishes/wok-fried-garlic-rice.jpg',
  'mango-lassi': '/images/dishes/mango-lassi.jpg',
  'mint-lime-cooler': '/images/dishes/mint-lime-cooler.jpg',
  'iced-matcha-tonic': '/images/dishes/iced-matcha-tonic.jpg',
};

const DISH_ID_TO_SLUG: Record<string, string> = {
  'dish-01': 'charred-paneer-skewers',
  'dish-02': 'crispy-chili-wings',
  'dish-03': 'smoked-aubergine-dip',
  'dish-04': 'herb-halloumi-salad',
  'dish-05': 'flame-grilled-ribeye',
  'dish-06': 'peri-peri-half-chicken',
  'dish-07': 'wok-seared-beef-noodles',
  'dish-08': 'szechuan-tofu-bowl',
  'dish-09': 'butter-chicken-masala',
  'dish-10': 'cedar-plank-salmon',
  'dish-11': 'garlic-butter-naan',
  'dish-12': 'wok-fried-garlic-rice',
  'dish-13': 'mango-lassi',
  'dish-14': 'mint-lime-cooler',
  'dish-15': 'iced-matcha-tonic',
};

export function slugFromDishName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Local photo for a seeded dish, or the generic food fallback. */
export function localDishImageSrc(opts: {
  slug?: string | null;
  dishId?: string | null;
  name?: string | null;
}): string {
  const slug =
    opts.slug?.trim() ||
    (opts.dishId ? DISH_ID_TO_SLUG[opts.dishId] : undefined) ||
    (opts.name ? slugFromDishName(opts.name) : undefined);
  if (slug && LOCAL_DISH_IMAGES[slug]) return LOCAL_DISH_IMAGES[slug];
  return FALLBACK_DISH_IMAGE;
}

/** Sanity CDN resize. Works on cdn.sanity.io URLs without any extra package. */
export function sanityImageUrl(url: string, width: number): string {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}w=${width}&auto=format&q=75`;
}

/** Local files stay as-is; Sanity CDN URLs get a width hint. */
export function sizedDishImageUrl(url: string, width: number): string {
  if (url.startsWith('/')) return url;
  if (url.includes('cdn.sanity.io')) return sanityImageUrl(url, width);
  return url;
}