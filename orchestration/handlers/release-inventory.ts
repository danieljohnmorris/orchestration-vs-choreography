import { UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { marshall } from '@aws-sdk/util-dynamodb';
import { ddb, logger, ORDERS_TABLE } from './shared.js';
import { ReservedOrder } from '../lib/schemas.js';

export const handler = async (input: ReservedOrder): Promise<void> => {
  const reserved = ReservedOrder.parse(input);

  await ddb.send(
    new UpdateItemCommand({
      TableName: ORDERS_TABLE,
      Key: marshall({ orderId: reserved.orderId }),
      UpdateExpression: 'SET #s = :s',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: marshall({ ':s': 'INVENTORY_RELEASED' }),
    }),
  );

  logger.info('inventory released', {
    orderId: reserved.orderId,
    reservationId: reserved.reservationId,
  });
};
