export const TABLE_BY_TOKEN_QUERY = /* groq */ `
  *[_type == "table" && token == $token && active == true][0]{
    _id,
    number,
    label,
    token,
    seats,
    active
  }
`;

export const SETTINGS_QUERY = /* groq */ `
  *[_type == "settings"][0]{
    _id,
    restaurantName,
    currency,
    taxRateBps,
    defaultPrepMinutes
  }
`;

export const ORDER_BY_ID_QUERY = /* groq */ `
  *[_type == "order" && _id == $id][0]{
    _id,
    orderNumber,
    sessionId,
    "table": table->{
      _id,
      number,
      label,
      token
    },
    items[]{
      _key,
      "dishId": dish._ref,
      name,
      size,
      spice,
      qty,
      unitPrice,
      note,
      "stationId": station._ref,
      "stationName": station->name
    },
    subtotal,
    tax,
    total,
    status,
    createdAt,
    approvedAt,
    readyAt,
    servedAt,
    paymentStatus,
    paidAt
  }
`;

export const ACTIVE_TABLES_QUERY = /* groq */ `
  *[_type == "table" && active == true] | order(number asc){
    _id,
    number,
    label,
    token,
    seats,
    active
  }
`;
