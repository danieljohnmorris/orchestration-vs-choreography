import type { EventBridgeHandler } from 'aws-lambda';
import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, publish, ORDERS_TABLE } from './shared.js';
import { DETAIL_TYPE, OrderCreated } from '../lib/events.js';

const OUT_OF_STOCK_SKU = 'OUT-OF-STOCK';

export const handler: EventBridgeHandler<string, unknown, void> = async (event) => {
  const order = OrderCreated.parse(event.detail);

  if (order.sku === OUT_OF_STOCK_SKU) {
    logger.warn('inventory unavailable', { orderId: order.orderId, sku: order.sku });
    await ddb.send(
      new UpdateItemCommand({
        TableName: ORDERS_TABLE,
        Key: marshall({ orderId: order.orderId }),
        UpdateExpression: 'SET #s = :s, failureReason = :r',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: marshall({ ':s': 'INVENTORY_FAILED', ':r': 'out of stock' }),
      }),
    );
    await publish(DETAIL_TYPE.INVENTORY_FAILED, { ...order, reason: 'out of stock' });
    return;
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

  await publish(DETAIL_TYPE.INVENTORY_RESERVED, { ...order, reservationId });
  logger.info('inventory reserved', { orderId: order.orderId, reservationId });
};
