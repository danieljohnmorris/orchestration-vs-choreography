import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { Logger } from '@aws-lambda-powertools/logger';

const endpoint = process.env.AWS_ENDPOINT_URL;

export const ddb = new DynamoDBClient(endpoint ? { endpoint } : {});
export const logger = new Logger();
export const ORDERS_TABLE = process.env.ORDERS_TABLE ?? 'ovsc-orchestration-orders';
