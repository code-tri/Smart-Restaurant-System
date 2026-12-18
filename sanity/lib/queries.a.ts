// Track A GROQ queries (Ordering Core: menu, dishes, kitchen tickets, staff orders).
// Track A owns this file.
export {};
// Track A queries (owner: Partner A). Do not add Track B queries here.

export const MENU_CATEGORIES_QUERY = /* groq */ `
*[_type == "category" && !(_id in path("drafts.**"))]
  | order(coalesce(sortOrder, 999) asc, name asc) {
    _id,
    name,
    "slug": slug.current,
    sortOrder,
    "description": coalesce(description, "")
  }
`;

// Pass { includeUnavailable: boolean }. When false, only available dishes are returned.
export const MENU_DISHES_QUERY = /* groq */ `
*[
  _type == "dish"
  && !(_id in path("drafts.**"))
  && (available != false || $includeUnavailable)
] | order(name asc) {
  _id,
  name,
  "slug": slug.current,
  "description": coalesce(description, ""),
  "categoryId": category._ref,
  "stationId": station._ref,
  "categoryName": category->name,
  "stationName": station->name,
  price,
  "sizes": coalesce(sizes[]{ label, price }, []),
  "allergens": coalesce(allergens, []),
  "spiceLevels": coalesce(spiceLevels, []),
  "imageUrl": image.asset->url,
  "imageAlt": coalesce(image.alt, name),
  "available": coalesce(available, true),
  prepTimeMinutes
}
`;

export const MENU_SETTINGS_QUERY = /* groq */ `
*[_type == "settings" && !(_id in path("drafts.**"))][0]{
  restaurantName,
  currency
}
`;