import { z } from 'zod';

export const Order = z.object({
  orderId: z.string(),
  customerId: z.string(),
  sku: z.string(),
  quantity: z.number().int().positive(),
  amount: z.number().nonnegative(),
});

export const ReservedOrder = Order.extend({
  reservationId: z.string(),
});

export const ChargedOrder = ReservedOrder.extend({
  paymentId: z.string(),
});

export const ShippedOrder = ChargedOrder.extend({
  trackingNumber: z.string(),
});

export type Order = z.infer<typeof Order>;
export type ReservedOrder = z.infer<typeof ReservedOrder>;
export type ChargedOrder = z.infer<typeof ChargedOrder>;
export type ShippedOrder = z.infer<typeof ShippedOrder>;

export class InventoryUnavailable extends Error {
  constructor(public sku: string) {
    super(`Inventory unavailable for SKU ${sku}`);
    this.name = 'InventoryUnavailable';
  }
}

export class PaymentDeclined extends Error {
  constructor(public customerId: string) {
    super(`Payment declined for customer ${customerId}`);
    this.name = 'PaymentDeclined';
  }
}
