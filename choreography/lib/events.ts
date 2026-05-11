import { z } from 'zod';

export const EVENT_BUS_NAME = 'ovsc-saga-bus';
export const EVENT_SOURCE = 'ovsc.saga';

export const OrderCreated = z.object({
  orderId: z.string(),
  customerId: z.string(),
  sku: z.string(),
  quantity: z.number().int().positive(),
  amount: z.number().nonnegative(),
});

export const InventoryReserved = OrderCreated.extend({
  reservationId: z.string(),
});

export const PaymentCharged = InventoryReserved.extend({
  paymentId: z.string(),
});

export const ShippingScheduled = PaymentCharged.extend({
  trackingNumber: z.string(),
});

export const InventoryFailed = OrderCreated.extend({
  reason: z.string(),
});

export const PaymentFailed = InventoryReserved.extend({
  reason: z.string(),
});

export const InventoryReleased = InventoryReserved.extend({
  reason: z.string(),
});

export type OrderCreated = z.infer<typeof OrderCreated>;
export type InventoryReserved = z.infer<typeof InventoryReserved>;
export type PaymentCharged = z.infer<typeof PaymentCharged>;
export type ShippingScheduled = z.infer<typeof ShippingScheduled>;
export type InventoryFailed = z.infer<typeof InventoryFailed>;
export type PaymentFailed = z.infer<typeof PaymentFailed>;
export type InventoryReleased = z.infer<typeof InventoryReleased>;

export const DETAIL_TYPE = {
  ORDER_CREATED: 'OrderCreated',
  INVENTORY_RESERVED: 'InventoryReserved',
  INVENTORY_FAILED: 'InventoryFailed',
  PAYMENT_CHARGED: 'PaymentCharged',
  PAYMENT_FAILED: 'PaymentFailed',
  INVENTORY_RELEASED: 'InventoryReleased',
  SHIPPING_SCHEDULED: 'ShippingScheduled',
} as const;
