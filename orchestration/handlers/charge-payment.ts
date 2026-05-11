import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, ORDERS_TABLE } from './shared.js';
import { ReservedOrder, ChargedOrder, PaymentDeclined } from '../lib/schemas.js';

const PAYMENT_FAIL_CUSTOMER = 'CUST-DECLINE';

export const handler = async (input: ReservedOrder): Promise<ChargedOrder> => {
  const reserved = ReservedOrder.parse(input);

  if (reserved.customerId === PAYMENT_FAIL_CUSTOMER) {
    await ddb.send(
      new UpdateItemCommand({
        TableName: ORDERS_TABLE,
        Key: marshall({ orderId: reserved.orderId }),
        UpdateExpression: 'SET #s = :s, failureReason = :r',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: marshall({ ':s': 'PAYMENT_FAILED', ':r': 'card declined' }),
      }),
    );
    logger.warn('payment declined', { orderId: reserved.orderId });
    throw new PaymentDeclined(reserved.customerId);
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

  logger.info('payment charged', { orderId: reserved.orderId, paymentId });
  return { ...reserved, paymentId };
};
