#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { WizClient } from './client.js';
import type { Bulb } from './client.js';
import { color, dim, scene, speed, temperature, turnOff, turnOn } from './pilot.js';
import type { Pilot } from './protocol.js';
import { SCENES, sceneName } from './scenes.js';

const USAGE = `Usage: wiz <command> [bulb] [value] [--broadcast <address>] [--timeout <ms>]

  discover             find the bulbs on this network
  watch                follow the bulbs' heartbeats live
  state <ip>           show what a bulb is doing
  on <ip>              turn a bulb on
  off <ip>             turn a bulb off
  dim <ip> <10-100>    set the brightness
  temp <ip> <kelvin>   set white temperature, 2200 to 6500
  color <ip> <#hex>    set a colour, like #ff8800
  scene <ip> <name>    play a scene, by name or number
  speed <ip> <10-200>  set the speed of a dynamic scene
  scenes               list the scenes`;

const PILOTS: Record<string, (value: string) => Pilot> = {
  on: () => turnOn(),
  off: () => turnOff(),
  dim: (value) => dim(Number(value)),
  temp: (value) => temperature(Number(value)),
  color: (value) => color(value),
  scene: (value) => scene(value),
  speed: (value) => speed(Number(value)),
};

function describe(bulb: Bulb): string {
  const power = bulb.state ? 'on' : 'off';
  const parts = [bulb.address.padEnd(15), bulb.mac, power];
  if (bulb.dimming !== undefined) {
    parts.push(`${bulb.dimming}%`);
  }
  if (bulb.sceneId) {
    parts.push(sceneName(bulb.sceneId) ?? `scene ${bulb.sceneId}`);
  } else if (bulb.temp) {
    parts.push(`${bulb.temp}K`);
  } else if (bulb.r !== undefined) {
    parts.push(`rgb(${bulb.r}, ${bulb.g}, ${bulb.b})`);
  }
  return parts.join('  ');
}

async function discover(client: WizClient) {
  const bulbs = await client.discover();
  if (bulbs.length === 0) {
    console.log('No bulbs answered. Check they are on and on the same network.');
    return;
  }
  bulbs.forEach((bulb) => console.log(describe(bulb)));
}

async function watch(client: WizClient) {
  console.log('Listening for heartbeats. Press Ctrl+C to stop.');
  const stop = await client.watch((bulb) => console.log(describe(bulb)));
  process.once('SIGINT', stop);
}

async function control(client: WizClient, command: string, address?: string, value = '') {
  if (!address) {
    throw new Error(`"${command}" needs a bulb address. Run "wiz discover" to find it.`);
  }
  if (command === 'state') {
    console.log(describe(await client.state(address)));
    return;
  }
  const pilot = PILOTS[command](value);
  await client.set(address, pilot);
  console.log(`${address}  ok`);
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      broadcast: { type: 'string' },
      timeout: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const [command, address, value] = positionals;
  const timeoutMs = values.timeout ? Number(values.timeout) : undefined;
  const client = new WizClient({ broadcast: values.broadcast, timeoutMs });

  if (command === 'discover') {
    return discover(client);
  }
  if (command === 'watch') {
    return watch(client);
  }
  if (command === 'scenes') {
    SCENES.forEach((name, index) => console.log(`${String(index + 1).padStart(2)}  ${name}`));
    return;
  }
  if (command === 'state' || command in PILOTS) {
    return control(client, command, address, value);
  }
  console.log(USAGE);
  process.exitCode = values.help ? 0 : 1;
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
