import { type SchemaTypeDefinition } from 'sanity';
import { customerSchema } from './customer';
import { engagementSettingsSchema } from './engagementSettings';
import { paymentSchema } from './payment';
import { reviewSchema } from './review';
import { serviceRequestSchema } from './serviceRequest';

// Track B schemas (job B1).
export const schemaTypesB: SchemaTypeDefinition[] = [
  serviceRequestSchema,
  paymentSchema,
  customerSchema,
  reviewSchema,
  engagementSettingsSchema,
];
