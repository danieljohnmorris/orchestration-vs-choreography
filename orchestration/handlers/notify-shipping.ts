import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, ORDERS_TABLE } from './shared.js';
import { ChargedOrder, ShippedOrder } from '../lib/schemas.js';

export const handler = async (input: ChargedOrder): Promise<ShippedOrder> => {
  const charged = ChargedOrder.parse(input);
  const trackingNumber = `TRK-${randomUUID().slice(0, 8).toUpperCase()}`;

  await ddb.send(
    new UpdateItemCommand({
      TableName: ORDERS_TABLE,
      Key: marshall({ orderId: charged.orderId }),
      UpdateExpression: 'SET #s = :s, trackingNumber = :t',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: marshall({ ':s': 'SHIPPING_SCHEDULED', ':t': trackingNumber }),
    }),
  );

  logger.info('shipping scheduled', { orderId: charged.orderId, trackingNumber });
  return { ...charged, trackingNumber };
};
