import { Stack, StackProps, RemovalPolicy, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { Table, AttributeType, BillingMode } from 'aws-cdk-lib/aws-dynamodb';
import { EventBus, Rule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import { Runtime, Architecture } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { LambdaRestApi } from 'aws-cdk-lib/aws-apigateway';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { EVENT_BUS_NAME, EVENT_SOURCE, DETAIL_TYPE } from './events.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const HANDLERS = join(HERE, '..', 'handlers');

export class ChoreographyStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const ordersTable = new Table(this, 'OrdersTable', {
      tableName: 'ovsc-orders',
      partitionKey: { name: 'orderId', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const bus = new EventBus(this, 'SagaBus', { eventBusName: EVENT_BUS_NAME });

    const env = {
      ORDERS_TABLE: ordersTable.tableName,
      EVENT_BUS_NAME: bus.eventBusName,
      POWERTOOLS_SERVICE_NAME: 'ovsc-choreography',
      POWERTOOLS_LOG_LEVEL: 'INFO',
    };

    const fn = (name: string, file: string) =>
      new NodejsFunction(this, name, {
        functionName: `ovsc-choreography-${name}`,
        entry: join(HANDLERS, file),
        handler: 'handler',
        runtime: Runtime.NODEJS_20_X,
        architecture: Architecture.ARM_64,
        memorySize: 256,
        timeout: Duration.seconds(10),
        environment: env,
        bundling: {
          target: 'node20',
          externalModules: ['@aws-sdk/*', '@smithy/*'],
        },
      });

    const createOrder = fn('create-order', 'create-order.ts');
    const reserveInventory = fn('reserve-inventory', 'reserve-inventory.ts');
    const chargePayment = fn('charge-payment', 'charge-payment.ts');
    const notifyShipping = fn('notify-shipping', 'notify-shipping.ts');
    const releaseInventory = fn('release-inventory', 'release-inventory.ts');

    for (const f of [
      createOrder,
      reserveInventory,
      chargePayment,
      notifyShipping,
      releaseInventory,
    ]) {
      ordersTable.grantReadWriteData(f);
      bus.grantPutEventsTo(f);
    }

    const rule = (id: string, detailType: string, target: NodejsFunction) =>
      new Rule(this, id, {
        eventBus: bus,
        eventPattern: { source: [EVENT_SOURCE], detailType: [detailType] },
        targets: [new LambdaFunction(target)],
      });

    rule('OrderCreatedRule', DETAIL_TYPE.ORDER_CREATED, reserveInventory);
    rule('InventoryReservedRule', DETAIL_TYPE.INVENTORY_RESERVED, chargePayment);
    rule('PaymentChargedRule', DETAIL_TYPE.PAYMENT_CHARGED, notifyShipping);
    rule('PaymentFailedRule', DETAIL_TYPE.PAYMENT_FAILED, releaseInventory);

    new LambdaRestApi(this, 'OrdersApi', {
      handler: createOrder,
      restApiName: 'ovsc-choreography-api',
      proxy: false,
    }).root.addResource('orders').addMethod('POST');
  }
}
