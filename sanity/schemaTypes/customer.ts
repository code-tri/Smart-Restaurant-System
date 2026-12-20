import { defineField, defineType } from 'sanity';

export const customerSchema = defineType({
  name: 'customer',
  title: 'Customer',
  type: 'document',
  fields: [
    defineField({
      name: 'phone',
      title: 'Phone Number',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'name', title: 'Name', type: 'string' }),
    defineField({
      name: 'points',
      title: 'Loyalty Points',
      type: 'number',
      initialValue: 0,
      validation: (Rule) => Rule.integer().min(0),
    }),
    defineField({ name: 'createdAt', title: 'Created At', type: 'datetime' }),
    defineField({
      name: 'awardedOrderIds',
      title: 'Paid orders already awarded',
      type: 'array',
      of: [{ type: 'string' }],
    }),
    defineField({
      name: 'quizAwarded',
      title: 'Spice quiz points already awarded',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'phone', points: 'points' },
    prepare({ title, subtitle, points }) {
      return { title: title ?? subtitle ?? 'Customer', subtitle: `${points ?? 0} pts` };
    },
  },
});
