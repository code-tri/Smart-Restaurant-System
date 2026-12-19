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
  ],
  preview: {
    select: { title: 'name', subtitle: 'phone', points: 'points' },
    prepare({ title, subtitle, points }) {
      return { title: title ?? subtitle ?? 'Customer', subtitle: `${points ?? 0} pts` };
    },
  },
});
