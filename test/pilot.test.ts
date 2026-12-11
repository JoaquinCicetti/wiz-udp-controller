import assert from 'node:assert/strict';
import { test } from 'node:test';
import { broadcastOf } from '../src/network.js';
import { color, dim, scene, temperature } from '../src/pilot.js';
import { decode } from '../src/protocol.js';

test('color parses hex with or without #', () => {
  assert.deepEqual(color('#ff8800'), { r: 255, g: 136, b: 0 });
  assert.deepEqual(color('00ff7f'), { r: 0, g: 255, b: 127 });
  assert.throws(() => color('orange'), RangeError);
});

test('values outside what the bulb accepts are refused', () => {
  assert.throws(() => dim(5), RangeError);
  assert.throws(() => temperature(9000), RangeError);
  assert.deepEqual(dim(10), { dimming: 10 });
});

test('scenes resolve by name or number', () => {
  assert.deepEqual(scene('ocean'), { sceneId: 1 });
  assert.deepEqual(scene('32'), { sceneId: 32 });
  assert.throws(() => scene('disco'), RangeError);
});

test('broadcast works for any netmask', () => {
  assert.equal(broadcastOf('192.168.1.23', '255.255.255.0'), '192.168.1.255');
  assert.equal(broadcastOf('10.0.4.9', '255.255.252.0'), '10.0.7.255');
});

test('a malformed packet is ignored, not thrown', () => {
  assert.equal(decode(Buffer.from('not json')), null);
  assert.equal(decode(Buffer.from('{"no":"method"}')), null);
});
