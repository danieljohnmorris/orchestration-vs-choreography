import { describe, expect, it } from 'vitest';
import {
  Order,
  ReservedOrder,
  ChargedOrder,
  ShippedOrder,
  InventoryUnavailable,
  PaymentDeclined,
} from '../lib/schemas.js';

describe('schemas', () => {
  const base = {
    orderId: 'o1',
    customerId: 'c1',
    sku: 'S',
    quantity: 1,
    amount: 10,
  };

  it('validates Order and chains forward', () => {
    const order = Order.parse(base);
    const reserved = ReservedOrder.parse({ ...order, reservationId: 'r1' });
    const charged = ChargedOrder.parse({ ...reserved, paymentId: 'p1' });
    const shipped = ShippedOrder.parse({ ...charged, trackingNumber: 't1' });
    expect(shipped.orderId).toBe('o1');
    expect(shipped.trackingNumber).toBe('t1');
  });
});

describe('error classes', () => {
  it('InventoryUnavailable.name is the type Step Functions catches on', () => {
    const e = new InventoryUnavailable('OUT-OF-STOCK');
    expect(e.name).toBe('InventoryUnavailable');
  });

  it('PaymentDeclined.name is the type Step Functions catches on', () => {
    const e = new PaymentDeclined('CUST-DECLINE');
    expect(e.name).toBe('PaymentDeclined');
  });
});
