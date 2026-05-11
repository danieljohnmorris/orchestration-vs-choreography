# orchestration-vs-choreography

The same order-processing saga implemented two ways:

- **`choreography/`** - four Lambdas coordinated through EventBridge events. No central controller.
- **`orchestration/`** - the same four Lambdas driven by an AWS Step Functions state machine. *(coming in post 02)*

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

## Quick start (choreography)

```sh
cp .env.example .env
# add your LOCALSTACK_AUTH_TOKEN
docker compose up -d
pnpm install
pnpm --filter @orchestration-vs-choreography/choreography deploy
pnpm --filter @orchestration-vs-choreography/choreography trigger
pnpm --filter @orchestration-vs-choreography/choreography tail
```

To force the failure paths, pass a custom payload:

```sh
# out of stock
pnpm --filter ./choreography trigger '{"customerId":"CUST-001","sku":"OUT-OF-STOCK","quantity":1,"amount":10}'

# card declined (inventory will then be released)
pnpm --filter ./choreography trigger '{"customerId":"CUST-DECLINE","sku":"GLASSES-AVON","quantity":1,"amount":10}'
```

## Posts

- [Choreography with EventBridge](https://danieljohnmorris.com/writing/saga-choreography-eventbridge/)
- *Orchestration with Step Functions* - coming next
- *Orchestration vs choreography - which to choose* - coming after that

## Author

Built by [Daniel John Morris](https://danieljohnmorris.com). Part of a series on production-grade backend patterns on AWS.
