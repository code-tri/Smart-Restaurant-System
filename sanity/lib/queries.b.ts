// Track B GROQ queries (Floor map, service requests, payments, reviews, loyalty, analytics).
// Track B owns this file.

// An "open" request is anything not yet resolved (open or acknowledged).
export const OPEN_SERVICE_REQUEST_QUERY = /* groq */ `
  *[_type == "serviceRequest"
    && table._ref == $tableId
    && type == $type
    && status in ["open", "acknowledged"]
  ] | order(createdAt desc)[0]{
    _id,
    type,
    status,
    createdAt,
    acknowledgedAt,
    responseSeconds
  }
`;

export const FLOOR_MAP_QUERY = /* groq */ `
  {
    "currency": coalesce(*[_type == "settings"][0].currency, "USD"),
    "tables": *[_type == "table" && active == true] | order(number asc) {
      _id,
      number,
      label,
      seats,
      "orders": *[_type == "order"
        && table._ref == ^._id
        && status in ["pending", "approved", "preparing", "ready", "served"]
      ] | order(createdAt desc) {
        _id,
        orderNumber,
        total,
        status,
        paymentStatus
      },
      "requests": *[_type == "serviceRequest"
        && table._ref == ^._id
        && status in ["open", "acknowledged"]
      ] | order(createdAt asc) {
        _id,
        type,
        status,
        createdAt,
        acknowledgedAt,
        responseSeconds
      },
      "pendingTransfers": *[_type == "payment"
        && table._ref == ^._id
        && method == "bank_transfer"
        && status == "awaiting_confirmation"
        && order->status in ["pending", "approved", "preparing", "ready", "served"]
      ] {
        _id
      }
    }
  }
`;

export const SERVICE_REQUEST_BY_ID_QUERY = /* groq */ `
  *[_type == "serviceRequest" && _id == $id][0]{
    _id,
    type,
    status,
    createdAt,
    acknowledgedAt,
    resolvedAt,
    responseSeconds
  }
`;

export const BILL_ORDERS_BY_TABLE_QUERY = /* groq */ `
  *[_type == "order"
    && table._ref == $tableId
    && status == "served"
    && paymentStatus == "unpaid"
  ] | order(createdAt asc) {
    _id,
    orderNumber,
    items[]{
      _key,
      name,
      size,
      spice,
      qty,
      unitPrice,
      note
    },
    subtotal,
    tax,
    total
  }
`;

export const BILL_ORDER_FOR_PAYMENT_QUERY = /* groq */ `
  *[_type == "order"
    && _id == $orderId
    && table._ref == $tableId
    && status == "served"
  ][0]{
    _id,
    _rev,
    orderNumber,
    total,
    status,
    paymentStatus
  }
`;

export const PAYMENT_BY_ID_QUERY = /* groq */ `
  *[_type == "payment" && _id == $id][0]{
    _id,
    _rev,
    "orderId": order._ref,
    "tableId": table._ref,
    method,
    status,
    amount,
    reference,
    createdAt,
    confirmedAt,
    confirmedBy
  }
`;

export const PAYMENT_ORDER_BY_ID_QUERY = /* groq */ `
  *[_type == "order" && _id == $id][0]{
    _id,
    _rev,
    status,
    paymentStatus
  }
`;

export const ENGAGEMENT_PAYMENT_SETTINGS_QUERY = /* groq */ `
  *[_type == "engagementSettings"][0]{
    "bankName": coalesce(bankName, ""),
    "accountTitle": coalesce(accountTitle, ""),
    "accountNumber": coalesce(accountNumber, "")
  }
`;
