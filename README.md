# orchestration-vs-choreography

The same order-processing saga implemented two ways:

- **`choreography/`** - four Lambdas coordinated through EventBridge events. No central controller.
- **`orchestration/`** - the same four Lambdas driven by an AWS Step Functions state machine.

Both deploy to LocalStack so you can run the comparison locally.

## The flow

`createOrder` → `reserveInventory` → `chargePayment` → `notifyShipping`

Plus compensating actions when something fails. Trigger an in-stock order, watch it complete; trigger an out-of-stock SKU or a declining customer, watch the compensations fire.

## What you need

| Path | Requirement |
|------|-------------|
| Run choreography locally | LocalStack Ultimate (EventBridge works on Hobby, but the Lambda + DynamoDB combo wants Pro features for state persistence) |
| Run orchestration locally | LocalStack Ultimate (full Step Functions is Ultimate-only) |
| Deploy to real AWS | Any AWS account, both halves cost cents per month |

Docker is required either way.

## Quick start

```sh
cp .env.example .env
# add your LOCALSTACK_AUTH_TOKEN
docker compose up -d
pnpm install
```

Then run either subfolder:

```sh
# choreography
pnpm --filter ./choreography run deploy
pnpm --filter ./choreography run trigger

# orchestration
pnpm --filter ./orchestration run deploy
pnpm --filter ./orchestration run trigger
```

Force the failure paths by passing a custom payload:

```sh
# out of stock
pnpm --filter ./choreography run trigger '{"customerId":"CUST-001","sku":"OUT-OF-STOCK","quantity":1,"amount":10}'

# card declined (inventory will then be released)
pnpm --filter ./choreography run trigger '{"customerId":"CUST-DECLINE","sku":"GLASSES-AVON","quantity":1,"amount":10}'
```

Swap `./choreography` for `./orchestration` to run the same scenarios through the Step Functions state machine.

## Posts

- [Choreography with EventBridge](https://danieljohnmorris.com/writing/choreography-with-eventbridge/)
- [Orchestration with Step Functions](https://danieljohnmorris.com/writing/orchestration-with-step-functions/)
- [Orchestration vs choreography: which to choose](https://danieljohnmorris.com/writing/orchestration-vs-choreography/)

## Author

Built by [Daniel John Morris](https://danieljohnmorris.com). Part of a series on production-grade backend patterns on AWS.
