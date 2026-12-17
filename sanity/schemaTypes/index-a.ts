import { type SchemaTypeDefinition } from 'sanity';
import { categorySchema } from './category';
import { dishSchema } from './dish';
import { orderSchema } from './order';
import { settingsSchema } from './settings';
import { stationSchema } from './station';
import { tableSchema } from './table';

export const schemaTypesA: SchemaTypeDefinition[] = [
  categorySchema,
  dishSchema,
  stationSchema,
  tableSchema,
  orderSchema,
  settingsSchema,
];
