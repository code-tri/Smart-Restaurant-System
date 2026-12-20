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
// Dishes without a station are hidden: they could never be sent to a kitchen.
export const MENU_DISHES_QUERY = /* groq */ `
*[
  _type == "dish"
  && !(_id in path("drafts.**"))
  && defined(station._ref)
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

// A4: dishes referenced by an order. Pass { ids: string[] }.
export const ORDER_DISHES_QUERY = /* groq */ `
*[_type == "dish" && _id in $ids && !(_id in path("drafts.**"))]{
  _id,
  name,
  price,
  "available": coalesce(available, true),
  "stationId": station._ref,
  "sizes": coalesce(sizes[]{ label, price }, []),
  "spiceLevels": coalesce(spiceLevels, [])
}
`;

// A4: tax rate used when pricing an order.
export const ORDER_SETTINGS_QUERY = /* groq */ `
*[_type == "settings" && !(_id in path("drafts.**"))][0]{
  taxRateBps
}
`;

// A4: look up an existing order by id (idempotent retries). Pass { id: string }.
export const ORDER_BY_ID_QUERY = /* groq */ `
*[_type == "order" && _id == $id][0]{
  _id,
  orderNumber,
  status,
  subtotal,
  tax,
  total,
  createdAt,
  "tableId": table._ref,
  "itemCount": coalesce(math::sum(items[].qty), 0)
}
`;

// A6: how many orders of one table still wait for staff. Pass { tableId: string }.
export const ORDER_PENDING_COUNT_QUERY = /* groq */ `
count(*[
  _type == "order"
  && !(_id in path("drafts.**"))
  && table._ref == $tableId
  && status == "pending"
])
`;

// A5: orders of ONE table, newest first. The table id always comes from
// getTableByToken(), never from the URL, so guests cannot read other tables.
// Pass { tableId: string, since: string (ISO datetime) }.
export const ORDERS_BY_TABLE_QUERY = /* groq */ `
*[
  _type == "order"
  && !(_id in path("drafts.**"))
  && table._ref == $tableId
  && dateTime(createdAt) > dateTime($since)
] | order(createdAt desc)[0...30]{
  _id,
  orderNumber,
  status,
  "paymentStatus": coalesce(paymentStatus, "unpaid"),
  subtotal,
  "tax": coalesce(tax, 0),
  total,
  createdAt,
  "items": coalesce(items[]{
    _key, name, size, spice, qty, unitPrice, note,
    "dishId": dish._ref,
    "slug": dish->slug.current,
    "imageUrl": dish->image.asset->url
  }, [])
}
`;

// Guest order detail. Pass { id: string }. Caller must check table._ref.
export const GUEST_ORDER_BY_ID_QUERY = /* groq */ `
*[_type == "order" && _id == $id && !(_id in path("drafts.**"))][0]{
  _id,
  orderNumber,
  status,
  "paymentStatus": coalesce(paymentStatus, "unpaid"),
  subtotal,
  "tax": coalesce(tax, 0),
  total,
  createdAt,
  "tableId": table._ref,
  "items": coalesce(items[]{
    _key, name, size, spice, qty, unitPrice, note,
    "dishId": dish._ref,
    "slug": dish->slug.current,
    "imageUrl": dish->image.asset->url
  }, [])
}
`;

// Staff live board: open kitchen/service orders, oldest first.
export const STAFF_ORDERS_QUERY = /* groq */ `
*[
  _type == "order"
  && !(_id in path("drafts.**"))
  && status in ["pending", "approved", "preparing", "ready", "served"]
] | order(createdAt asc){
  _id,
  _rev,
  orderNumber,
  status,
  "paymentStatus": coalesce(paymentStatus, "unpaid"),
  total,
  createdAt,
  approvedAt,
  "tableLabel": coalesce(table->label, "Table"),
  "tableNumber": table->number,
  "items": coalesce(items[]{
    _key, name, size, spice, qty, note,
    "stationName": station->name
  }, [])
}
`;

export const STAFF_ORDER_BY_ID_QUERY = /* groq */ `
*[_type == "order" && _id == $id][0]{
  _id,
  _rev,
  status,
  orderNumber,
  "stationIds": array::unique(items[].station._ref),
  "servedStationIds": coalesce(servedStationIds, [])
}
`;

export const STATIONS_QUERY = /* groq */ `
*[_type == "station" && !(_id in path("drafts.**"))]
  | order(coalesce(sortOrder, 999) asc, name asc){
    _id,
    name,
    "slug": slug.current,
    description
  }
`;

// Pass { slug: string }.
export const STATION_BY_SLUG_QUERY = /* groq */ `
*[_type == "station" && slug.current == $slug && !(_id in path("drafts.**"))][0]{
  _id,
  name,
  "slug": slug.current,
  description
}
`;

// Kitchen tickets for one station. Pass { stationId: string }.
export const KITCHEN_TICKETS_QUERY = /* groq */ `
*[
  _type == "order"
  && !(_id in path("drafts.**"))
  && status in ["approved", "preparing", "ready"]
  && count(items[station._ref == $stationId]) > 0
  && !($stationId in coalesce(servedStationIds, []))
] | order(createdAt asc){
  _id,
  orderNumber,
  status,
  createdAt,
  approvedAt,
  "tableLabel": coalesce(table->label, "Table"),
  "tableNumber": table->number,
  "stationCount": count(array::unique(items[].station._ref)),
  "items": items[station._ref == $stationId]{
    _key, name, size, spice, qty, note,
    "prepTimeMinutes": coalesce(dish->prepTimeMinutes, 15)
  }
}
`;