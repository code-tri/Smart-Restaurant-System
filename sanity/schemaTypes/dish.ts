import { defineArrayMember, defineField, defineType } from 'sanity';

const ALLERGEN_OPTIONS = [
  { title: 'Gluten', value: 'gluten' },
  { title: 'Dairy', value: 'dairy' },
  { title: 'Eggs', value: 'eggs' },
  { title: 'Peanuts', value: 'peanuts' },
  { title: 'Tree nuts', value: 'tree-nuts' },
  { title: 'Soy', value: 'soy' },
  { title: 'Fish', value: 'fish' },
  { title: 'Shellfish', value: 'shellfish' },
  { title: 'Sesame', value: 'sesame' },
];

const SPICE_OPTIONS = [
  { title: 'Mild', value: 'mild' },
  { title: 'Medium', value: 'medium' },
  { title: 'Hot', value: 'hot' },
  { title: 'Extra hot', value: 'extra-hot' },
];

export const dishSchema = defineType({
  name: 'dish',
  title: 'Dish',
  type: 'document',
  groups: [
    { name: 'main', title: 'Main', default: true },
    { name: 'options', title: 'Sizes, allergens & spice' },
    { name: 'kitchen', title: 'Kitchen' },
  ],
  fields: [
    defineField({
      name: 'name',
      title: 'Name',
      type: 'string',
      group: 'main',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'main',
      options: { source: 'name', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      group: 'main',
      rows: 3,
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'reference',
      group: 'main',
      to: [{ type: 'category' }],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      group: 'main',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          description: 'Short description for screen readers.',
        }),
      ],
    }),
    defineField({
      name: 'price',
      title: 'Base Price (minor units, e.g. 2550 = 25.50)',
      type: 'number',
      group: 'main',
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    defineField({
      name: 'available',
      title: 'Available',
      type: 'boolean',
      group: 'main',
      initialValue: true,
    }),

    defineField({
      name: 'sizes',
      title: 'Size Options',
      type: 'array',
      group: 'options',
      description:
        'Optional. Leave empty for dishes with a single size (the base price is used).',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'label',
              title: 'Label',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'price',
              title: 'Price (minor units)',
              type: 'number',
              validation: (Rule) => Rule.required().integer().min(0),
            }),
          ],
          preview: {
            select: { title: 'label', subtitle: 'price' },
          },
        }),
      ],
      validation: (Rule) =>
        Rule.custom((sizes) => {
          if (!Array.isArray(sizes)) return true;
          const labels = sizes
            .map((s) => (s as { label?: string })?.label?.trim().toLowerCase())
            .filter(Boolean);
          return new Set(labels).size === labels.length
            ? true
            : 'Size labels must be unique';
        }),
    }),
    defineField({
      name: 'allergens',
      title: 'Allergens',
      type: 'array',
      group: 'options',
      of: [defineArrayMember({ type: 'string' })],
      options: { list: ALLERGEN_OPTIONS, layout: 'grid' },
      validation: (Rule) => Rule.unique(),
    }),
    defineField({
      name: 'spiceLevels',
      title: 'Spice Levels',
      type: 'array',
      group: 'options',
      description:
        'Spice choices the guest can pick from. Leave empty if spice does not apply.',
      of: [defineArrayMember({ type: 'string' })],
      options: { list: SPICE_OPTIONS, layout: 'grid' },
      validation: (Rule) => Rule.unique(),
    }),

    defineField({
      name: 'station',
      title: 'Kitchen Station',
      type: 'reference',
      group: 'kitchen',
      to: [{ type: 'station' }],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'prepTimeMinutes',
      title: 'Prep Time (minutes)',
      type: 'number',
      group: 'kitchen',
      initialValue: 15,
      validation: (Rule) => Rule.integer().min(1),
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'category.name',
      media: 'image',
    },
  },
});