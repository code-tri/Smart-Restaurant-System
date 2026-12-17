import { defineField, defineType } from 'sanity';

export const settingsSchema = defineType({
  name: 'settings',
  title: 'Restaurant Settings',
  type: 'document',
  fields: [
    defineField({
      name: 'restaurantName',
      title: 'Restaurant Name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'currency',
      title: 'Currency Code (ISO 4217)',
      type: 'string',
      initialValue: 'USD',
      validation: (Rule) => Rule.required().length(3),
    }),
    defineField({
      name: 'taxRateBps',
      title: 'Tax Rate (basis points, e.g. 1000 = 10%)',
      type: 'number',
      initialValue: 1000,
      validation: (Rule) => Rule.required().integer().min(0).max(5000),
    }),
    defineField({
      name: 'defaultPrepMinutes',
      title: 'Default Prep Time (minutes)',
      type: 'number',
      initialValue: 15,
      validation: (Rule) => Rule.required().integer().min(1),
    }),
  ],
});
