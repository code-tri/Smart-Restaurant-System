import { defineField, defineType } from 'sanity';

export const serviceRequestSchema = defineType({
  name: 'serviceRequest',
  title: 'Service Request',
  type: 'document',
  fields: [
    defineField({
      name: 'table',
      title: 'Table',
      type: 'reference',
      to: [{ type: 'table' }],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'type',
      title: 'Type',
      type: 'string',
      options: {
        list: [
          { title: 'Waiter', value: 'waiter' },
          { title: 'Bill', value: 'bill' },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      initialValue: 'open',
      options: {
        list: [
          { title: 'Open', value: 'open' },
          { title: 'Acknowledged', value: 'acknowledged' },
          { title: 'Resolved', value: 'resolved' },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'createdAt',
      title: 'Created At',
      type: 'datetime',
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'acknowledgedAt', title: 'Acknowledged At', type: 'datetime' }),
    defineField({ name: 'resolvedAt', title: 'Resolved At', type: 'datetime' }),
    defineField({
      name: 'responseSeconds',
      title: 'Response Time (seconds)',
      type: 'number',
      description: 'Seconds from request to acknowledgement. Saved by the floor map (B2).',
      validation: (Rule) => Rule.integer().min(0),
    }),
  ],
  preview: {
    select: { type: 'type', status: 'status', tableLabel: 'table.label' },
    prepare({ type, status, tableLabel }) {
      return {
        title: `${tableLabel ?? 'Table'} — ${type ?? 'request'}`,
        subtitle: status ?? 'open',
      };
    },
  },
});
