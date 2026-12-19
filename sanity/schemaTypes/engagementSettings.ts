import { defineArrayMember, defineField, defineType } from 'sanity';

// One document, edited by the owner in Studio. Bank details are NEVER hardcoded in code.
export const engagementSettingsSchema = defineType({
  name: 'engagementSettings',
  title: 'Engagement & Payment Settings',
  type: 'document',
  fields: [
    defineField({ name: 'wifiName', title: 'WiFi Name', type: 'string' }),
    defineField({ name: 'wifiPassword', title: 'WiFi Password', type: 'string' }),
    defineField({ name: 'bankName', title: 'Bank Name', type: 'string' }),
    defineField({ name: 'accountTitle', title: 'Account Title', type: 'string' }),
    defineField({ name: 'accountNumber', title: 'Account Number / IBAN', type: 'string' }),
    defineField({
      name: 'pointsPerUnit',
      title: 'Points Rate (points per 1 whole currency unit spent)',
      type: 'number',
      initialValue: 1,
      validation: (Rule) => Rule.min(0),
    }),
    defineField({
      name: 'quizQuestions',
      title: 'Spice Quiz Questions',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'quizQuestion',
          fields: [
            defineField({
              name: 'question',
              title: 'Question',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'options',
              title: 'Options',
              type: 'array',
              of: [{ type: 'string' }],
              validation: (Rule) => Rule.required().min(2).max(5),
            }),
            defineField({
              name: 'correctIndex',
              title: 'Correct Option (0 = first)',
              type: 'number',
              validation: (Rule) => Rule.required().integer().min(0),
            }),
            defineField({
              name: 'points',
              title: 'Points Awarded',
              type: 'number',
              initialValue: 5,
              validation: (Rule) => Rule.integer().min(0),
            }),
          ],
          preview: { select: { title: 'question' } },
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return { title: 'Engagement & Payment Settings' };
    },
  },
});
