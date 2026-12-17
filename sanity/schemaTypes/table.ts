import { defineField, defineType } from 'sanity';

export const tableSchema = defineType({
  name: 'table',
  title: 'Table',
  type: 'document',
  fields: [
    defineField({
      name: 'number',
      title: 'Table Number',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(1),
    }),
    defineField({
      name: 'label',
      title: 'Label',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'token',
      title: 'QR Token (unguessable)',
      type: 'string',
      validation: (Rule) => Rule.required().min(12),
    }),
    defineField({
      name: 'seats',
      title: 'Seats',
      type: 'number',
      initialValue: 4,
      validation: (Rule) => Rule.integer().min(1),
    }),
    defineField({
      name: 'active',
      title: 'Active',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'label',
      subtitle: 'token',
    },
  },
});
