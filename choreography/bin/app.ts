import { App } from 'aws-cdk-lib';
import { ChoreographyStack } from '../lib/stack.js';

const app = new App();
new ChoreographyStack(app, 'OvscChoreography', {
  env: { region: process.env.AWS_REGION ?? 'eu-west-2' },
});
