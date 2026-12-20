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
      "payableOrders": *[_type == "order"
        && table._ref == ^._id
        && status == "served"
        && paymentStatus in ["unpaid", "awaiting_confirmation"]
      ] {
        _id,
        orderNumber,
        total,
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
    && paymentStatus in ["unpaid", "awaiting_confirmation"]
  ] | order(createdAt asc) {
    _id,
    orderNumber,
    paymentStatus,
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

export const PAID_ORDERS_BY_TABLE_QUERY = /* groq */ `
  *[_type == "order"
    && table._ref == $tableId
    && status == "paid"
    && paidAt > $since
  ] | order(paidAt desc) {
    _id,
    orderNumber,
    paymentStatus,
    paidAt,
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
    total,
    "paymentMethod": *[_type == "payment" && order._ref == ^._id][0].method
  }
`;

export const REVIEWS_BY_TABLE_QUERY = /* groq */ `
  *[_type == "review" && table._ref == $tableId]{
    _id,
    rating,
    "orderId": order._ref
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

export const ENGAGEMENT_WIFI_QUERY = /* groq */ `
  *[_type == "engagementSettings"][0]{
    "wifiName": coalesce(wifiName, ""),
    "wifiPassword": coalesce(wifiPassword, "")
  }
`;

export const ENGAGEMENT_LOYALTY_QUERY = /* groq */ `
  *[_type == "engagementSettings"][0]{
    "pointsPerUnit": coalesce(pointsPerUnit, 1)
  }
`;

export const ENGAGEMENT_QUIZ_QUERY = /* groq */ `
  *[_type == "engagementSettings"][0]{
    "questions": coalesce(quizQuestions[]{
      _key,
      question,
      options,
      points
    }, [])
  }
`;

export const ENGAGEMENT_QUIZ_ANSWERS_QUERY = /* groq */ `
  *[_type == "engagementSettings"][0]{
    "questions": coalesce(quizQuestions[]{
      _key,
      correctIndex,
      points
    }, [])
  }
`;

export const WAITING_ORDER_QUERY = /* groq */ `
  *[_type == "order" && _id == $id][0]{
    _id,
    status,
    createdAt,
    approvedAt,
    servedAt,
    "prepTimes": items[]{"minutes": coalesce(dish->prepTimeMinutes, 15)}
  }
`;

export const TABLE_BY_ID_QUERY = /* groq */ `
  *[_type == "table" && _id == $id][0]{
    _id,
    number,
    label,
    active
  }
`;

export const PAYABLE_ORDERS_BY_TABLE_QUERY = /* groq */ `
  *[_type == "order"
    && table._ref == $tableId
    && status == "served"
    && paymentStatus in ["unpaid", "awaiting_confirmation"]
  ]{
    _id,
    _rev,
    orderNumber,
    total,
    status,
    paymentStatus
  }
`;

export const PAYMENT_BY_ORDER_QUERY = /* groq */ `
  *[_type == "payment" && order._ref == $orderId][0]{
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

export const OPEN_BILL_REQUESTS_BY_TABLE_QUERY = /* groq */ `
  *[_type == "serviceRequest"
    && table._ref == $tableId
    && type == "bill"
    && status in ["open", "acknowledged"]
  ]{ _id }
`;

export const REVIEW_ORDER_QUERY = /* groq */ `
  *[_type == "order" && _id == $orderId && table._ref == $tableId][0]{
    _id,
    status,
    paymentStatus
  }
`;

export const REVIEW_BY_ORDER_QUERY = /* groq */ `
  *[_type == "review" && order._ref == $orderId][0]{ _id, rating }
`;

export const CUSTOMER_BY_PHONE_QUERY = /* groq */ `
  *[_type == "customer" && phone == $phone][0]{
    _id,
    _rev,
    phone,
    name,
    points,
    awardedOrderIds,
    quizAwarded
  }
`;

export const PAID_ORDER_FOR_LOYALTY_QUERY = /* groq */ `
  *[_type == "order" && _id == $orderId && table._ref == $tableId][0]{
    _id,
    status,
    paymentStatus,
    total
  }
`;

export const ANALYTICS_QUERY = /* groq */ `
  {
    "currency": coalesce(*[_type == "settings"][0].currency, "USD"),
    "restaurantName": coalesce(*[_type == "settings"][0].restaurantName, "Restaurant"),
    "paidToday": *[_type == "order" && status == "paid" && paidAt >= $startOfDay]{
      total,
      items[]{ name, qty, unitPrice }
    },
    "reviewsToday": *[_type == "review" && createdAt >= $startOfDay]{ rating }
  }
`;
