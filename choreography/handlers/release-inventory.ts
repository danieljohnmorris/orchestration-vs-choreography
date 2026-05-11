import type { EventBridgeHandler } from 'aws-lambda';
import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { ddb, logger, publish, ORDERS_TABLE } from './shared.js';
import { DETAIL_TYPE, PaymentFailed } from '../lib/events.js';

export const handler: EventBridgeHandler<string, unknown, void> = async (event) => {
  const failed = PaymentFailed.parse(event.detail);

  await ddb.send(
    new UpdateItemCommand({
      TableName: ORDERS_TABLE,
      Key: marshall({ orderId: failed.orderId }),
      UpdateExpression: 'SET #s = :s',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: marshall({ ':s': 'INVENTORY_RELEASED' }),
    }),
  );

  await publish(DETAIL_TYPE.INVENTORY_RELEASED, { ...failed });
  logger.info('inventory released', {
    orderId: failed.orderId,
    reservationId: failed.reservationId,
  });
};
