import { defineField, defineType } from 'sanity';

export const reviewSchema = defineType({
  name: 'review',
  title: 'Review',
  type: 'document',
  fields: [
    defineField({
      name: 'order',
      title: 'Order',
      type: 'reference',
      to: [{ type: 'order' }],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'table',
      title: 'Table',
      type: 'reference',
      to: [{ type: 'table' }],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'rating',
      title: 'Rating (1-5)',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(1).max(5),
    }),
    defineField({
      name: 'createdAt',
      title: 'Created At',
      type: 'datetime',
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { rating: 'rating', tableLabel: 'table.label' },
    prepare({ rating, tableLabel }) {
      return { title: `${rating ?? '?'} / 5`, subtitle: tableLabel ?? 'Table' };
    },
  },
});
