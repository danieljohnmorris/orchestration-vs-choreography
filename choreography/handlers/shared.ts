import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { Logger } from '@aws-lambda-powertools/logger';
import { EVENT_BUS_NAME, EVENT_SOURCE } from '../lib/events.js';

const endpoint = process.env.AWS_ENDPOINT_URL;

export const eb = new EventBridgeClient(endpoint ? { endpoint } : {});
export const ddb = new DynamoDBClient(endpoint ? { endpoint } : {});

export const logger = new Logger();

export async function publish<T>(detailType: string, detail: T) {
  await eb.send(
    new PutEventsCommand({
      Entries: [
        {
          EventBusName: process.env.EVENT_BUS_NAME ?? EVENT_BUS_NAME,
          Source: EVENT_SOURCE,
          DetailType: detailType,
          Detail: JSON.stringify(detail),
        },
      ],
    }),
  );
}

export const ORDERS_TABLE = process.env.ORDERS_TABLE ?? 'ovsc-orders';
