import type { APIGatewayProxyHandlerV2 } from 'aws-lambda';
import { PutItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { randomUUID } from 'node:crypto';
import { ddb, logger, publish, ORDERS_TABLE } from './shared.js';
import { DETAIL_TYPE, OrderCreated } from '../lib/events.js';

export const handler: APIGatewayProxyHandlerV2 = async (event) => {
  const body = JSON.parse(event.body ?? '{}');
  const order = OrderCreated.parse({
    orderId: randomUUID(),
    customerId: body.customerId,
    sku: body.sku,
    quantity: body.quantity,
    amount: body.amount,
  });

  await ddb.send(
    new PutItemCommand({
      TableName: ORDERS_TABLE,
      Item: marshall({ ...order, status: 'CREATED', createdAt: Date.now() }),
    }),
  );

  await publish(DETAIL_TYPE.ORDER_CREATED, order);
  logger.info('order created', { orderId: order.orderId });

  return {
    statusCode: 202,
    body: JSON.stringify({ orderId: order.orderId, status: 'CREATED' }),
  };
};
