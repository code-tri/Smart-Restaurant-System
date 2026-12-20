import crypto from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@sanity/client';

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim();
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET?.trim() || 'production';
const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION?.trim() || '2025-01-01';
const writeToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');

if (!projectId || !writeToken) {
  console.error(
    'Missing Sanity credentials. Copy .env.example to .env.local and set NEXT_PUBLIC_SANITY_PROJECT_ID and SANITY_API_WRITE_TOKEN.'
  );
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion,
  token: writeToken,
  useCdn: false,
});

const STATIONS = [
  { _id: 'station-grill', name: 'Grill', slug: 'grill', sortOrder: 1, description: 'Charcoal & flat-top grill' },
  { _id: 'station-wok', name: 'Wok & Hot', slug: 'wok-hot', sortOrder: 2, description: 'Wok, curries & hot mains' },
  { _id: 'station-cold', name: 'Cold & Bar', slug: 'cold-bar', sortOrder: 3, description: 'Salads, desserts & beverages' },
];

const CATEGORIES = [
  { _id: 'cat-starters', name: 'Starters', slug: 'starters', sortOrder: 1, description: 'Small plates to share' },
  { _id: 'cat-mains', name: 'Mains', slug: 'mains', sortOrder: 2, description: 'Signature entrées' },
  { _id: 'cat-sides', name: 'Sides', slug: 'sides', sortOrder: 3, description: 'Breads, rice & greens' },
  { _id: 'cat-drinks', name: 'Drinks', slug: 'drinks', sortOrder: 4, description: 'Freshly made refreshments' },
];

const DISHES = [
  {
    _id: 'dish-01',
    name: 'Charred Paneer Skewers',
    slug: 'charred-paneer-skewers',
    description: 'Smoky marinated cottage cheese skewers with mint yogurt.',
    categoryId: 'cat-starters',
    stationId: 'station-grill',
    price: 950,
    allergens: ['Dairy'],
    spiceLevels: ['Mild', 'Medium', 'Hot'],
    prepTimeMinutes: 12,
  },
  {
    _id: 'dish-02',
    name: 'Crispy Chili Wings',
    slug: 'crispy-chili-wings',
    description: 'Double-fried chicken wings glazed in garlic chili sauce.',
    categoryId: 'cat-starters',
    stationId: 'station-wok',
    price: 1150,
    allergens: ['Soy', 'Gluten'],
    spiceLevels: ['Medium', 'Hot'],
    prepTimeMinutes: 14,
  },
  {
    _id: 'dish-03',
    name: 'Smoked Aubergine Dip',
    slug: 'smoked-aubergine-dip',
    description: 'Roasted eggplant purée with tahini, pomegranate, and flatbread.',
    categoryId: 'cat-starters',
    stationId: 'station-cold',
    price: 850,
    allergens: ['Sesame', 'Gluten'],
    spiceLevels: ['Mild'],
    prepTimeMinutes: 8,
  },
  {
    _id: 'dish-04',
    name: 'Herb Halloumi Salad',
    slug: 'herb-halloumi-salad',
    description: 'Crisp greens, grilled halloumi, citrus vinaigrette.',
    categoryId: 'cat-starters',
    stationId: 'station-cold',
    price: 1050,
    allergens: ['Dairy'],
    spiceLevels: ['Mild'],
    prepTimeMinutes: 10,
  },
  {
    _id: 'dish-05',
    name: 'Flame-Grilled Ribeye',
    slug: 'flame-grilled-ribeye',
    description: '300g dry-aged ribeye with herb butter and charred lemon.',
    categoryId: 'cat-mains',
    stationId: 'station-grill',
    price: 2850,
    sizes: [
      { _key: 'regular', label: 'Regular (250g)', price: 2550 },
      { _key: 'large', label: 'Large (350g)', price: 3250 },
    ],
    allergens: ['Dairy'],
    spiceLevels: ['Mild', 'Medium'],
    prepTimeMinutes: 20,
  },
  {
    _id: 'dish-06',
    name: 'Peri-Peri Half Chicken',
    slug: 'peri-peri-half-chicken',
    description: 'Flame-basted half chicken with citrus chili glaze.',
    categoryId: 'cat-mains',
    stationId: 'station-grill',
    price: 1850,
    allergens: [],
    spiceLevels: ['Mild', 'Medium', 'Hot', 'Extra Hot'],
    prepTimeMinutes: 18,
  },
  {
    _id: 'dish-07',
    name: 'Wok-Seared Beef Noodles',
    slug: 'wok-seared-beef-noodles',
    description: 'Hand-pulled noodles tossed with beef strips and bok choy.',
    categoryId: 'cat-mains',
    stationId: 'station-wok',
    price: 1650,
    allergens: ['Gluten', 'Soy', 'Sesame'],
    spiceLevels: ['Mild', 'Medium', 'Hot'],
    prepTimeMinutes: 14,
  },
  {
    _id: 'dish-08',
    name: 'Szechuan Tofu Bowl',
    slug: 'szechuan-tofu-bowl',
    description: 'Silken tofu in fragrant chili bean broth over jasmine rice.',
    categoryId: 'cat-mains',
    stationId: 'station-wok',
    price: 1450,
    allergens: ['Soy', 'Sesame'],
    spiceLevels: ['Medium', 'Hot', 'Extra Hot'],
    prepTimeMinutes: 12,
  },
  {
    _id: 'dish-09',
    name: 'Butter Chicken Masala',
    slug: 'butter-chicken-masala',
    description: 'Slow-simmered tomato cream curry with charred tandoori chicken.',
    categoryId: 'cat-mains',
    stationId: 'station-wok',
    price: 1750,
    allergens: ['Dairy', 'Nuts'],
    spiceLevels: ['Mild', 'Medium'],
    prepTimeMinutes: 15,
  },
  {
    _id: 'dish-10',
    name: 'Cedar-Plank Salmon',
    slug: 'cedar-plank-salmon',
    description: 'Char-grilled Atlantic salmon with dill caper dressing.',
    categoryId: 'cat-mains',
    stationId: 'station-grill',
    price: 2350,
    allergens: ['Fish'],
    spiceLevels: ['Mild'],
    prepTimeMinutes: 16,
  },
  {
    _id: 'dish-11',
    name: 'Garlic Butter Naan',
    slug: 'garlic-butter-naan',
    description: 'Blistered tandoor flatbread brushed with roasted garlic butter.',
    categoryId: 'cat-sides',
    stationId: 'station-grill',
    price: 450,
    allergens: ['Gluten', 'Dairy'],
    spiceLevels: ['Mild'],
    prepTimeMinutes: 6,
  },
  {
    _id: 'dish-12',
    name: 'Wok-Fried Garlic Rice',
    slug: 'wok-fried-garlic-rice',
    description: 'Fragrant jasmine rice flash-fried with crispy garlic and scallions.',
    categoryId: 'cat-sides',
    stationId: 'station-wok',
    price: 550,
    allergens: ['Soy'],
    spiceLevels: ['Mild'],
    prepTimeMinutes: 8,
  },
  {
    _id: 'dish-13',
    name: 'Mango Lassi',
    slug: 'mango-lassi',
    description: 'Alphonso mango blended with chilled yogurt and cardamom.',
    categoryId: 'cat-drinks',
    stationId: 'station-cold',
    price: 550,
    allergens: ['Dairy'],
    spiceLevels: [],
    prepTimeMinutes: 4,
  },
  {
    _id: 'dish-14',
    name: 'Mint Lime Cooler',
    slug: 'mint-lime-cooler',
    description: 'Crushed garden mint, fresh lime, sparkling water.',
    categoryId: 'cat-drinks',
    stationId: 'station-cold',
    price: 450,
    allergens: [],
    spiceLevels: [],
    prepTimeMinutes: 3,
  },
  {
    _id: 'dish-15',
    name: 'Iced Matcha Tonic',
    slug: 'iced-matcha-tonic',
    description: 'Ceremonial matcha layered over botanical tonic water.',
    categoryId: 'cat-drinks',
    stationId: 'station-cold',
    price: 600,
    allergens: [],
    spiceLevels: [],
    prepTimeMinutes: 4,
  },
];

const TAX_RATE_BPS = 1000; // 10%

async function uploadDishImage(slug: string, alt: string) {
  const filePath = path.join(process.cwd(), 'public', 'images', 'dishes', `${slug}.jpg`);
  if (!existsSync(filePath)) return undefined;

  const asset = await client.assets.upload('image', createReadStream(filePath), {
    filename: `${slug}.jpg`,
    contentType: 'image/jpeg',
  });

  return {
    _type: 'image' as const,
    alt,
    asset: { _type: 'reference' as const, _ref: asset._id },
  };
}

function buildOrderTotals(items: Array<{ unitPrice: number; qty: number }>) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const tax = Math.round((subtotal * TAX_RATE_BPS) / 10000);
  return { subtotal, tax, total: subtotal + tax };
}

async function main() {
  console.log(`Seeding Sanity project "${projectId}" (dataset: "${dataset}")...`);

  // 1. Settings
  await client.createOrReplace({
    _id: 'settings-default',
    _type: 'settings',
    restaurantName: 'Smart QR Bistro',
    currency: 'USD',
    taxRateBps: TAX_RATE_BPS,
    defaultPrepMinutes: 15,
  });

  await client.createIfNotExists({
    _id: 'engagement-settings',
    _type: 'engagementSettings',
    wifiName: 'SmartQR-Guest',
    wifiPassword: 'bistro-guest',
    bankName: 'Habib Bank',
    accountTitle: 'Smart QR Bistro',
    accountNumber: 'PK00SMAR0000001234567890',
    pointsPerUnit: 1,
    quizQuestions: [
      {
        _key: 'q1',
        _type: 'quizQuestion',
        question: 'Which chili is usually the mildest?',
        options: ['Habanero', 'Bell pepper', 'Ghost pepper', 'Scotch bonnet'],
        correctIndex: 1,
        points: 5,
      },
      {
        _key: 'q2',
        _type: 'quizQuestion',
        question: 'What does “al dente” describe?',
        options: [
          'A very spicy sauce',
          'Pasta cooked firm to the bite',
          'A dessert wine',
          'Food served raw',
        ],
        correctIndex: 1,
        points: 5,
      },
      {
        _key: 'q3',
        _type: 'quizQuestion',
        question: 'Which spice is the main heat in a classic curry paste?',
        options: ['Cinnamon', 'Chili', 'Vanilla', 'Saffron'],
        correctIndex: 1,
        points: 5,
      },
    ],
  });

  // 2. Stations (3)
  for (const station of STATIONS) {
    await client.createOrReplace({
      _id: station._id,
      _type: 'station',
      name: station.name,
      slug: { _type: 'slug', current: station.slug },
      sortOrder: station.sortOrder,
      description: station.description,
    });
  }

  // 3. Categories (4)
  for (const cat of CATEGORIES) {
    await client.createOrReplace({
      _id: cat._id,
      _type: 'category',
      name: cat.name,
      slug: { _type: 'slug', current: cat.slug },
      sortOrder: cat.sortOrder,
      description: cat.description,
    });
  }

  // 4. Dishes (15). Local photos live in public/images/dishes and are also
  // uploaded so Sanity image URLs stay in sync after a reseed.
  for (const dish of DISHES) {
    const image = await uploadDishImage(dish.slug, dish.name);
    await client.createOrReplace({
      _id: dish._id,
      _type: 'dish',
      name: dish.name,
      slug: { _type: 'slug', current: dish.slug },
      description: dish.description,
      category: { _type: 'reference', _ref: dish.categoryId },
      station: { _type: 'reference', _ref: dish.stationId },
      price: dish.price,
      ...(dish.sizes ? { sizes: dish.sizes } : {}),
      ...(image ? { image } : {}),
      allergens: dish.allergens,
      spiceLevels: dish.spiceLevels,
      available: true,
      prepTimeMinutes: dish.prepTimeMinutes,
    });
  }

  // 5. Tables (10) — preserve existing token if table already exists so QR prints stay stable
  const existingTables = await client.fetch<Array<{ _id: string; token?: string }>>(
    `*[_type == "table" && _id match "table-*"]{_id, token}`
  );
  const existingTokenMap = new Map(existingTables.map((t) => [t._id, t.token]));

  const seededTables: Array<{ number: number; label: string; token: string }> = [];
  for (let n = 1; n <= 10; n++) {
    const id = `table-${String(n).padStart(2, '0')}`;
    const token = existingTokenMap.get(id) || crypto.randomBytes(12).toString('base64url');
    const label = `Table ${n}`;
    const seats = n <= 4 ? 2 : n <= 8 ? 4 : 6;

    await client.createOrReplace({
      _id: id,
      _type: 'table',
      number: n,
      label,
      token,
      seats,
      active: true,
    });
    seededTables.push({ number: n, label, token });
  }

  // 6. Sample Orders (6 across statuses, including served + unpaid)
  const now = Date.now();
  const minutesAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  interface SampleOrderItem {
    _key: string;
    dishId: string;
    name: string;
    size?: string;
    spice?: string;
    qty: number;
    unitPrice: number;
    note?: string;
    stationId: string;
  }

  interface SampleOrder {
    _id: string;
    orderNumber: string;
    tableRef: string;
    sessionId: string;
    status: string;
    paymentStatus: string;
    createdAt: string;
    approvedAt?: string;
    readyAt?: string;
    servedAt?: string;
    paidAt?: string;
    items: SampleOrderItem[];
  }

  const sampleOrders: SampleOrder[] = [
    {
      _id: 'order-sample-01',
      orderNumber: 'ORD-1001',
      tableRef: 'table-01',
      sessionId: 'sess-sample-01',
      status: 'pending',
      paymentStatus: 'unpaid',
      createdAt: minutesAgo(3),
      items: [
        { _key: 'i1', dishId: 'dish-01', name: 'Charred Paneer Skewers', size: 'Standard', spice: 'Medium', qty: 2, unitPrice: 950, note: 'Extra mint dip', stationId: 'station-grill' },
        { _key: 'i2', dishId: 'dish-14', name: 'Mint Lime Cooler', qty: 2, unitPrice: 450, stationId: 'station-cold' },
      ],
    },
    {
      _id: 'order-sample-02',
      orderNumber: 'ORD-1002',
      tableRef: 'table-02',
      sessionId: 'sess-sample-02',
      status: 'approved',
      paymentStatus: 'unpaid',
      createdAt: minutesAgo(12),
      approvedAt: minutesAgo(10),
      items: [
        { _key: 'i1', dishId: 'dish-07', name: 'Wok-Seared Beef Noodles', spice: 'Hot', qty: 1, unitPrice: 1650, stationId: 'station-wok' },
        { _key: 'i2', dishId: 'dish-11', name: 'Garlic Butter Naan', qty: 2, unitPrice: 450, stationId: 'station-grill' },
      ],
    },
    {
      _id: 'order-sample-03',
      orderNumber: 'ORD-1003',
      tableRef: 'table-03',
      sessionId: 'sess-sample-03',
      status: 'preparing',
      paymentStatus: 'unpaid',
      createdAt: minutesAgo(18),
      approvedAt: minutesAgo(16),
      items: [
        { _key: 'i1', dishId: 'dish-05', name: 'Flame-Grilled Ribeye', size: 'Large (350g)', spice: 'Medium', qty: 1, unitPrice: 3250, note: 'Medium rare', stationId: 'station-grill' },
        { _key: 'i2', dishId: 'dish-12', name: 'Wok-Fried Garlic Rice', qty: 1, unitPrice: 550, stationId: 'station-wok' },
      ],
    },
    {
      _id: 'order-sample-04',
      orderNumber: 'ORD-1004',
      tableRef: 'table-04',
      sessionId: 'sess-sample-04',
      status: 'ready',
      paymentStatus: 'unpaid',
      createdAt: minutesAgo(24),
      approvedAt: minutesAgo(22),
      readyAt: minutesAgo(2),
      items: [
        { _key: 'i1', dishId: 'dish-09', name: 'Butter Chicken Masala', spice: 'Mild', qty: 2, unitPrice: 1750, stationId: 'station-wok' },
        { _key: 'i2', dishId: 'dish-13', name: 'Mango Lassi', qty: 2, unitPrice: 550, stationId: 'station-cold' },
      ],
    },
    {
      _id: 'order-sample-05',
      orderNumber: 'ORD-1005',
      tableRef: 'table-05',
      sessionId: 'sess-sample-05',
      status: 'served',
      paymentStatus: 'unpaid',
      createdAt: minutesAgo(40),
      approvedAt: minutesAgo(38),
      readyAt: minutesAgo(22),
      servedAt: minutesAgo(18),
      items: [
        { _key: 'i1', dishId: 'dish-06', name: 'Peri-Peri Half Chicken', spice: 'Hot', qty: 2, unitPrice: 1850, stationId: 'station-grill' },
        { _key: 'i2', dishId: 'dish-08', name: 'Szechuan Tofu Bowl', spice: 'Medium', qty: 1, unitPrice: 1450, stationId: 'station-wok' },
        { _key: 'i3', dishId: 'dish-15', name: 'Iced Matcha Tonic', qty: 3, unitPrice: 600, stationId: 'station-cold' },
      ],
    },
    {
      _id: 'order-sample-06',
      orderNumber: 'ORD-1006',
      tableRef: 'table-06',
      sessionId: 'sess-sample-06',
      status: 'paid',
      paymentStatus: 'paid',
      createdAt: minutesAgo(75),
      approvedAt: minutesAgo(73),
      readyAt: minutesAgo(55),
      servedAt: minutesAgo(50),
      paidAt: minutesAgo(15),
      items: [
        { _key: 'i1', dishId: 'dish-10', name: 'Cedar-Plank Salmon', spice: 'Mild', qty: 1, unitPrice: 2350, stationId: 'station-grill' },
        { _key: 'i2', dishId: 'dish-03', name: 'Smoked Aubergine Dip', qty: 1, unitPrice: 850, stationId: 'station-cold' },
      ],
    },
  ];

  for (const order of sampleOrders) {
    const totals = buildOrderTotals(order.items);
    await client.createOrReplace({
      _id: order._id,
      _type: 'order',
      orderNumber: order.orderNumber,
      table: { _type: 'reference', _ref: order.tableRef },
      sessionId: order.sessionId,
      items: order.items.map((item) => ({
        _key: item._key,
        _type: 'orderItem',
        dish: { _type: 'reference', _ref: item.dishId },
        name: item.name,
        ...(item.size ? { size: item.size } : {}),
        ...(item.spice ? { spice: item.spice } : {}),
        qty: item.qty,
        unitPrice: item.unitPrice,
        ...(item.note ? { note: item.note } : {}),
        station: { _type: 'reference', _ref: item.stationId },
      })),
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      status: order.status,
      createdAt: order.createdAt,
      ...(order.approvedAt ? { approvedAt: order.approvedAt } : {}),
      ...(order.readyAt ? { readyAt: order.readyAt } : {}),
      ...(order.servedAt ? { servedAt: order.servedAt } : {}),
      paymentStatus: order.paymentStatus,
      ...(order.paidAt ? { paidAt: order.paidAt } : {}),
    });
  }

  console.log('\nSeeded successfully: 1 settings, 1 engagementSettings, 3 stations, 4 categories, 15 dishes, 10 tables, 6 orders.');
  console.log('\nTable QR tokens:');
  for (const t of seededTables) {
    console.log(`  ${t.label.padEnd(8)} | token: ${t.token} | ${appUrl}/t/${t.token}`);
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
