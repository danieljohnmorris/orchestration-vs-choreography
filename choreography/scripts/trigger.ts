import { APIGatewayClient, GetRestApisCommand, type RestApi } from '@aws-sdk/client-api-gateway';

async function main() {
  const endpoint = process.env.AWS_ENDPOINT_URL ?? 'http://localhost:4566';
  const region = process.env.AWS_REGION ?? 'eu-west-2';

  const order = process.argv[2]
    ? JSON.parse(process.argv[2])
    : {
        customerId: 'CUST-001',
        sku: 'GLASSES-AVON',
        quantity: 1,
        amount: 145,
      };

  const api = new APIGatewayClient({ endpoint, region });
  const apis = await api.send(new GetRestApisCommand({}));
  const restApi = apis.items?.find((a: RestApi) => a.name === 'ovsc-choreography-api');
  if (!restApi?.id) throw new Error('REST API not found, did you deploy?');

  const url = `${endpoint}/restapis/${restApi.id}/prod/_user_request_/orders`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  console.log(res.status, await res.text());
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
