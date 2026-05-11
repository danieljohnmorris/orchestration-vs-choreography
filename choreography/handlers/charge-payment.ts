import type { EventBridgeHandler } from 'aws-lambda';
import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, publish, ORDERS_TABLE } from './shared.js';
import { DETAIL_TYPE, InventoryReserved } from '../lib/events.js';

const PAYMENT_FAIL_CUSTOMER = 'CUST-DECLINE';

export const handler: EventBridgeHandler<string, unknown, void> = async (event) => {
  const reserved = InventoryReserved.parse(event.detail);

  if (reserved.customerId === PAYMENT_FAIL_CUSTOMER) {
    logger.warn('payment declined', { orderId: reserved.orderId });
    await ddb.send(
      new UpdateItemCommand({
        TableName: ORDERS_TABLE,
        Key: marshall({ orderId: reserved.orderId }),
        UpdateExpression: 'SET #s = :s, failureReason = :r',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: marshall({ ':s': 'PAYMENT_FAILED', ':r': 'card declined' }),
      }),
    );
    await publish(DETAIL_TYPE.PAYMENT_FAILED, { ...reserved, reason: 'card declined' });
    return;
  }

  const paymentId = randomUUID();
  await ddb.send(
    new UpdateItemCommand({
      TableName: ORDERS_TABLE,
      Key: marshall({ orderId: reserved.orderId }),
      UpdateExpression: 'SET #s = :s, paymentId = :p',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: marshall({ ':s': 'PAYMENT_CHARGED', ':p': paymentId }),
    }),
  );

  await publish(DETAIL_TYPE.PAYMENT_CHARGED, { ...reserved, paymentId });
  logger.info('payment charged', { orderId: reserved.orderId, paymentId });
};
