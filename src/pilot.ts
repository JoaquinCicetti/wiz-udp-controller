import type { Pilot } from './protocol.js';
import { sceneId } from './scenes.js';

type Range = [min: number, max: number];

const DIMMING: Range = [10, 100];
const KELVIN: Range = [2200, 6500];
const SPEED: Range = [10, 200];
const HEX_COLOR = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

function wholeNumberIn(name: string, value: number, [min, max]: Range): number {
  const isValid = Number.isInteger(value) && value >= min && value <= max;
  if (!isValid) {
    throw new RangeError(`${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

export function turnOn(): Pilot {
  return { state: true };
}

export function turnOff(): Pilot {
  return { state: false };
}

export function dim(percent: number): Pilot {
  return { dimming: wholeNumberIn('Dimming', percent, DIMMING) };
}

export function temperature(kelvin: number): Pilot {
  return { temp: wholeNumberIn('Temperature', kelvin, KELVIN) };
}

export function speed(percent: number): Pilot {
  return { speed: wholeNumberIn('Speed', percent, SPEED) };
}

export function scene(nameOrId: string): Pilot {
  return { sceneId: sceneId(nameOrId) };
}

export function color(hex: string): Pilot {
  const match = HEX_COLOR.exec(hex);
  if (!match) {
    throw new RangeError(`Color must look like #ff8800, got "${hex}"`);
  }
  const [r, g, b] = match.slice(1).map((pair) => parseInt(pair, 16));
  return { r, g, b };
}
