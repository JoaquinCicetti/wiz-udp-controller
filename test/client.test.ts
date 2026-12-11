import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { WizClient } from '../src/client.js';
import { color, dim } from '../src/pilot.js';
import { startFakeBulb } from './fakeBulb.js';
import type { FakeBulb } from './fakeBulb.js';

let bulb: FakeBulb;
let client: WizClient;

before(async () => {
  bulb = await startFakeBulb();
  client = new WizClient({ broadcast: '127.0.0.1', port: bulb.port, timeoutMs: 300 });
});

after(() => bulb.close());

test('discover finds the bulb that answers', async () => {
  const bulbs = await client.discover();
  assert.equal(bulbs.length, 1);
  assert.equal(bulbs[0].address, '127.0.0.1');
  assert.equal(bulbs[0].mac, 'a8bb50aabbcc');
});

test('set sends a setPilot the bulb applies', async () => {
  await client.set('127.0.0.1', { ...dim(80), ...color('#ff8800') });
  assert.deepEqual(bulb.pilot, { state: false, dimming: 80, temp: 2700, r: 255, g: 136, b: 0 });
});

test('state reads the bulb back', async () => {
  const state = await client.state('127.0.0.1');
  assert.equal(state.dimming, 80);
});

test('a silent bulb times out with a clear error', async () => {
  const silent = new WizClient({ port: 9, timeoutMs: 100 });
  await assert.rejects(silent.state('127.0.0.1'), /No answer from 127.0.0.1/);
});
