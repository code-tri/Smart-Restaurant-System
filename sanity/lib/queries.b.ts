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
    createdAt
  }
`;
