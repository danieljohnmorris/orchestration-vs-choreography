import { App } from 'aws-cdk-lib';
import { OrchestrationStack } from '../lib/stack.js';

const app = new App();
new OrchestrationStack(app, 'OvscOrchestration', {
  env: { region: process.env.AWS_REGION ?? 'eu-west-2' },
});
