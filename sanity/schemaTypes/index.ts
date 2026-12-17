import { type SchemaTypeDefinition } from 'sanity';
import { schemaTypesA } from './index-a';
import { schemaTypesB } from './index-b';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [...schemaTypesA, ...schemaTypesB],
};
