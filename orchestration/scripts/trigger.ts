import {
  SFNClient,
  ListStateMachinesCommand,
  StartExecutionCommand,
  DescribeExecutionCommand,
  type StateMachineListItem,
} from '@aws-sdk/client-sfn';

async function main() {
  const endpoint = process.env.AWS_ENDPOINT_URL ?? 'http://localhost:4566';
  const region = process.env.AWS_REGION ?? 'eu-west-2';

  const input = process.argv[2]
    ? JSON.parse(process.argv[2])
    : {
        customerId: 'CUST-001',
        sku: 'GLASSES-AVON',
        quantity: 1,
        amount: 145,
      };

  const sfn = new SFNClient({ endpoint, region });
  const list = await sfn.send(new ListStateMachinesCommand({}));
  const machine = list.stateMachines?.find(
    (m: StateMachineListItem) => m.name === 'ovsc-orchestration-saga',
  );
  if (!machine?.stateMachineArn) throw new Error('State machine not found, did you deploy?');

  const start = await sfn.send(
    new StartExecutionCommand({
      stateMachineArn: machine.stateMachineArn,
      input: JSON.stringify(input),
    }),
  );

  console.log('Started:', start.executionArn);

  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const desc = await sfn.send(
      new DescribeExecutionCommand({ executionArn: start.executionArn! }),
    );
    if (desc.status && desc.status !== 'RUNNING') {
      console.log('Status:', desc.status);
      if (desc.output) console.log('Output:', desc.output);
      if (desc.cause) console.log('Cause:', desc.cause);
      return;
    }
  }
  console.log('Timed out waiting for completion');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
