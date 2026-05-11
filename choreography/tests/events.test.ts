import { describe, expect, it } from 'vitest';
import {
  OrderCreated,
  InventoryReserved,
  PaymentCharged,
  ShippingScheduled,
  PaymentFailed,
} from '../lib/events.js';

describe('event schemas', () => {
  const base = {
    orderId: 'order-1',
    customerId: 'cust-1',
    sku: 'SKU-1',
    quantity: 1,
    amount: 10,
  };

  it('validates a well-formed OrderCreated', () => {
    expect(() => OrderCreated.parse(base)).not.toThrow();
  });

  it('rejects an order with negative quantity', () => {
    expect(() => OrderCreated.parse({ ...base, quantity: -1 })).toThrow();
  });

  it('chains schemas: each step adds one field', () => {
    const reserved = InventoryReserved.parse({ ...base, reservationId: 'r1' });
    const charged = PaymentCharged.parse({ ...reserved, paymentId: 'p1' });
    const shipped = ShippingScheduled.parse({ ...charged, trackingNumber: 't1' });
    expect(shipped.orderId).toBe('order-1');
    expect(shipped.trackingNumber).toBe('t1');
  });

  it('requires a reason on failure events', () => {
    expect(() =>
      PaymentFailed.parse({ ...base, reservationId: 'r1' }),
    ).toThrow();
    expect(() =>
      PaymentFailed.parse({ ...base, reservationId: 'r1', reason: 'declined' }),
    ).not.toThrow();
  });
});
