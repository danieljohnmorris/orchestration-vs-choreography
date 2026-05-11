import { PutItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, ORDERS_TABLE } from './shared.js';
import { Order } from '../lib/schemas.js';

interface Input {
  customerId: string;
  sku: string;
  quantity: number;
  amount: number;
}

export const handler = async (input: Input): Promise<Order> => {
  const order = Order.parse({ orderId: randomUUID(), ...input });

  await ddb.send(
    new PutItemCommand({
      TableName: ORDERS_TABLE,
      Item: marshall({ ...order, status: 'CREATED', createdAt: Date.now() }),
    }),
  );

  logger.info('order created', { orderId: order.orderId });
  return order;
};
