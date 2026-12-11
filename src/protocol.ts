export const BULB_PORT = 38899;
export const HEARTBEAT_PORT = 38900;

export interface Pilot {
  state?: boolean;
  dimming?: number;
  temp?: number;
  r?: number;
  g?: number;
  b?: number;
  c?: number;
  w?: number;
  sceneId?: number;
  speed?: number;
}

export interface BulbReport extends Pilot {
  mac: string;
  rssi?: number;
}

export interface Message {
  method: string;
  id?: number;
  env?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: { code: number; message: string };
}

let lastId = 0;

export function encode(method: string, params: object): Buffer {
  lastId += 1;
  const message = { id: lastId, method, params };
  return Buffer.from(JSON.stringify(message));
}

export function decode(packet: Buffer): Message | null {
  try {
    const value: unknown = JSON.parse(packet.toString());
    return isMessage(value) ? value : null;
  } catch {
    return null;
  }
}

function isMessage(value: unknown): value is Message {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return typeof (value as { method?: unknown }).method === 'string';
}

export function registration(address: string, mac: string): Buffer {
  const phoneMac = mac.replaceAll(':', '').toUpperCase();
  return encode('registration', { register: true, phoneIp: address, phoneMac });
}
