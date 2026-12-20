import { defineArrayMember, defineField, defineType } from 'sanity';

export const orderSchema = defineType({
  name: 'order',
  title: 'Order',
  type: 'document',
  fields: [
    defineField({
      name: 'orderNumber',
      title: 'Order Number',
      type: 'string',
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
      name: 'sessionId',
      title: 'Session ID',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'items',
      title: 'Order Items',
      type: 'array',
      validation: (Rule) => Rule.required().min(1),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'orderItem',
          fields: [
            defineField({
              name: 'dish',
              title: 'Dish',
              type: 'reference',
              to: [{ type: 'dish' }],
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'name',
              title: 'Dish Name (snapshot)',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'size',
              title: 'Size',
              type: 'string',
            }),
            defineField({
              name: 'spice',
              title: 'Spice',
              type: 'string',
            }),
            defineField({
              name: 'qty',
              title: 'Quantity',
              type: 'number',
              validation: (Rule) => Rule.required().integer().min(1),
            }),
            defineField({
              name: 'unitPrice',
              title: 'Unit Price (minor units snapshot)',
              type: 'number',
              validation: (Rule) => Rule.required().integer().min(0),
            }),
            defineField({
              name: 'note',
              title: 'Note',
              type: 'string',
            }),
            defineField({
              name: 'station',
              title: 'Station',
              type: 'reference',
              to: [{ type: 'station' }],
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {
            select: {
              title: 'name',
              qty: 'qty',
              unitPrice: 'unitPrice',
            },
            prepare({ title, qty, unitPrice }) {
              return {
                title: `${qty ?? 1}x ${title ?? 'Item'}`,
                subtitle: `${unitPrice ?? 0} minor units`,
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: 'subtotal',
      title: 'Subtotal (minor units)',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    defineField({
      name: 'tax',
      title: 'Tax (minor units)',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    defineField({
      name: 'total',
      title: 'Total (minor units)',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    defineField({
      name: 'status',
      title: 'Order Status',
      type: 'string',
      initialValue: 'pending',
      options: {
        list: [
          { title: 'Pending', value: 'pending' },
          { title: 'Approved', value: 'approved' },
          { title: 'Preparing', value: 'preparing' },
          { title: 'Ready', value: 'ready' },
          { title: 'Served', value: 'served' },
          { title: 'Paid', value: 'paid' },
          { title: 'Rejected', value: 'rejected' },
          { title: 'Cancelled', value: 'cancelled' },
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
    defineField({
      name: 'approvedAt',
      title: 'Approved At',
      type: 'datetime',
    }),
    defineField({
      name: 'readyAt',
      title: 'Ready At',
      type: 'datetime',
    }),
    defineField({
      name: 'servedAt',
      title: 'Served At',
      type: 'datetime',
    }),
    defineField({
      name: 'servedStationIds',
      title: 'Stations that marked served',
      type: 'array',
      of: [{ type: 'string' }],
      description:
        'Kitchen stations that finished their tickets. The order becomes served only after every station is listed.',
    }),
    defineField({
      name: 'paymentStatus',
      title: 'Payment Status',
      type: 'string',
      initialValue: 'unpaid',
      options: {
        list: [
          { title: 'Unpaid', value: 'unpaid' },
          { title: 'Awaiting Confirmation', value: 'awaiting_confirmation' },
          { title: 'Paid', value: 'paid' },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'paidAt',
      title: 'Paid At',
      type: 'datetime',
    }),
  ],
  preview: {
    select: {
      title: 'orderNumber',
      status: 'status',
      paymentStatus: 'paymentStatus',
      tableLabel: 'table.label',
    },
    prepare({ title, status, paymentStatus, tableLabel }) {
      return {
        title: `${title ?? 'Order'} — ${tableLabel ?? 'Table'}`,
        subtitle: `${status ?? 'pending'} (${paymentStatus ?? 'unpaid'})`,
      };
    },
  },
});
