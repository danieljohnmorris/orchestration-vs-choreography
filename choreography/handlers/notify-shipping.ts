import type { EventBridgeHandler } from 'aws-lambda';
import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, publish, ORDERS_TABLE } from './shared.js';
import { DETAIL_TYPE, PaymentCharged } from '../lib/events.js';

export const handler: EventBridgeHandler<string, unknown, void> = async (event) => {
  const charged = PaymentCharged.parse(event.detail);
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

  await publish(DETAIL_TYPE.SHIPPING_SCHEDULED, { ...charged, trackingNumber });
  logger.info('shipping scheduled', { orderId: charged.orderId, trackingNumber });
};
