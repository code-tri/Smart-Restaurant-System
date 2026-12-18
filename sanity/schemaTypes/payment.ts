import { defineField, defineType } from 'sanity';

export const paymentSchema = defineType({
  name: 'payment',
  title: 'Payment',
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
      name: 'method',
      title: 'Method',
      type: 'string',
      options: {
        list: [
          { title: 'Bank transfer', value: 'bank_transfer' },
          { title: 'Cash', value: 'cash' },
          { title: 'Card (at table)', value: 'card' },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      initialValue: 'awaiting_confirmation',
      options: {
        list: [
          { title: 'Awaiting confirmation', value: 'awaiting_confirmation' },
          { title: 'Confirmed', value: 'confirmed' },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'amount',
      title: 'Amount (minor units, from server order total)',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    defineField({ name: 'reference', title: 'Reference (table + order number)', type: 'string' }),
    defineField({
      name: 'createdAt',
      title: 'Created At',
      type: 'datetime',
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'confirmedAt', title: 'Confirmed At', type: 'datetime' }),
    defineField({ name: 'confirmedBy', title: 'Confirmed By (staff name)', type: 'string' }),
  ],
  preview: {
    select: { method: 'method', status: 'status', amount: 'amount', tableLabel: 'table.label' },
    prepare({ method, status, amount, tableLabel }) {
      return {
        title: `${tableLabel ?? 'Table'} — ${method ?? 'payment'}`,
        subtitle: `${status ?? ''} (${amount ?? 0} minor units)`,
      };
    },
  },
});
