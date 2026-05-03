import assert from 'node:assert/strict';
import { advanceConversation, buildSummary } from '../src/conversation.js';

const tests = [];

function test(name, fn) {
  tests.push({ name, fn });
}

const session = () => ({
  callSid: 'CA123',
  state: 'INIT',
  history: [],
  name: null,
  reason: null,
  urgency: null,
  escalationPermission: null,
  urgentAlertSent: false,
  status: 'active',
  silentCount: 0,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

test('collects caller details through the MVP state machine', async () => {
  const s = session();

  let result = await advanceConversation(s, '');
  assert.match(result.message, /Lokesh is currently busy/);
  assert.equal(s.state, 'ASK_NAME');

  result = await advanceConversation(s, 'My name is Ravi');
  assert.equal(s.name, 'Ravi');
  assert.equal(s.state, 'ASK_REASON');

  result = await advanceConversation(s, 'I want to discuss a job opportunity');
  assert.equal(s.reason, 'I want to discuss a job opportunity');
  assert.equal(s.state, 'ASK_URGENCY');

  result = await advanceConversation(s, 'It is urgent');
  assert.equal(s.urgency, 'urgent');
  assert.equal(s.state, 'ASK_ESCALATION_PERMISSION');

  result = await advanceConversation(s, 'Yes please');
  assert.equal(s.escalationPermission, true);
  assert.equal(result.done, true);
  assert.equal(s.status, 'completed');

  const summary = buildSummary(s);
  assert.equal(summary.name, 'Ravi');
  assert.equal(summary.urgency, 'urgent');
});

test('ends gracefully after repeated silence', async () => {
  const s = session();

  await advanceConversation(s, '');
  let result = await advanceConversation(s, '');
  assert.equal(result.done, false);

  result = await advanceConversation(s, '');
  assert.equal(result.done, true);
  assert.equal(s.status, 'completed');
});

let failed = 0;

for (const { name, fn } of tests) {
  try {
    await fn();
    console.log(`ok - ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`not ok - ${name}`);
    console.error(error);
  }
}

if (failed > 0) {
  process.exitCode = 1;
} else {
  console.log(`${tests.length} tests passed`);
}
