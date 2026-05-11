import { Stack, StackProps, RemovalPolicy, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { Table, AttributeType, BillingMode } from 'aws-cdk-lib/aws-dynamodb';
import { Runtime, Architecture } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import {
  StateMachine,
  StateMachineType,
  LogLevel,
  Pass,
  Fail,
  TaskInput,
  Errors,
} from 'aws-cdk-lib/aws-stepfunctions';
import { LambdaInvoke } from 'aws-cdk-lib/aws-stepfunctions-tasks';
import { LogGroup, RetentionDays } from 'aws-cdk-lib/aws-logs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const HANDLERS = join(HERE, '..', 'handlers');

export class OrchestrationStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const ordersTable = new Table(this, 'OrdersTable', {
      tableName: 'ovsc-orchestration-orders',
      partitionKey: { name: 'orderId', type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const env = {
      ORDERS_TABLE: ordersTable.tableName,
      POWERTOOLS_SERVICE_NAME: 'ovsc-orchestration',
      POWERTOOLS_LOG_LEVEL: 'INFO',
    };

    const fn = (name: string, file: string) =>
      new NodejsFunction(this, name, {
        functionName: `ovsc-orchestration-${name}`,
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
    }

    const createTask = new LambdaInvoke(this, 'CreateOrder', {
      lambdaFunction: createOrder,
      payloadResponseOnly: true,
    });

    const reserveTask = new LambdaInvoke(this, 'ReserveInventory', {
      lambdaFunction: reserveInventory,
      payloadResponseOnly: true,
    });

    const chargeTask = new LambdaInvoke(this, 'ChargePayment', {
      lambdaFunction: chargePayment,
      payloadResponseOnly: true,
    });

    const shipTask = new LambdaInvoke(this, 'NotifyShipping', {
      lambdaFunction: notifyShipping,
      payloadResponseOnly: true,
    });

    const releaseTask = new LambdaInvoke(this, 'ReleaseInventory', {
      lambdaFunction: releaseInventory,
      payloadResponseOnly: true,
    });

    const inventoryFailed = new Fail(this, 'InventoryFailed', {
      cause: 'Inventory unavailable',
      error: 'InventoryUnavailable',
    });

    const paymentFailed = new Fail(this, 'PaymentFailed', {
      cause: 'Payment declined and inventory released',
      error: 'PaymentDeclined',
    });

    chargeTask.addCatch(releaseTask.next(paymentFailed), {
      errors: ['PaymentDeclined'],
      resultPath: '$.error',
    });

    reserveTask.addCatch(inventoryFailed, {
      errors: ['InventoryUnavailable'],
      resultPath: '$.error',
    });

    const definition = createTask.next(reserveTask).next(chargeTask).next(shipTask);

    const logGroup = new LogGroup(this, 'StateMachineLogs', {
      logGroupName: '/aws/vendedlogs/states/ovsc-orchestration',
      retention: RetentionDays.ONE_WEEK,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    new StateMachine(this, 'SagaStateMachine', {
      stateMachineName: 'ovsc-orchestration-saga',
      stateMachineType: StateMachineType.STANDARD,
      definition,
      logs: { destination: logGroup, level: LogLevel.ALL, includeExecutionData: true },
    });
  }
}
