import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, ORDERS_TABLE } from './shared.js';
import { Order, ReservedOrder, InventoryUnavailable } from '../lib/schemas.js';

const OUT_OF_STOCK_SKU = 'OUT-OF-STOCK';

export const handler = async (input: Order): Promise<ReservedOrder> => {
  const order = Order.parse(input);

  if (order.sku === OUT_OF_STOCK_SKU) {
    await ddb.send(
      new UpdateItemCommand({
        TableName: ORDERS_TABLE,
        Key: marshall({ orderId: order.orderId }),
        UpdateExpression: 'SET #s = :s, failureReason = :r',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: marshall({ ':s': 'INVENTORY_FAILED', ':r': 'out of stock' }),
      }),
    );
    logger.warn('inventory unavailable', { orderId: order.orderId, sku: order.sku });
    throw new InventoryUnavailable(order.sku);
  }

  const reservationId = randomUUID();
  await ddb.send(
    new UpdateItemCommand({
      TableName: ORDERS_TABLE,
      Key: marshall({ orderId: order.orderId }),
      UpdateExpression: 'SET #s = :s, reservationId = :r',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: marshall({ ':s': 'INVENTORY_RESERVED', ':r': reservationId }),
    }),
  );

  logger.info('inventory reserved', { orderId: order.orderId, reservationId });
  return { ...order, reservationId };
};
